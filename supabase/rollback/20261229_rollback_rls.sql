-- TRACES'27 Emergency Rollback Script (restores pre-migration permissive RLS if needed)
-- Only use if you need to revert 20261229_security_rls_and_auth.sql while keeping all data intact.

grant select, insert, update, delete on table public.participants to anon, authenticated;
grant select, insert, update, delete on table public.teams to anon, authenticated;
grant select, insert, update, delete on table public.team_members to anon, authenticated;
grant select, insert, update, delete on table public.event_results to anon, authenticated;

drop policy if exists "Public can read published event_results" on public.event_results;
create policy "Allow public read event_results" on public.event_results for select to anon, authenticated using (true);
create policy "Allow public insert event_results" on public.event_results for insert to anon, authenticated with check (true);
create policy "Allow public update event_results" on public.event_results for update to anon, authenticated using (true) with check (true);

drop policy if exists "Service role only participants" on public.participants;
create policy "Allow public read participants" on public.participants for select to anon, authenticated using (true);
create policy "Allow public insert participants" on public.participants for insert to anon, authenticated with check (true);
create policy "Allow public update participants" on public.participants for update to anon, authenticated using (true) with check (true);

drop policy if exists "Service role only teams" on public.teams;
create policy "Allow public read teams" on public.teams for select to anon, authenticated using (true);
create policy "Allow public insert teams" on public.teams for insert to anon, authenticated with check (true);
create policy "Allow public update teams" on public.teams for update to anon, authenticated using (true) with check (true);

drop policy if exists "Service role only team_members" on public.team_members;
create policy "Allow public read team_members" on public.team_members for select to anon, authenticated using (true);
create policy "Allow public insert team_members" on public.team_members for insert to anon, authenticated with check (true);
create policy "Allow public update team_members" on public.team_members for update to anon, authenticated using (true) with check (true);
