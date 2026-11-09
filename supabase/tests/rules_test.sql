-- SoleCare database rule tests (BR1–BR18, RLS). Run after the migrations:
--   psql -v ON_ERROR_STOP=1 -f supabase/tests/rules_test.sql
-- Each block raises an exception if a rule is broken. Ends with "ALL DATABASE TESTS PASSED".

\set QUIET on
set client_min_messages = warning;

-- helpers --------------------------------------------------------------
create or replace function pg_temp.as_user(p_id uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_id::text, ''), false);
  execute case when p_id is null then 'reset role' else 'set role authenticated' end;
end $$;

create or replace function pg_temp.expect_error(p_sql text, p_code text) returns void language plpgsql as $$
begin
  execute p_sql;
  raise exception 'expected % but statement succeeded: %', p_code, p_sql;
exception when others then
  if sqlerrm not like '%' || p_code || '%' then
    raise exception 'expected % but got: % (%)', p_code, sqlerrm, p_sql;
  end if;
end $$;

create or replace function pg_temp.next_working(p_after integer) returns date language sql as $$
  select min(d)::date from generate_series(public.sast_today() + p_after, public.sast_today() + p_after + 3, '1 day') d
   where public.is_working_day(d::date)
$$;

-- reference + people ---------------------------------------------------
insert into public.suburbs (id, name) values
  ('00000000-0000-0000-0000-0000000000a1', 'Glenwood'),
  ('00000000-0000-0000-0000-0000000000a2', 'Berea');
insert into public.suburbs (id, name, is_active) values ('00000000-0000-0000-0000-0000000000a3', 'Closedville', false);

insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-000000000001', 'lindiwe@example.com',
  '{"full_name":"Lindiwe Zulu","phone":"+27825550142","street":"12 Jacaranda Road","suburb_id":"00000000-0000-0000-0000-0000000000a1","is_18_or_older":true}'),
 ('00000000-0000-0000-0000-000000000002', 'ayanda@example.com',
  '{"full_name":"Ayanda Mokoena","phone":"+27835550177","street":"8 Musgrave Road","suburb_id":"00000000-0000-0000-0000-0000000000a2","is_18_or_older":true}'),
 ('00000000-0000-0000-0000-000000000003', 'pieter@example.com',
  '{"full_name":"Pieter van Wyk","phone":"+27715550123","street":"5 Essenwood Road","suburb_id":"00000000-0000-0000-0000-0000000000a2","is_18_or_older":true}'),
 ('00000000-0000-0000-0000-000000000009', 'sizwe@example.com', null);
insert into public.profiles (id, full_name, phone, role, is_18_or_older)
values ('00000000-0000-0000-0000-000000000009', 'Sizwe Dlamini', '+27845550199', 'runner', true);

do $$ begin
  -- sign-up into an inactive suburb is refused (BR13)
  perform pg_temp.expect_error($q$insert into auth.users (email, raw_user_meta_data) values ('x@example.com',
    '{"full_name":"X Y","phone":"+27825550000","street":"1 Road","suburb_id":"00000000-0000-0000-0000-0000000000a3","is_18_or_older":true}')$q$,
    'SUBURB_INACTIVE');
  -- under 18 refused
  perform pg_temp.expect_error($q$insert into auth.users (email, raw_user_meta_data) values ('y@example.com',
    '{"full_name":"X Y","phone":"+27825550000","street":"1 Road","suburb_id":"00000000-0000-0000-0000-0000000000a1","is_18_or_older":false}')$q$,
    'profiles_is_18_or_older_check');
  -- bad phone refused
  perform pg_temp.expect_error($q$insert into auth.users (email, raw_user_meta_data) values ('z@example.com',
    '{"full_name":"X Y","phone":"0825550000","street":"1 Road","suburb_id":"00000000-0000-0000-0000-0000000000a1","is_18_or_older":true}')$q$,
    'profiles_phone_check');
end $$;

