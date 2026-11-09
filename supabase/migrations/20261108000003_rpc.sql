-- SoleCare app actions (RPCs). The app never updates orders/pairs directly:
-- every change goes through one of these functions, which check who is calling and apply the rules.
-- Errors are raised as short codes; lib/errors.ts maps them to the exact PRD messages.

create or replace function public.current_role_is(p_role public.user_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = p_role)
$$;

-- ---------- Customer ----------

-- S6: availability for the date chips and slot buttons (counts only, no other customers' data)
create or replace function public.slot_availability(p_from date, p_to date)
returns table (pickup_date date, pickup_slot public.pickup_slot, booked integer)
language sql stable security definer set search_path = public as $$
  select o.pickup_date, o.pickup_slot, count(*)::integer
    from orders o
   where o.pickup_date between p_from and p_to and o.status <> 'cancelled'
   group by 1, 2
$$;

-- US3 / BR3, BR4, BR7, BR13
create or replace function public.book_order(p_pickup_date date, p_pickup_slot public.pickup_slot, p_pairs jsonb)
returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_profile profiles;
  v_order orders;
  v_pair jsonb;
  v_pos integer := 0;
begin
  select * into v_profile from profiles where id = v_uid;
  if v_profile.id is null or v_profile.role <> 'customer' then raise exception 'NOT_ALLOWED'; end if;

  if (select count(*) from orders where customer_id = v_uid and status not in ('delivered', 'cancelled')) >= 3 then
    raise exception 'MAX_ACTIVE_ORDERS';
  end if;

  if jsonb_typeof(p_pairs) <> 'array' or jsonb_array_length(p_pairs) not between 1 and 6 then
    raise exception 'INVALID_PAIRS';
  end if;

  if not is_working_day(p_pickup_date) then raise exception 'DATE_CLOSED'; end if;
  if slot_start(p_pickup_date, p_pickup_slot) < now() + interval '12 hours' then raise exception 'SLOT_TOO_SOON'; end if;
  if p_pickup_date > sast_today() + 7 then raise exception 'SLOT_TOO_FAR'; end if;
  if not exists (select 1 from suburbs where id = v_profile.suburb_id and is_active) then
    raise exception 'SUBURB_INACTIVE';
  end if;

  insert into orders (customer_id, pickup_date, pickup_slot, street, suburb_id, delivery_notes)
  values (v_uid, p_pickup_date, p_pickup_slot, v_profile.street, v_profile.suburb_id, v_profile.delivery_notes)
  returning * into v_order;

  for v_pair in select * from jsonb_array_elements(p_pairs) loop
    v_pos := v_pos + 1;
    insert into pairs (order_id, position, name, tier)
    values (v_order.id, v_pos, btrim(v_pair ->> 'name'), coalesce((v_pair ->> 'tier')::tier, 'basic'));
  end loop;

  select * into v_order from orders where id = v_order.id;
  return v_order;
end $$;

-- M2 / BR5
create or replace function public.cancel_order(p_order_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v orders;
begin
  select * into v from orders where id = p_order_id for update;
  if v.id is null or v.customer_id is distinct from auth.uid() then raise exception 'NOT_ALLOWED'; end if;
  if v.status <> 'booked' or slot_start(v.pickup_date, v.pickup_slot) - now() < interval '2 hours' then
    raise exception 'TOO_LATE_TO_CANCEL';
  end if;
  update orders set status = 'cancelled', cancel_reason = 'customer_cancelled' where id = p_order_id;
end $$;

-- M3 / BR11
create or replace function public.submit_report(p_order_id uuid, p_reason public.report_reason, p_details text)
returns void
language plpgsql security definer set search_path = public as $$
declare v orders;
begin
  select * into v from orders where id = p_order_id;
  if v.id is null or v.customer_id is distinct from auth.uid() then raise exception 'NOT_ALLOWED'; end if;
  if v.status <> 'delivered' or now() > v.delivered_at + interval '48 hours' then raise exception 'REPORT_WINDOW_PASSED'; end if;
  if exists (select 1 from reports where order_id = p_order_id) then raise exception 'ALREADY_REPORTED'; end if;
  insert into reports (order_id, customer_id, reason, details)
  values (p_order_id, auth.uid(), p_reason, nullif(btrim(coalesce(p_details, '')), ''));
end $$;

-- M4 / BR12
create or replace function public.submit_rating(p_order_id uuid, p_stars integer, p_comment text)
returns void
language plpgsql security definer set search_path = public as $$
declare v orders;
begin
  select * into v from orders where id = p_order_id;
  if v.id is null or v.customer_id is distinct from auth.uid() then raise exception 'NOT_ALLOWED'; end if;
  if v.status <> 'delivered' or now() > v.delivered_at + interval '14 days' then raise exception 'RATING_WINDOW_PASSED'; end if;
  if exists (select 1 from ratings where order_id = p_order_id) then raise exception 'ALREADY_RATED'; end if;
  insert into ratings (order_id, customer_id, stars, comment)
  values (p_order_id, auth.uid(), p_stars, nullif(btrim(coalesce(p_comment, '')), ''));
end $$;

-- Opening S7 or S10 clears the red dot
create or replace function public.mark_order_read(p_order_id uuid) returns void
language sql security definer set search_path = public as $$
  update notifications set is_read = true
   where recipient_id = auth.uid() and order_id = p_order_id and not is_read
$$;

-- M1: why the account can't be deleted yet (null = OK)
create or replace function public.delete_account_blocker() returns text
language sql stable security definer set search_path = public as $$
  select case
    when exists (select 1 from orders where customer_id = auth.uid() and status not in ('delivered', 'cancelled'))
      then 'ACTIVE_ORDER'
    when exists (select 1 from reports where customer_id = auth.uid() and status = 'open')
      then 'OPEN_REPORT'
  end
$$;

-- BR17: called only by the delete-account Edge Function (service role), after photos are removed from Storage
create or replace function public.anonymise_customer(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from pair_photos where pair_id in (
    select p.id from pairs p join orders o on o.id = p.order_id where o.customer_id = p_user);
  delete from reports where customer_id = p_user;
  delete from ratings where customer_id = p_user;
  delete from notifications where order_id in (select id from orders where customer_id = p_user);
  update orders
     set street = null, suburb_id = null, delivery_notes = null,
         anonymised_at = now(), photos_deleted_at = coalesce(photos_deleted_at, now()),
         customer_id = null
   where customer_id = p_user;
end $$;

-- ---------- Runner ----------

create or replace function public.assert_runner_job(p_order_id uuid) returns public.orders
language plpgsql security definer set search_path = public as $$
declare v orders;
begin
  select * into v from orders where id = p_order_id for update;
  if v.id is null or v.runner_id is distinct from auth.uid() or not current_role_is('runner') then
    raise exception 'NOT_ALLOWED';
  end if;
  return v;
end $$;

-- S11 "Save pair": records the uploaded photos and marks the Pair Photographed (BR6)
-- p_photos: [{ "photo_type": "top", "storage_path": "<order>/<pair>/top.jpg", "damage_note": null }, ...]
create or replace function public.runner_save_pair(p_pair_id uuid, p_photos jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v orders; v_pair pairs; ph jsonb;
begin
  select * into v_pair from pairs where id = p_pair_id;
  if v_pair.id is null then raise exception 'NOT_ALLOWED'; end if;
  v := assert_runner_job(v_pair.order_id);
  if v.status <> 'booked' then raise exception 'NOT_ALLOWED'; end if;

  delete from pair_photos where pair_id = p_pair_id;   -- re-saving replaces the earlier set
  for ph in select * from jsonb_array_elements(p_photos) loop
    if split_part(ph ->> 'storage_path', '/', 1) <> v.id::text
       or split_part(ph ->> 'storage_path', '/', 2) <> p_pair_id::text then
      raise exception 'NOT_ALLOWED';
    end if;
    insert into pair_photos (pair_id, photo_type, storage_path, damage_note)
    values (p_pair_id, (ph ->> 'photo_type')::photo_type, ph ->> 'storage_path',
            nullif(btrim(coalesce(ph ->> 'damage_note', '')), ''));
  end loop;

  if (select count(distinct photo_type) from pair_photos where pair_id = p_pair_id and photo_type <> 'damage') < 4 then
    raise exception 'PHOTOS_MISSING';
  end if;
  update pairs set pair_status = 'photographed', not_collected_reason = null where id = p_pair_id;
end $$;

-- S11 "Not collected" (BR6)
create or replace function public.runner_pair_not_collected(p_pair_id uuid, p_reason public.not_collected_reason)
returns void
language plpgsql security definer set search_path = public as $$
declare v orders; v_order_id uuid;
begin
  select order_id into v_order_id from pairs where id = p_pair_id;
  if v_order_id is null then raise exception 'NOT_ALLOWED'; end if;
  v := assert_runner_job(v_order_id);
  if v.status <> 'booked' then raise exception 'NOT_ALLOWED'; end if;
  delete from pair_photos where pair_id = p_pair_id;
  update pairs set pair_status = 'not_collected', not_collected_reason = p_reason where id = p_pair_id;
end $$;

-- S10 "Mark as collected" / "Close job – nothing collected" (BR6)
create or replace function public.runner_finish_pickup(p_order_id uuid) returns public.order_status
language plpgsql security definer set search_path = public as $$
declare v orders; v_waiting integer; v_photographed integer;
begin
  v := assert_runner_job(p_order_id);
  if v.status <> 'booked' then raise exception 'NOT_ALLOWED'; end if;
  select count(*) filter (where pair_status = 'waiting'), count(*) filter (where pair_status = 'photographed')
    into v_waiting, v_photographed from pairs where order_id = p_order_id;
  if v_waiting > 0 then raise exception 'PAIRS_NOT_DONE'; end if;
  if v_photographed = 0 then
    update orders set status = 'cancelled', cancel_reason = 'nothing_collected' where id = p_order_id;
    return 'cancelled';
  end if;
  update orders set status = 'collected' where id = p_order_id;
  return 'collected';
end $$;

-- S10 "Customer not available" (BR14)
create or replace function public.runner_customer_not_available(p_order_id uuid) returns public.order_status
language plpgsql security definer set search_path = public as $$
declare v orders;
begin
  v := assert_runner_job(p_order_id);
  if v.status <> 'booked' then raise exception 'NOT_ALLOWED'; end if;
  if exists (select 1 from pairs where order_id = p_order_id and pair_status <> 'waiting') then
    raise exception 'PICKUP_STARTED';
  end if;
  if v.missed_pickups >= 1 then
    update orders set missed_pickups = 2, status = 'cancelled', cancel_reason = 'missed_pickups' where id = p_order_id;
    return 'cancelled';
  end if;
  update orders set missed_pickups = 1 where id = p_order_id;
  return 'booked';
end $$;

-- S10 "Start delivery"
create or replace function public.runner_start_delivery(p_order_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v orders;
begin
  v := assert_runner_job(p_order_id);
  if v.status <> 'ready_for_delivery' then raise exception 'INVALID_STATUS_CHANGE'; end if;
  update orders set status = 'out_for_delivery' where id = p_order_id;
end $$;

-- M5 "Payment received and delivered" (BR10)
create or replace function public.runner_confirm_delivery(p_order_id uuid, p_method public.payment_method) returns void
language plpgsql security definer set search_path = public as $$
declare v orders;
begin
  v := assert_runner_job(p_order_id);
  if v.status <> 'out_for_delivery' then raise exception 'INVALID_STATUS_CHANGE'; end if;
  update orders set payment_status = 'paid', payment_method = p_method where id = p_order_id;
  update orders set status = 'delivered' where id = p_order_id;
end $$;

-- ---------- Log-in lock (Section 5: 5 wrong passwords -> 15 minutes) ----------
create or replace function public.login_locked_until(p_email text) returns timestamptz
language sql stable security definer set search_path = public as $$
  select locked_until from login_attempts where email = lower(btrim(p_email)) and locked_until > now()
$$;

create or replace function public.record_login_result(p_email text, p_success boolean) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare v_email text := lower(btrim(p_email)); v login_attempts;
begin
  if p_success then
    delete from login_attempts where email = v_email;
    return null;
  end if;
  insert into login_attempts (email, failed_count, updated_at) values (v_email, 1, now())
  on conflict (email) do update
    set failed_count = case when login_attempts.locked_until is not null and login_attempts.locked_until <= now()
                            then 1 else login_attempts.failed_count + 1 end,
        locked_until = case when login_attempts.locked_until is not null and login_attempts.locked_until <= now()
                            then null else login_attempts.locked_until end,
        updated_at = now()
  returning * into v;
  if v.failed_count >= 5 then
    update login_attempts set locked_until = now() + interval '15 minutes', failed_count = 0
     where email = v_email returning * into v;
  end if;
  return v.locked_until;
end $$;
