-- SoleCare business rules enforced in the database (PRD 4.4).
-- Every rule here applies to the app AND to Admin edits in the Supabase dashboard.

-- ---------- Time helpers (SAST = UTC+2, no daylight saving) ----------
create or replace function public.sast_today() returns date
language sql stable as $$ select (now() at time zone 'Africa/Johannesburg')::date $$;

create or replace function public.slot_start(p_date date, p_slot public.pickup_slot) returns timestamptz
language sql immutable as $$
  select ((p_date + (split_part(p_slot::text, '-', 1))::time)::timestamp) at time zone 'Africa/Johannesburg'
$$;

create or replace function public.slot_label(p_slot public.pickup_slot) returns text
language sql immutable as $$ select replace(p_slot::text, '-', '–') $$;

create or replace function public.date_label(p_date date) returns text
language sql immutable as $$ select to_char(p_date, 'Dy FMDD Mon') $$;

-- BR4/BR9: Monday to Saturday, not a ClosedDate
create or replace function public.is_working_day(p_date date) returns boolean
language sql stable as $$
  select extract(isodow from p_date) <> 7
     and not exists (select 1 from public.closed_dates c where c.closed_on = p_date)
$$;

create or replace function public.add_working_days(p_start date, p_days integer) returns date
language plpgsql stable as $$
declare d date := p_start; n integer := 0;
begin
  while n < p_days loop
    d := d + 1;
    if public.is_working_day(d) then n := n + 1; end if;
  end loop;
  return d;
end $$;

-- BR9: 17:00 on the 3rd working day after Collected
create or replace function public.late_deadline(p_collected_at timestamptz) returns timestamptz
language sql stable as $$
  select ((public.add_working_days((p_collected_at at time zone 'Africa/Johannesburg')::date, 3)
          + time '17:00')::timestamp) at time zone 'Africa/Johannesburg'
$$;

-- ---------- Prices (BR1, BR2) ----------
create or replace function public.tier_price(p_tier public.tier) returns numeric
language sql immutable as $$
  select case p_tier when 'basic' then 90.00 when 'deep' then 140.00 when 'premium' then 220.00 end
$$;

create or replace function public.delivery_fee_for(p_subtotal numeric) returns numeric
language sql immutable as $$
  select case when p_subtotal = 0 then 0.00 when p_subtotal >= 300 then 0.00 else 35.00 end
$$;