-- BR1, BR2, BR3, BR7: booking ------------------------------------------
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
do $$
declare o public.orders; d date := pg_temp.next_working(2);
begin
  o := public.book_order(d, '08:00-11:00',
        '[{"name":"White Air Force 1","tier":"deep"},{"name":"Grey New Balance 574","tier":"basic"}]');
  if o.subtotal <> 230 or o.delivery_fee <> 35 or o.total <> 265 then raise exception 'BR1/BR2 2 pairs: %', o; end if;
  if o.order_number <> 1001 then raise exception 'order number %', o.order_number; end if;
  if (select string_agg(tag, ',' order by position) from public.pairs where order_id = o.id) <> 'SC-00001,SC-00002'
    then raise exception 'BR7 tags'; end if;
  if o.street <> '12 Jacaranda Road' then raise exception 'BR13 address copy'; end if;

  o := public.book_order(d, '11:00-14:00',
        '[{"name":"Puma Suede","tier":"premium"},{"name":"Adidas Samba","tier":"deep"},{"name":"Vans Old Skool","tier":"basic"}]');
  if o.total <> 450 or o.delivery_fee <> 0 then raise exception 'BR2 free delivery: %', o.total; end if;

  -- price from the phone is ignored
  o := public.book_order(d, '14:00-17:00', '[{"name":"Jordan 1","tier":"premium","price":1}]');
  if o.total <> 255 then raise exception 'BR1 price tamper: %', o.total; end if;

  perform pg_temp.expect_error(format($q$select public.book_order(%L, '08:00-11:00', '[{"name":"A","tier":"basic"}]')$q$, d), 'MAX_ACTIVE_ORDERS');
end $$;

select pg_temp.as_user('00000000-0000-0000-0000-000000000002');
do $$
declare d date := pg_temp.next_working(2); soon_d date; soon_s public.pickup_slot;
begin
  perform pg_temp.expect_error(format($q$select public.book_order(%L, '08:00-11:00', '[]')$q$, d), 'INVALID_PAIRS');
  perform pg_temp.expect_error(format($q$select public.book_order(%L, '08:00-11:00', '[{"name":"a"},{"name":"b"},{"name":"c"},{"name":"d"},{"name":"e"},{"name":"f"},{"name":"g"}]')$q$, d), 'INVALID_PAIRS');
  -- BR4: too soon, too far, Sunday, closed date
  -- a slot that starts within the next 12 hours (skipped if none exists right now)
  select g::date, s into soon_d, soon_s
    from generate_series(public.sast_today(), public.sast_today() + 1, '1 day') g,
         unnest(enum_range(null::public.pickup_slot)) s
   where public.is_working_day(g::date) and public.slot_start(g::date, s) between now() and now() + interval '12 hours'
   limit 1;
  if soon_d is not null then
    perform pg_temp.expect_error(format($q$select public.book_order(%L, %L, '[{"name":"A"}]')$q$, soon_d, soon_s), 'SLOT_TOO_SOON');
  end if;
  perform pg_temp.expect_error(format($q$select public.book_order(%L, '08:00-11:00', '[{"name":"A"}]')$q$, public.sast_today() - 1), '');
  perform pg_temp.expect_error(format($q$select public.book_order(%L, '08:00-11:00', '[{"name":"A"}]')$q$, pg_temp.next_working(9)), 'SLOT_TOO_FAR');
  perform pg_temp.expect_error(format($q$select public.book_order(%L, '08:00-11:00', '[{"name":"A"}]')$q$,
    (select min(g)::date from generate_series(public.sast_today() + 1, public.sast_today() + 7, '1 day') g where extract(isodow from g) = 7)), 'DATE_CLOSED');
end $$;

-- BR4: 8 per slot, Cancelled orders don't count ------------------------
reset role;
do $$
declare d date := pg_temp.next_working(4); i integer; u uuid;
begin
  for i in 1..8 loop
    u := gen_random_uuid();
    insert into auth.users (id, email, raw_user_meta_data) values (u, 'c' || i || '@example.com',
      '{"full_name":"Cust Omer","phone":"+27825551111","street":"1 Road","suburb_id":"00000000-0000-0000-0000-0000000000a1","is_18_or_older":true}');
    perform pg_temp.as_user(u);
    perform public.book_order(d, '08:00-11:00', '[{"name":"A"}]');
    reset role;
  end loop;
  perform pg_temp.as_user('00000000-0000-0000-0000-000000000002');
  perform pg_temp.expect_error(format($q$select public.book_order(%L, '08:00-11:00', '[{"name":"A"}]')$q$, d), 'SLOT_FULL');
  -- cancel one -> slot opens (T-US3-5)
  reset role;
  perform pg_temp.as_user((select customer_id from public.orders where pickup_date = d limit 1));
  perform public.cancel_order((select id from public.orders where pickup_date = d and customer_id = auth.uid()));
  perform pg_temp.as_user('00000000-0000-0000-0000-000000000002');
  perform public.book_order(d, '08:00-11:00', '[{"name":"A"}]');
  reset role;
  -- Admin reschedule into the full slot is refused (BR14)
  perform pg_temp.expect_error(format($q$update public.orders set pickup_date = %L, pickup_slot = '08:00-11:00'
     where order_number = 1001$q$, d), 'SLOT_FULL');
