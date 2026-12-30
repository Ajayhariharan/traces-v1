-- TRACES'27 — Atomic Visitor Counter (Supabase Postgres)
-- Run this in Supabase Dashboard -> SQL Editor to enable the live visitor counter.
-- Safe and idempotent: safe to re-run without resetting the count.

create table if not exists public.site_stats (
  key text primary key,
  value bigint not null default 0,
  updated_at timestamptz not null default now()
);

insert into public.site_stats (key, value)
values ('visitors', 0)
on conflict (key) do nothing;

alter table public.site_stats enable row level security;

-- Lock down direct table writes; public access goes through the RPC functions below.
revoke insert, update, delete on table public.site_stats from anon, authenticated;
grant select on table public.site_stats to anon, authenticated;

drop policy if exists "Public can read site_stats" on public.site_stats;
create policy "Public can read site_stats"
  on public.site_stats for select
  to anon, authenticated
  using (true);

drop policy if exists "Service role full access site_stats" on public.site_stats;
create policy "Service role full access site_stats"
  on public.site_stats for all
  to service_role
  using (true)
  with check (true);

create or replace function public.increment_visitor_count()
returns bigint
language sql
security definer
set search_path = ''
as $$
  insert into public.site_stats (key, value, updated_at)
  values ('visitors', 1, now())
  on conflict (key) do update
    set value = public.site_stats.value + 1,
        updated_at = now()
  returning value;
$$;

create or replace function public.get_visitor_count()
returns bigint
language sql
security definer
set search_path = ''
as $$
  select coalesce(
    (select value from public.site_stats where key = 'visitors'),
    0
  );
$$;

revoke all on function public.increment_visitor_count() from public;
revoke all on function public.get_visitor_count() from public;
grant execute on function public.increment_visitor_count() to anon, authenticated, service_role;
grant execute on function public.get_visitor_count() to anon, authenticated, service_role;

notify pgrst, 'reload schema';
