-- Server-only staff and import credentials. Provision bcrypt hashes separately.
create schema if not exists private;
create extension if not exists pgcrypto with schema extensions;
create table if not exists private.traces_credentials (
  purpose text primary key check (purpose in ('Admin','Coordinator','Faculty','Importer')),
  password_hash text not null
);
revoke all on private.traces_credentials from public, anon, authenticated;
alter table private.traces_credentials enable row level security;
create or replace function public.traces_check_credential(purpose_name text, supplied text)
returns boolean language sql security definer set search_path = '' as $$
 select exists (
   select 1 from private.traces_credentials
   where purpose = purpose_name
     and octet_length(supplied) between 1 and 72
     and extensions.crypt(supplied, password_hash) = password_hash
 )
$$;
revoke all on function public.traces_check_credential(text,text) from public, anon, authenticated;
grant execute on function public.traces_check_credential(text,text) to service_role;
notify pgrst, 'reload schema';