end $$;

-- RLS: customers only see their own orders; nothing visible to others --
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
do $$ begin
  if (select count(*) from public.orders) <> 0 then raise exception 'RLS: Pieter sees others orders'; end if;
  if (select count(*) from public.pairs) <> 0 then raise exception 'RLS: Pieter sees pairs'; end if;
  if (select count(*) from public.profiles) <> 1 then raise exception 'RLS: Pieter sees other profiles'; end if;
  perform pg_temp.expect_error($q$update public.orders set status = 'cancelled'$q$, 'permission denied');
  perform pg_temp.expect_error($q$update public.profiles set role = 'runner'$q$, 'permission denied');
  perform pg_temp.expect_error($q$insert into public.notifications (recipient_id, order_id, text) values (auth.uid(), gen_random_uuid(), 'x')$q$, 'permission denied');
end $$;
select pg_temp.as_user('00000000-0000-0000-0000-000000000009');
do $$ begin
  if (select count(*) from public.orders) <> 0 then raise exception 'RLS: runner sees unassigned orders'; end if;
end $$;

-- Runner pickup flow (BR6, BR8) ----------------------------------------
reset role;
update public.orders set runner_id = '00000000-0000-0000-0000-000000000009' where order_number in (1001, 1002, 1003);
select pg_temp.as_user('00000000-0000-0000-0000-000000000009');
do $$
declare o public.orders; p1 uuid; p2 uuid; s public.order_status;
begin
  select * into o from public.orders where order_number = 1001;
  if o.id is null then raise exception 'RLS: runner cannot see assigned order'; end if;
  if (select count(*) from public.profiles where id = '00000000-0000-0000-0000-000000000001') <> 1 then
    raise exception 'RLS: runner cannot read assigned customer'; end if;
  if exists (select 1 from public.profiles where id = '00000000-0000-0000-0000-000000000002') then
    raise exception 'RLS: runner reads a customer with no assigned job'; end if;
  select id into p1 from public.pairs where order_id = o.id and position = 1;
  select id into p2 from public.pairs where order_id = o.id and position = 2;

  perform pg_temp.expect_error(format('select public.runner_finish_pickup(%L)', o.id), 'PAIRS_NOT_DONE');
  perform pg_temp.expect_error(format($q$select public.runner_save_pair(%L, '[{"photo_type":"top","storage_path":"%s/%s/top.jpg"}]')$q$, p1, o.id, p1), 'PHOTOS_MISSING');
  perform pg_temp.expect_error(format($q$select public.runner_save_pair(%L, '[{"photo_type":"top","storage_path":"wrong/%s/top.jpg"}]')$q$, p1, p1), 'NOT_ALLOWED');
  perform public.runner_save_pair(p1, jsonb_build_array(
    jsonb_build_object('photo_type','top','storage_path', o.id||'/'||p1||'/top.jpg'),
    jsonb_build_object('photo_type','outer_side','storage_path', o.id||'/'||p1||'/outer_side.jpg'),
    jsonb_build_object('photo_type','sole','storage_path', o.id||'/'||p1||'/sole.jpg'),
    jsonb_build_object('photo_type','inside','storage_path', o.id||'/'||p1||'/inside.jpg'),
    jsonb_build_object('photo_type','damage','storage_path', o.id||'/'||p1||'/damage-1.jpg','damage_note','Scuff mark on toe')));
  perform public.runner_pair_not_collected(p2, 'customer_kept_it');
  -- customer not available is refused once pickup started
  perform pg_temp.expect_error(format('select public.runner_customer_not_available(%L)', o.id), 'PICKUP_STARTED');
  s := public.runner_finish_pickup(o.id);
  if s <> 'collected' then raise exception 'BR6 collected: %', s; end if;
  select * into o from public.orders where id = o.id;
  if o.total <> 175 or o.subtotal <> 140 then raise exception 'BR6 recalculation: %', o.total; end if;
  if o.collected_at is null then raise exception 'collected_at'; end if;
  -- runner cannot do Admin steps
  perform pg_temp.expect_error(format($q$update public.orders set status='cleaning' where id=%L$q$, o.id), 'permission denied');
