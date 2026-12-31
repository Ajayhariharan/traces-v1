-- The directory uses traces-api sessions even on installations still using
-- direct score reads. Leave all existing participant and score policies intact.
create table if not exists public.app_sessions (
  token text primary key,
  role text not null check (role in ('Admin', 'Faculty', 'Coordinator', 'Participant')),
  actor_id text not null,
  actor_name text not null,
  assigned_events text[] not null default '{}'::text[],
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '12 hours')
);

create index if not exists idx_app_sessions_expires on public.app_sessions (expires_at);

alter table public.app_sessions enable row level security;
revoke all on table public.app_sessions from anon, authenticated;
revoke all on table public.app_sessions from public;
grant select, insert, delete on public.app_sessions to service_role;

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

notify pgrst, 'reload schema';
