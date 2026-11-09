-- Scheduled jobs (PRD 11.1). Needs the pg_cron and pg_net extensions (Dashboard → Database → Extensions).
-- Before the photo-cleanup job can run, store two secrets once in the SQL editor (never commit them):
--   select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
--   select vault.create_secret('<service role key>', 'service_role_key');

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- BR9: hourly
select cron.schedule('mark-late-orders', '0 * * * *', $$ select public.mark_late_orders(); $$);

-- Notifications older than 30 days, anonymised Orders older than 5 years (BR17): daily 02:00 SAST = 00:00 UTC
select cron.schedule('purge-old-records', '0 0 * * *', $$ select public.purge_old_records(); $$);

-- BR15: daily 02:05 SAST, calls the cleanup-photos Edge Function (it deletes files from Storage, then rows)
select cron.schedule('cleanup-photos', '5 0 * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/cleanup-photos',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key')
    ),
    body := '{}'::jsonb
  );
$$);
