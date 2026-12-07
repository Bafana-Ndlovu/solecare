-- Give the service_role (admin key) access to the public schema.
-- Newer Supabase projects no longer grant this automatically to tables created in SQL,
-- so the seed script and both Edge Functions (delete-account, cleanup-photos) got
-- "permission denied". service_role is only used on the server: seed script, Edge Functions, cron.
-- The app itself still uses the anon key, limited by the grants and RLS in 0004.

grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Tables, sequences and functions added by later migrations get the same access
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