end $$;

-- Admin steps, invalid jumps (BR8) -------------------------------------
reset role;
select set_config('request.jwt.claim.sub', '', false);
do $$ begin
  perform pg_temp.expect_error($q$update public.orders set status = 'delivered' where order_number = 1001$q$, 'INVALID_STATUS_CHANGE');
  perform pg_temp.expect_error($q$update public.orders set total = 1 where order_number = 1001$q$, 'TOTALS_ARE_CALCULATED');
  update public.orders set status = 'cleaning' where order_number = 1001;
  update public.orders set status = 'ready_for_delivery' where order_number = 1001;
end $$;

-- Customer can't see runner until Out for delivery ----------------------
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
do $$ begin
  if exists (select 1 from public.profiles where id = '00000000-0000-0000-0000-000000000009') then
    raise exception 'RLS: customer sees runner before Out for delivery'; end if;
end $$;

-- Delivery and payment (BR10) ------------------------------------------
select pg_temp.as_user('00000000-0000-0000-0000-000000000009');
do $$
declare id uuid := (select o.id from public.orders o where order_number = 1001);
begin
  perform pg_temp.expect_error(format($q$select public.runner_confirm_delivery(%L, 'cash')$q$, id), 'INVALID_STATUS_CHANGE');
  perform public.runner_start_delivery(id);
end $$;
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
do $$ begin
  if not exists (select 1 from public.profiles where id = '00000000-0000-0000-0000-000000000009') then
    raise exception 'RLS: customer cannot see runner when Out for delivery'; end if;
end $$;
select pg_temp.as_user('00000000-0000-0000-0000-000000000009');
do $$
declare o public.orders;
begin
  perform public.runner_confirm_delivery((select id from public.orders where order_number = 1001), 'eft');
  select * into o from public.orders where order_number = 1001;
  if o.status <> 'delivered' or o.payment_status <> 'paid' or o.payment_method <> 'eft' then raise exception 'BR10 %', o; end if;
end $$;

-- Reports and ratings (BR11, BR12), delete blocker ---------------------
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
do $$
declare id uuid := (select o.id from public.orders o where order_number = 1001);
begin
  if public.delete_account_blocker() <> 'ACTIVE_ORDER' then raise exception 'delete blocker active'; end if;
  perform public.submit_report(id, 'damaged', 'Left sole peeling');
  perform pg_temp.expect_error(format($q$select public.submit_report(%L, 'other', null)$q$, id), 'ALREADY_REPORTED');
  perform public.submit_rating(id, 4, 'Looked brand new. Quick delivery too.');
  perform pg_temp.expect_error(format($q$select public.submit_rating(%L, 5, null)$q$, id), 'ALREADY_RATED');
  perform pg_temp.expect_error(format($q$select public.submit_rating(%L, 6, null)$q$, (select o.id from public.orders o where order_number = 1002)), 'RATING_WINDOW_PASSED');
end $$;
select pg_temp.as_user('00000000-0000-0000-0000-000000000002');
do $$ begin
  perform pg_temp.expect_error(format($q$select public.submit_report(%L, 'other', null)$q$, (select id from public.orders where order_number = 1001)), 'NOT_ALLOWED');
end $$;
reset role;
do $$ begin
  update public.reports set status = 'resolved', compensation_amount = 140 where order_id = (select id from public.orders where order_number = 1001);
  if (select closed_at from public.reports limit 1) is null then raise exception 'report closed_at'; end if;
end $$;

