-- SoleCare Row-Level Security and grants (PRD 11.4, 12.3).
-- Principle: users READ through RLS; they WRITE only through the RPCs in 0003 (plus own-profile edits).

alter table public.suburbs enable row level security;
alter table public.closed_dates enable row level security;
alter table public.payment_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.pairs enable row level security;
alter table public.pair_photos enable row level security;
alter table public.reports enable row level security;
alter table public.ratings enable row level security;
alter table public.notifications enable row level security;
alter table public.login_attempts enable row level security;

-- Start from nothing, then grant only what is needed
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;
revoke all on all sequences in schema public from anon, authenticated;

-- ---------- Reference data ----------
grant select on public.suburbs, public.closed_dates to anon, authenticated;
create policy "anyone reads suburbs" on public.suburbs for select to anon, authenticated using (true);
create policy "anyone reads closed dates" on public.closed_dates for select to anon, authenticated using (true);

grant select on public.payment_settings to authenticated;
create policy "logged in reads payment settings" on public.payment_settings for select to authenticated using (true);

-- ---------- Profiles ----------
grant select on public.profiles to authenticated;
grant update (full_name, phone, street, suburb_id, delivery_notes) on public.profiles to authenticated;

create policy "read own profile" on public.profiles for select to authenticated
  using (id = auth.uid());
-- Runner reads the customers of jobs assigned to them
create policy "runner reads assigned customers" on public.profiles for select to authenticated
  using (exists (select 1 from public.orders o where o.customer_id = profiles.id and o.runner_id = auth.uid()));
-- Customer reads the Runner only while the Order is Out for delivery
create policy "customer reads runner when out for delivery" on public.profiles for select to authenticated
  using (exists (select 1 from public.orders o
                  where o.runner_id = profiles.id and o.customer_id = auth.uid()
                    and o.status = 'out_for_delivery'));
create policy "update own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- ---------- Orders and Pairs ----------
grant select on public.orders, public.pairs, public.pair_photos to authenticated;

create policy "read own or assigned orders" on public.orders for select to authenticated
  using (customer_id = auth.uid() or runner_id = auth.uid());

create policy "read pairs of visible orders" on public.pairs for select to authenticated
  using (exists (select 1 from public.orders o where o.id = pairs.order_id
                  and (o.customer_id = auth.uid() or o.runner_id = auth.uid())));

create policy "read photos of visible orders" on public.pair_photos for select to authenticated
  using (exists (select 1 from public.pairs p join public.orders o on o.id = p.order_id
                  where p.id = pair_photos.pair_id
                    and (o.customer_id = auth.uid() or o.runner_id = auth.uid())));

-- ---------- Reports, ratings, notifications ----------
grant select on public.reports, public.ratings, public.notifications to authenticated;
create policy "read own reports" on public.reports for select to authenticated using (customer_id = auth.uid());
create policy "read own ratings" on public.ratings for select to authenticated using (customer_id = auth.uid());
create policy "read own notifications" on public.notifications for select to authenticated using (recipient_id = auth.uid());

-- ---------- Functions the app may call ----------
grant execute on function public.slot_availability(date, date) to authenticated;
grant execute on function public.book_order(date, public.pickup_slot, jsonb) to authenticated;
grant execute on function public.cancel_order(uuid) to authenticated;
grant execute on function public.submit_report(uuid, public.report_reason, text) to authenticated;
grant execute on function public.submit_rating(uuid, integer, text) to authenticated;
grant execute on function public.mark_order_read(uuid) to authenticated;
grant execute on function public.delete_account_blocker() to authenticated;
grant execute on function public.runner_save_pair(uuid, jsonb) to authenticated;
grant execute on function public.runner_pair_not_collected(uuid, public.not_collected_reason) to authenticated;
grant execute on function public.runner_finish_pickup(uuid) to authenticated;
grant execute on function public.runner_customer_not_available(uuid) to authenticated;
grant execute on function public.runner_start_delivery(uuid) to authenticated;
grant execute on function public.runner_confirm_delivery(uuid, public.payment_method) to authenticated;
grant execute on function public.login_locked_until(text) to anon, authenticated;
grant execute on function public.record_login_result(text, boolean) to anon, authenticated;
-- anonymise_customer, photos_due_for_deletion, mark_late_orders, purge_old_records: service role / cron only
grant execute on function public.anonymise_customer(uuid) to service_role;
grant execute on function public.photos_due_for_deletion() to service_role;

-- Helpers used inside RLS policies and triggers, and harmless pure helpers
grant execute on function public.current_role_is(public.user_role) to authenticated;
grant execute on function public.sast_today(), public.is_working_day(date), public.add_working_days(date, integer),
  public.slot_start(date, public.pickup_slot), public.late_deadline(timestamptz),
  public.tier_price(public.tier), public.delivery_fee_for(numeric) to anon, authenticated;
