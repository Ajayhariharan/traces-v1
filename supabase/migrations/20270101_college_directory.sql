-- Only the service role can access the directory. Original registrations and scores stay untouched.
create table if not exists public.college_directory (
  id integer primary key check (id = 1),
  version integer not null default 0,
  groups_json jsonb not null default '[]'::jsonb,
  previous_groups jsonb,
  updated_at timestamptz not null default now(),
  updated_by text
);
alter table public.college_directory enable row level security;
revoke all on public.college_directory from anon, authenticated, public;
grant select, update on public.college_directory to service_role;
insert into public.college_directory(id) values (1) on conflict do nothing;
