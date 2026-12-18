-- Newer Supabase projects do not automatically grant table privileges to the
-- service_role. The server uses that role for every query, so grant it
-- explicitly. RLS stays enabled with no anon/authenticated policies, so the
-- public keys still cannot read or write anything.

grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

-- 0001 revoked these functions from PUBLIC, which also removed service_role's
-- implicit access; grant it back explicitly.
grant execute on function public.consume_credit(uuid) to service_role;
grant execute on function public.add_credits(uuid, integer) to service_role;
grant execute on function public.merge_users(uuid, uuid) to service_role;
grant execute on function public.sum_generation_cost(timestamptz, text[]) to service_role;

-- Future tables and functions created by migrations.
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
