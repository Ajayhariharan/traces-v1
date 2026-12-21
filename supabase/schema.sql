-- TRACES'27 — Supabase Postgres Schema
-- Run this in your Supabase Dashboard -> SQL Editor to initialize the database.

create table if not exists public.participants (
  participant_id text primary key,
  full_name text not null,
  dob text,
  mobile text,
  gender text,
  college_name text not null,
  department text,
  year_of_study text,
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

create index if not exists idx_participants_college on public.participants (college_name);
create index if not exists idx_participants_team on public.participants (team_name);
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

-- Enable Row Level Security
alter table public.participants enable row level security;
alter table public.event_results enable row level security;

-- Policies for participants table (used by client portal, mission cart & admin console)
drop policy if exists "Allow public read participants" on public.participants;
create policy "Allow public read participants"
  on public.participants for select
  using (true);

drop policy if exists "Allow public insert participants" on public.participants;
create policy "Allow public insert participants"
  on public.participants for insert
  with check (true);

drop policy if exists "Allow public update participants" on public.participants;
create policy "Allow public update participants"
  on public.participants for update
  using (true)
  with check (true);

drop policy if exists "Allow public delete participants" on public.participants;
create policy "Allow public delete participants"
  on public.participants for delete
  using (true);

-- Policies for event_results table (used by admin/coordinator scoring & live leaderboard)
drop policy if exists "Allow public read event_results" on public.event_results;
create policy "Allow public read event_results"
  on public.event_results for select
  using (true);

drop policy if exists "Allow public insert event_results" on public.event_results;
create policy "Allow public insert event_results"
  on public.event_results for insert
  with check (true);

drop policy if exists "Allow public update event_results" on public.event_results;
create policy "Allow public update event_results"
  on public.event_results for update
  using (true)
  with check (true);
