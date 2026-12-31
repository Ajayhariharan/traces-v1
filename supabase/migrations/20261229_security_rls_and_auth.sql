-- TRACES'27 Backend Security Migration: Server-Side Sessions & Strict RLS
-- Safe to run on existing database: preserves all participants, teams, team_members, event_results, and audit_logs.
-- Prerequisite: Deploy the `traces-api` Edge Function with SUPABASE_SERVICE_ROLE_KEY,
-- MASTER_ADMIN_PASSCODE, ADMIN_FACULTY_PASSCODE, and ADMIN_COORD_PASSCODE secrets.

-- 1. Server-side opaque session table (service_role only)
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

-- 2. event_results: Public/anon may ONLY read published = true rows. All writes via service_role Edge Function.
drop policy if exists "Allow public read event_results" on public.event_results;
drop policy if exists "Allow public insert event_results" on public.event_results;
drop policy if exists "Allow public update event_results" on public.event_results;
drop policy if exists "Allow public delete event_results" on public.event_results;
drop policy if exists "Public can read published event_results" on public.event_results;

create policy "Public can read published event_results"
  on public.event_results for select
  to anon, authenticated
  using (published = true or auth.role() = 'service_role');

revoke insert, update, delete on table public.event_results from anon, authenticated;

-- 3. participants: Block direct anon/public reads & writes (prevent reading other participants or tampering locks).
drop policy if exists "Allow public read participants" on public.participants;
drop policy if exists "Allow public insert participants" on public.participants;
drop policy if exists "Allow public update participants" on public.participants;
drop policy if exists "Allow public delete participants" on public.participants;

drop policy if exists "Service role only participants" on public.participants;
create policy "Service role only participants"
  on public.participants for all
  to service_role
  using (true)
  with check (true);

revoke select, insert, update, delete on table public.participants from anon, authenticated;

-- 4. teams & team_members: Block direct anon/public reads & writes (all team mutations enforced by traces-api).
drop policy if exists "Allow public read teams" on public.teams;
drop policy if exists "Allow public insert teams" on public.teams;
drop policy if exists "Allow public update teams" on public.teams;
drop policy if exists "Allow public delete teams" on public.teams;

drop policy if exists "Service role only teams" on public.teams;
create policy "Service role only teams"
  on public.teams for all
  to service_role
  using (true)
  with check (true);

revoke select, insert, update, delete on table public.teams from anon, authenticated;

drop policy if exists "Allow public read team_members" on public.team_members;
drop policy if exists "Allow public insert team_members" on public.team_members;
drop policy if exists "Allow public update team_members" on public.team_members;
drop policy if exists "Allow public delete team_members" on public.team_members;

drop policy if exists "Service role only team_members" on public.team_members;
create policy "Service role only team_members"
  on public.team_members for all
  to service_role
  using (true)
  with check (true);

revoke select, insert, update, delete on table public.team_members from anon, authenticated;

-- Do not rely on project-specific default grants for the server importer and Edge Function.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.participants, public.teams,
  public.team_members, public.event_results to service_role;
grant select, insert, delete on public.app_sessions to service_role;

-- 5. audit_logs (if present): Service role only.
do $$
begin
  if to_regclass('public.audit_logs') is not null then
    execute 'alter table public.audit_logs enable row level security';
    execute 'grant select, insert, delete on public.audit_logs to service_role';
    execute 'revoke select, insert, update, delete on table public.audit_logs from anon, authenticated';
    execute 'drop policy if exists "Allow public read audit_logs" on public.audit_logs';
    execute 'drop policy if exists "Allow public insert audit_logs" on public.audit_logs';
    execute 'drop policy if exists "Service role only audit_logs" on public.audit_logs';
    execute 'create policy "Service role only audit_logs" on public.audit_logs for all to service_role using (true) with check (true)';
  end if;
end $$;

-- 6. Scaling indexes for 1,000–3,000 participants on Supabase Free Plan
create index if not exists idx_participants_updated_at on public.participants (updated_at desc);
create index if not exists idx_teams_leader_id on public.teams (leader_id);
create index if not exists idx_teams_created_at on public.teams (created_at desc);
create index if not exists idx_team_members_team_id on public.team_members (team_id);
create index if not exists idx_team_members_participant_id on public.team_members (participant_id);