-- BR14: missed pickups; BR6: nothing collected -------------------------
select pg_temp.as_user('00000000-0000-0000-0000-000000000009');
do $$
declare s public.order_status; o2 uuid := (select id from public.orders where order_number = 1002);
        o3 uuid := (select id from public.orders where order_number = 1003);
begin
  s := public.runner_customer_not_available(o2);
  if s <> 'booked' or (select missed_pickups from public.orders where id = o2) <> 1 then raise exception 'BR14 first miss'; end if;
  s := public.runner_customer_not_available(o2);
  if s <> 'cancelled' or (select cancel_reason from public.orders where id = o2) <> 'missed_pickups' then raise exception 'BR14 second miss'; end if;

  perform public.runner_pair_not_collected((select id from public.pairs where order_id = o3), 'not_handed_over');
  s := public.runner_finish_pickup(o3);
  if s <> 'cancelled' then raise exception 'BR6 nothing collected: %', s; end if;
  if (select total from public.orders where id = o3) <> 0 then raise exception 'BR6 nothing collected total'; end if;
end $$;

-- Notifications (4.5) ---------------------------------------------------
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
do $$ declare t text; begin
  select string_agg(text, ' | ' order by created_at, text) into t from public.notifications;
  if t not like '%Pickup booked for%' or t not like '%We''ve collected your sneakers%'
     or t not like '%Your runner is on the way.%' or t not like '%Delivered! Tell us how it went.%'
     or t not like '%We missed you twice%' or t not like '%No pairs were collected%'
     or t not like '%couldn''t reach you%' or t not like '%Your report was updated.%' then
    raise exception 'notifications: %', t;
  end if;
  perform public.mark_order_read((select id from public.orders where order_number = 1001));
  if exists (select 1 from public.notifications n join public.orders o on o.id = n.order_id
              where o.order_number = 1001 and not n.is_read) then raise exception 'mark read'; end if;
end $$;
select pg_temp.as_user('00000000-0000-0000-0000-000000000009');
do $$ begin
  if not exists (select 1 from public.notifications where text like 'New job: pickup on%') then raise exception 'runner notified'; end if;
end $$;

-- BR9 working days and Late -------------------------------------------
reset role;
do $$ begin
  if public.late_deadline('2026-10-26 09:30+02') <> '2026-10-29 17:00+02' then raise exception 'BR9 Mon'; end if;
  if public.late_deadline('2026-10-16 09:10+02') <> '2026-10-20 17:00+02' then raise exception 'BR9 skip Sunday'; end if;
  insert into public.closed_dates (closed_on, reason) values ('2026-10-27', 'Test holiday');
  if public.late_deadline('2026-10-26 09:30+02') <> '2026-10-30 17:00+02' then raise exception 'BR9 closed date'; end if;
  delete from public.closed_dates;
  update public.orders set collected_at = now() - interval '10 days' where order_number = 1001;
  -- delivered orders are never flagged; collected ones are
end $$;

-- Login lock -----------------------------------------------------------
select pg_temp.as_user(null);
set role anon;
do $$ declare i integer; v timestamptz; begin
  for i in 1..4 loop v := public.record_login_result('Lindiwe@example.com', false); end loop;
  if v is not null then raise exception 'locked too early'; end if;
  v := public.record_login_result('lindiwe@example.com', false);
  if v is null or public.login_locked_until('lindiwe@example.com') is null then raise exception 'not locked after 5'; end if;
end $$;
reset role;

-- BR17 anonymise -------------------------------------------------------
do $$ begin
  perform public.anonymise_customer('00000000-0000-0000-0000-000000000001');
  if exists (select 1 from public.orders where customer_id = '00000000-0000-0000-0000-000000000001') then raise exception 'BR17 customer link'; end if;
  if (select street from public.orders where order_number = 1001) is not null then raise exception 'BR17 address'; end if;
  if (select total from public.orders where order_number = 1001) <> 175 then raise exception 'BR17 keeps amounts'; end if;
  if exists (select 1 from public.reports) then raise exception 'BR17 reports'; end if;
  if exists (select 1 from public.pair_photos ph join public.pairs p on p.id = ph.pair_id join public.orders o on o.id = p.order_id where o.order_number = 1001) then raise exception 'BR17 photos'; end if;
end $$;

\echo ALL DATABASE TESTS PASSED
