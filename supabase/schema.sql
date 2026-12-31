-- TRACES'27 — Supabase Postgres Schema
-- For new installations, apply the migrations in order after this base schema.
-- Existing installations should apply only outstanding migrations.

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  team_name text not null,
  leader_id text not null,
  college_name text not null,
  event_rosters jsonb not null default '{}'::jsonb,
  selected_events jsonb not null default '[]'::jsonb,
  is_locked boolean not null default false,
  locked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_teams_leader on public.teams (leader_id);
create index if not exists idx_teams_college on public.teams (college_name);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  participant_id text not null unique,
  full_name text,
  department text,
  year_of_study text,
  role text not null default 'member' check (role in ('leader', 'member')),
  added_at timestamptz not null default now()
);

create index if not exists idx_team_members_team on public.team_members (team_id);
create index if not exists idx_team_members_pid on public.team_members (participant_id);

create table if not exists public.participants (
  participant_id text primary key,
  full_name text not null,
  dob text,
  mobile text,
  gender text,
  college_name text not null,
  department text,
  year_of_study text,
  team_id uuid references public.teams(id) on delete set null,
  team_role text,
  team_name text,
  team_members jsonb not null default '[]'::jsonb,
  sheet_event_titles jsonb not null default '[]'::jsonb,
  selected_events jsonb not null default '[]'::jsonb,
  is_locked boolean not null default false,
  locked_at timestamptz,
  accommodation_required text,
  payment_status text,
  updated_at timestamptz not null default now()
);

alter table public.participants
  add column if not exists team_id uuid references public.teams(id) on delete set null,
  add column if not exists team_role text;

create index if not exists idx_participants_college on public.participants (college_name);
create index if not exists idx_participants_team on public.participants (team_name);
create index if not exists idx_participants_team_id on public.participants (team_id);
create index if not exists idx_participants_locked on public.participants (is_locked);

create table if not exists public.event_results (
  event_slug text primary key,
  published boolean not null default false,
  entries jsonb not null default '[]'::jsonb,
  updated_by text,
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create index if not exists idx_event_results_published on public.event_results (published);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.teams to anon, authenticated;
grant select, insert, update, delete on table public.team_members to anon, authenticated;
grant select, insert, update, delete on table public.participants to anon, authenticated;
grant select, insert, update, delete on table public.event_results to anon, authenticated;

-- Enable Row Level Security
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.participants enable row level security;
alter table public.event_results enable row level security;

-- Policies for teams table
drop policy if exists "Allow public read teams" on public.teams;
create policy "Allow public read teams"
  on public.teams for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow public insert teams" on public.teams;
create policy "Allow public insert teams"
  on public.teams for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Allow public update teams" on public.teams;
create policy "Allow public update teams"
  on public.teams for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Allow public delete teams" on public.teams;
create policy "Allow public delete teams"
  on public.teams for delete
  to anon, authenticated
  using (true);

-- Policies for team_members table
drop policy if exists "Allow public read team_members" on public.team_members;
create policy "Allow public read team_members"
  on public.team_members for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow public insert team_members" on public.team_members;
create policy "Allow public insert team_members"
  on public.team_members for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Allow public update team_members" on public.team_members;
create policy "Allow public update team_members"
  on public.team_members for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Allow public delete team_members" on public.team_members;
create policy "Allow public delete team_members"
  on public.team_members for delete
  to anon, authenticated
  using (true);

-- Policies for participants table
drop policy if exists "Allow public read participants" on public.participants;
create policy "Allow public read participants"
  on public.participants for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow public insert participants" on public.participants;
create policy "Allow public insert participants"
  on public.participants for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Allow public update participants" on public.participants;
create policy "Allow public update participants"
  on public.participants for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Allow public delete participants" on public.participants;
create policy "Allow public delete participants"
  on public.participants for delete
  to anon, authenticated
  using (true);

-- Policies for event_results table
drop policy if exists "Allow public read event_results" on public.event_results;
create policy "Allow public read event_results"
  on public.event_results for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow public insert event_results" on public.event_results;
create policy "Allow public insert event_results"
  on public.event_results for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Allow public update event_results" on public.event_results;
create policy "Allow public update event_results"
  on public.event_results for update
  to anon, authenticated
  using (true)
  with check (true);

notify pgrst, 'reload schema';

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_name text not null,
  actor_role text not null,
  action text not null,
  category text not null,
  target_label text not null,
  details text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at on public.audit_logs (created_at desc);
create index if not exists idx_audit_logs_category on public.audit_logs (category);

grant select, insert, delete on table public.audit_logs to anon, authenticated;

alter table public.audit_logs enable row level security;

drop policy if exists "Allow public read audit_logs" on public.audit_logs;
create policy "Allow public read audit_logs"
  on public.audit_logs for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow public insert audit_logs" on public.audit_logs;
create policy "Allow public insert audit_logs"
  on public.audit_logs for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Allow public delete audit_logs" on public.audit_logs;
create policy "Allow public delete audit_logs"
  on public.audit_logs for delete
  to anon, authenticated
  using (true);

notify pgrst, 'reload schema';
