-- SoleCare schema (PRD v0.5, Section 10)
-- Enums, tables, sequences and constraints. Business-rule triggers are in 0002, RPCs in 0003, RLS in 0004.

create extension if not exists pgcrypto;

-- ---------- Enums ----------
create type public.user_role as enum ('customer', 'runner');
create type public.pickup_slot as enum ('08:00-11:00', '11:00-14:00', '14:00-17:00');
create type public.order_status as enum (
  'booked', 'collected', 'cleaning', 'ready_for_delivery', 'out_for_delivery', 'delivered', 'cancelled'
);
create type public.cancel_reason as enum ('customer_cancelled', 'nothing_collected', 'missed_pickups');
create type public.tier as enum ('basic', 'deep', 'premium');
create type public.pair_status as enum ('waiting', 'photographed', 'not_collected');
create type public.not_collected_reason as enum ('customer_kept_it', 'not_handed_over', 'other');
create type public.photo_type as enum ('top', 'outer_side', 'sole', 'inside', 'damage');
create type public.report_reason as enum ('still_dirty', 'damaged', 'wrong_pair', 'missing_item', 'other');
create type public.report_status as enum ('open', 'resolved', 'dismissed');
create type public.payment_status as enum ('unpaid', 'paid');
create type public.payment_method as enum ('cash', 'eft');

-- ---------- Reference data ----------
create table public.suburbs (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 60),
  is_active boolean not null default true
);

create table public.closed_dates (
  id uuid primary key default gen_random_uuid(),
  closed_on date not null unique,
  reason text check (reason is null or char_length(reason) <= 60)
);

-- BR18: exactly one record
create table public.payment_settings (
  id smallint primary key default 1 check (id = 1),
  account_name text not null check (char_length(account_name) <= 60),
  bank_name text not null check (char_length(bank_name) <= 60),
  account_number text not null check (char_length(account_number) <= 20),
  branch_code text not null check (char_length(branch_code) <= 10),
  updated_at timestamptz not null default now()
);

-- ---------- Profiles ----------
-- Email is not copied here: it stays in auth.users so no other user can ever read it (PRD 11.4).
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 60),
  phone text not null check (phone ~ '^\+27[0-9]{9}$'),
  street text check (street is null or char_length(street) between 3 and 80),
  suburb_id uuid references public.suburbs (id) on delete restrict,
  delivery_notes text check (delivery_notes is null or char_length(delivery_notes) <= 150),
  role public.user_role not null default 'customer',
  is_18_or_older boolean not null check (is_18_or_older),
  created_at timestamptz not null default now(),
  -- BR13: customers need an address; runners have none
  constraint profiles_address_by_role check (
    (role = 'customer' and street is not null and suburb_id is not null)
    or (role = 'runner' and street is null and suburb_id is null and delivery_notes is null)
  )
);

-- ---------- Orders ----------
create sequence public.order_number_seq start 1001;
create sequence public.tag_seq start 1;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number integer not null unique default nextval('public.order_number_seq'),
  customer_id uuid references public.profiles (id) on delete set null,
  runner_id uuid references public.profiles (id) on delete set null,
  pickup_date date not null,
  pickup_slot public.pickup_slot not null,
  street text check (street is null or char_length(street) <= 80),
  suburb_id uuid references public.suburbs (id) on delete restrict,
  delivery_notes text check (delivery_notes is null or char_length(delivery_notes) <= 150),
  status public.order_status not null default 'booked',
  cancel_reason public.cancel_reason,
  subtotal numeric(10, 2) not null default 0,
  delivery_fee numeric(10, 2) not null default 0,
  total numeric(10, 2) not null default 0,
  payment_status public.payment_status not null default 'unpaid',
  payment_method public.payment_method,
  is_late boolean not null default false,
  missed_pickups integer not null default 0 check (missed_pickups between 0 and 2),
  collected_at timestamptz,
  cleaning_at timestamptz,
  ready_at timestamptz,
  out_for_delivery_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  photos_deleted_at timestamptz,      -- set when BR15 removes the Photo record
  anonymised_at timestamptz,          -- set by BR17 when the customer deletes their account
  created_at timestamptz not null default now(),
  constraint orders_cancel_reason check ((status = 'cancelled') = (cancel_reason is not null)),
  constraint orders_payment_method check ((payment_status = 'paid') = (payment_method is not null)),
  constraint orders_delivered_paid check (status <> 'delivered' or payment_status = 'paid')
);
create index orders_customer_idx on public.orders (customer_id);
create index orders_runner_idx on public.orders (runner_id);
create index orders_slot_idx on public.orders (pickup_date, pickup_slot) where status <> 'cancelled';

create table public.pairs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  position smallint not null check (position between 1 and 6),
  name text not null check (char_length(btrim(name)) between 1 and 40),
  tier public.tier not null default 'basic',
  price numeric(10, 2) not null default 0,
  tag text not null unique default ('SC-' || lpad(nextval('public.tag_seq')::text, 5, '0')),
  pair_status public.pair_status not null default 'waiting',
  not_collected_reason public.not_collected_reason,
  constraint pairs_reason check ((pair_status = 'not_collected') = (not_collected_reason is not null)),
  unique (order_id, position)
);
create index pairs_order_idx on public.pairs (order_id);

create table public.pair_photos (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid not null references public.pairs (id) on delete cascade,
  photo_type public.photo_type not null,
  storage_path text not null unique,
  damage_note text check (damage_note is null or char_length(damage_note) <= 60),
  created_at timestamptz not null default now(),
  constraint pair_photos_note_only_damage check (photo_type = 'damage' or damage_note is null)
);
-- BR6: each required type once per Pair
create unique index pair_photos_required_once on public.pair_photos (pair_id, photo_type)
  where photo_type <> 'damage';

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  customer_id uuid not null references public.profiles (id) on delete cascade,
  reason public.report_reason not null,
  details text check (details is null or char_length(details) <= 300),
  status public.report_status not null default 'open',
  resolution_note text check (resolution_note is null or char_length(resolution_note) <= 300),
  compensation_amount numeric(10, 2) check (compensation_amount is null or compensation_amount >= 0),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  customer_id uuid not null references public.profiles (id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 200),
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  order_id uuid not null references public.orders (id) on delete cascade,
  text text not null check (char_length(text) <= 120),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_recipient_idx on public.notifications (recipient_id, is_read);

-- Section 5: 5 wrong passwords -> 15-minute lock
create table public.login_attempts (
  email text primary key,
  failed_count integer not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