create or replace function public.recalc_order_totals(p_order_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_sub numeric;
begin
  select coalesce(sum(price), 0) into v_sub
    from pairs where order_id = p_order_id and pair_status <> 'not_collected';
  update orders
     set subtotal = v_sub,
         delivery_fee = delivery_fee_for(v_sub),
         total = v_sub + delivery_fee_for(v_sub)
   where id = p_order_id;
end $$;

-- Pair price always comes from the Tier, never from the phone (BR1)
create or replace function public.trg_pairs_set_price() returns trigger
language plpgsql as $$
begin
  new.price := public.tier_price(new.tier);
  if tg_op = 'UPDATE' then
    new.tag := old.tag;   -- BR7: a Tag never changes
  end if;
  return new;
end $$;
create trigger pairs_set_price before insert or update on public.pairs
  for each row execute function public.trg_pairs_set_price();

create or replace function public.trg_pairs_recalc() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform recalc_order_totals(coalesce(new.order_id, old.order_id));
  return null;
end $$;
create trigger pairs_recalc after insert or update or delete on public.pairs
  for each row execute function public.trg_pairs_recalc();

-- BR3: 1 to 6 Pairs per Order
create or replace function public.trg_pairs_max_six() returns trigger
language plpgsql as $$
begin
  if (select count(*) from public.pairs where order_id = new.order_id) > 6 then
    raise exception 'TOO_MANY_PAIRS';
  end if;
  return null;
end $$;
create trigger pairs_max_six after insert on public.pairs
  for each row execute function public.trg_pairs_max_six();

-- BR6: at most 3 Damage photos per Pair
create or replace function public.trg_damage_max_three() returns trigger
language plpgsql as $$
begin
  if new.photo_type = 'damage'
     and (select count(*) from public.pair_photos where pair_id = new.pair_id and photo_type = 'damage') > 3 then
    raise exception 'TOO_MANY_DAMAGE_PHOTOS';
  end if;
  return null;
end $$;
create trigger pair_photos_damage_max after insert on public.pair_photos
  for each row execute function public.trg_damage_max_three();

-- ---------- Slot limit and rescheduling (BR4, BR14) ----------
create or replace function public.trg_orders_slot_rules() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_count integer;
begin
  if tg_op = 'UPDATE'
     and new.pickup_date = old.pickup_date and new.pickup_slot = old.pickup_slot then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    -- Admin reschedule (BR14): only while Booked, to a future working-day slot
    if old.status <> 'booked' then
      raise exception 'RESCHEDULE_NOT_BOOKED';
    end if;
    if not is_working_day(new.pickup_date) then
      raise exception 'DATE_CLOSED';
    end if;
    if slot_start(new.pickup_date, new.pickup_slot) <= now() then
      raise exception 'SLOT_IN_PAST';
    end if;
  end if;

  if new.status <> 'cancelled' then
    -- serialise bookings for the same slot so two people can't take the last place
    perform pg_advisory_xact_lock(hashtext(new.pickup_date::text || new.pickup_slot::text));
    select count(*) into v_count from orders
     where pickup_date = new.pickup_date and pickup_slot = new.pickup_slot
       and status <> 'cancelled' and id <> new.id;
    if v_count >= 8 then
      raise exception 'SLOT_FULL';
    end if;
  end if;
  return new;
end $$;
create trigger orders_slot_rules before insert or update of pickup_date, pickup_slot on public.orders
  for each row execute function public.trg_orders_slot_rules();

-- ---------- Status changes (BR8) ----------
create or replace function public.trg_orders_status_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_from text := old.status::text;
  v_to text := new.status::text;
  v_waiting integer; v_photographed integer; v_incomplete integer;
begin
  if new.status = old.status then
    return new;
  end if;

  if not (
       (v_from = 'booked' and v_to in ('cancelled', 'collected'))
    or (v_from = 'collected' and v_to = 'cleaning')
    or (v_from = 'cleaning' and v_to = 'ready_for_delivery')
    or (v_from = 'ready_for_delivery' and v_to = 'out_for_delivery')
    or (v_from = 'out_for_delivery' and v_to = 'delivered')
  ) then
    raise exception 'INVALID_STATUS_CHANGE';
  end if;

  -- Cleaning steps are Admin-only (dashboard, where auth.uid() is null)
  if v_to in ('cleaning', 'ready_for_delivery') and auth.uid() is not null then
    raise exception 'NOT_ALLOWED';
  end if;

  if v_to = 'collected' then
    -- BR6: every Pair done, at least one Photographed with all 4 required photos
    select count(*) filter (where pair_status = 'waiting'),
           count(*) filter (where pair_status = 'photographed')
      into v_waiting, v_photographed
      from pairs where order_id = new.id;
    if v_waiting > 0 then raise exception 'PAIRS_NOT_DONE'; end if;
    if v_photographed = 0 then raise exception 'NOTHING_COLLECTED'; end if;
    select count(*) into v_incomplete from pairs p
     where p.order_id = new.id and p.pair_status = 'photographed'
       and (select count(distinct photo_type) from pair_photos ph
             where ph.pair_id = p.id and ph.photo_type <> 'damage') < 4;
    if v_incomplete > 0 then raise exception 'PHOTOS_MISSING'; end if;
    new.collected_at := coalesce(new.collected_at, now());
  elsif v_to = 'cleaning' then new.cleaning_at := coalesce(new.cleaning_at, now());
  elsif v_to = 'ready_for_delivery' then new.ready_at := coalesce(new.ready_at, now());
  elsif v_to = 'out_for_delivery' then new.out_for_delivery_at := coalesce(new.out_for_delivery_at, now());
  elsif v_to = 'delivered' then
    if new.payment_status <> 'paid' then raise exception 'PAYMENT_NEEDED'; end if;  -- BR10
    new.delivered_at := coalesce(new.delivered_at, now());
    new.is_late := new.is_late;  -- keep the flag for history
  elsif v_to = 'cancelled' then
    new.cancelled_at := coalesce(new.cancelled_at, now());
  end if;
  return new;
end $$;
create trigger orders_status_guard before update of status on public.orders
  for each row execute function public.trg_orders_status_guard();

-- Price fields are owned by recalc_order_totals; keep them consistent even for dashboard edits
create or replace function public.trg_orders_lock_money() returns trigger
language plpgsql as $$
begin
  if new.delivery_fee <> public.delivery_fee_for(new.subtotal)
     or new.total <> new.subtotal + public.delivery_fee_for(new.subtotal) then
    raise exception 'TOTALS_ARE_CALCULATED';
  end if;
  return new;
end $$;
create trigger orders_lock_money before update of subtotal, delivery_fee, total on public.orders
  for each row execute function public.trg_orders_lock_money();

-- Runner must have the Runner role
create or replace function public.trg_orders_runner_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.runner_id is not null
     and not exists (select 1 from profiles where id = new.runner_id and role = 'runner') then
    raise exception 'RUNNER_ROLE_REQUIRED';
  end if;
  return new;
end $$;
create trigger orders_runner_role before insert or update of runner_id on public.orders
  for each row execute function public.trg_orders_runner_role();

-- ---------- Notifications (PRD 4.5) ----------
create or replace function public.notify(p_recipient uuid, p_order uuid, p_text text) returns void
language sql security definer set search_path = public as $$
  insert into notifications (recipient_id, order_id, text)
  select p_recipient, p_order, p_text where p_recipient is not null
$$;

create or replace function public.trg_orders_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_when text;
begin
  if tg_op = 'INSERT' then
    perform notify(new.customer_id, new.id,
      'Pickup booked for ' || date_label(new.pickup_date) || ', ' || slot_label(new.pickup_slot) || '.');
    return null;
  end if;

  v_when := date_label(new.pickup_date) || ', ' || slot_label(new.pickup_slot);

  if new.runner_id is distinct from old.runner_id and new.runner_id is not null then
    if new.status = 'booked' then
      perform notify(new.runner_id, new.id, 'New job: pickup on ' || v_when || '.');
    else
      perform notify(new.runner_id, new.id, 'New job: delivery for Order #' || new.order_number || '.');
    end if;
  end if;

  if (new.pickup_date, new.pickup_slot) is distinct from (old.pickup_date, old.pickup_slot) then
    perform notify(new.customer_id, new.id, 'Pickup moved to ' || v_when || '.');
    perform notify(new.runner_id, new.id, 'Pickup moved to ' || v_when || '.');
  end if;

  if new.missed_pickups = 1 and old.missed_pickups = 0 and new.status = 'booked' then
    perform notify(new.customer_id, new.id, 'We couldn''t reach you for pickup. We''ll contact you to reschedule.');
  end if;

  if new.status is distinct from old.status then
    case new.status
      when 'collected' then
        perform notify(new.customer_id, new.id, 'We''ve collected your sneakers. Your photo record is ready.');
      when 'ready_for_delivery' then
        perform notify(new.customer_id, new.id, 'Your sneakers are clean and ready for delivery.');
      when 'out_for_delivery' then
        perform notify(new.customer_id, new.id, 'Your runner is on the way.');
      when 'delivered' then
        perform notify(new.customer_id, new.id, 'Delivered! Tell us how it went.');
      when 'cancelled' then
        if new.cancel_reason = 'nothing_collected' then
          perform notify(new.customer_id, new.id, 'No pairs were collected, so this order was cancelled. You weren''t charged.');
        elsif new.cancel_reason = 'missed_pickups' then
          perform notify(new.customer_id, new.id, 'We missed you twice, so this order was cancelled. You can book again any time.');
        end if;
      else null;
    end case;
  end if;
  return null;
end $$;
create trigger orders_notify after insert or update on public.orders
  for each row execute function public.trg_orders_notify();

create or replace function public.trg_reports_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    if new.status in ('resolved', 'dismissed') then
      new.closed_at := coalesce(new.closed_at, now());
    else
      new.closed_at := null;
    end if;
    perform notify(new.customer_id, new.order_id, 'Your report was updated.');
  end if;
  return new;
end $$;
create trigger reports_status before update of status on public.reports
  for each row execute function public.trg_reports_status();

-- ---------- Profiles: create on sign-up, protect role and address ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  -- Runner accounts are created by Admin without metadata; Admin then adds the profile row (PRD 2.4).
  if m ? 'full_name' then
    if not exists (select 1 from suburbs where id = (m ->> 'suburb_id')::uuid and is_active) then
      raise exception 'SUBURB_INACTIVE';
    end if;
    insert into profiles (id, full_name, phone, street, suburb_id, delivery_notes, role, is_18_or_older)
    values (new.id, btrim(m ->> 'full_name'), m ->> 'phone', btrim(m ->> 'street'),
            (m ->> 'suburb_id')::uuid, nullif(btrim(coalesce(m ->> 'delivery_notes', '')), ''),
            'customer', coalesce((m ->> 'is_18_or_older')::boolean, false));
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.trg_profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    if new.role <> old.role then raise exception 'NOT_ALLOWED'; end if;
  end if;
  if new.suburb_id is distinct from old.suburb_id and new.suburb_id is not null
     and not exists (select 1 from suburbs where id = new.suburb_id and is_active) then
    raise exception 'SUBURB_INACTIVE';
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.trg_profiles_guard();

-- ---------- Scheduled jobs (called by pg_cron, see 0005) ----------
create or replace function public.mark_late_orders() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update orders set is_late = true
   where not is_late
     and status in ('collected', 'cleaning', 'ready_for_delivery', 'out_for_delivery')
     and collected_at is not null
     and now() > late_deadline(collected_at);
  get diagnostics n = row_count;
  return n;
end $$;

-- BR15 candidates: 90 days after Delivered, or 90 days after the report closed, whichever is later
create or replace function public.photos_due_for_deletion()
returns table (photo_id uuid, storage_path text, order_id uuid)
language sql stable security definer set search_path = public as $$
  select ph.id, ph.storage_path, o.id
    from pair_photos ph
    join pairs p on p.id = ph.pair_id
    join orders o on o.id = p.order_id
    left join reports r on r.order_id = o.id
   where o.status = 'delivered'
     and o.delivered_at < now() - interval '90 days'
     and (r.id is null or (r.status <> 'open' and r.closed_at < now() - interval '90 days'))
$$;

create or replace function public.purge_old_records() returns void
language sql security definer set search_path = public as $$
  delete from notifications where created_at < now() - interval '30 days';
  delete from orders where anonymised_at is not null and anonymised_at < now() - interval '5 years';
$$;
