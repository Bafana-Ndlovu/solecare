-- Private bucket for Photo records (PRD 11.1, 11.4, 12.3).
-- Path format: <order_id>/<pair_id>/<photo_type>[-n].jpg

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pair-photos', 'pair-photos', false, 307200, array['image/jpeg'])
on conflict (id) do update
  set public = false, file_size_limit = 307200, allowed_mime_types = array['image/jpeg'];

create or replace function public.storage_order_id(p_name text) returns uuid
language plpgsql immutable as $$
begin
  return split_part(p_name, '/', 1)::uuid;
exception when others then
  return null;
end $$;

create or replace function public.can_upload_pair_photo(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from orders o
      join pairs p on p.order_id = o.id and p.id::text = split_part(p_name, '/', 2)
     where o.id = storage_order_id(p_name) and o.runner_id = auth.uid() and o.status = 'booked')
$$;

create or replace function public.can_read_pair_photo(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from orders o
     where o.id = storage_order_id(p_name)
       and (o.customer_id = auth.uid() or o.runner_id = auth.uid()))
$$;

grant execute on function public.can_upload_pair_photo(text) to authenticated;
grant execute on function public.can_read_pair_photo(text) to authenticated;
grant execute on function public.storage_order_id(text) to authenticated;

create policy "runner uploads pair photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'pair-photos' and public.can_upload_pair_photo(name));

-- needed for retrying an upload to the same path (upsert)
create policy "runner replaces pair photos" on storage.objects for update to authenticated
  using (bucket_id = 'pair-photos' and public.can_upload_pair_photo(name))
  with check (bucket_id = 'pair-photos' and public.can_upload_pair_photo(name));

create policy "owner and runner read pair photos" on storage.objects for select to authenticated
  using (bucket_id = 'pair-photos' and public.can_read_pair_photo(name));

-- No delete policy: only the Edge Functions (service role) delete photos (BR15, BR17).
