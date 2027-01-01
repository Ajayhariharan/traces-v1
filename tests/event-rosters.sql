-- Run after the roster migration in a test database.
begin;
do $$
declare
  tid uuid;
  lineup jsonb;
  bad jsonb;
begin
  insert into public.teams(team_name, college_name, leader_id)
  values ('Test', 'Test', 'TEST1') returning id into tid;
  insert into public.team_members(team_id, participant_id)
  select tid, 'TEST' || i from generate_series(1,8) i;

  lineup := '{"wall-painting":["TEST1","TEST2","TEST3","TEST4"],
              "paper-dressing":["TEST1","TEST6","TEST7","TEST8"]}';
  update public.teams set selected_events = '["wall-painting"]',
    event_rosters = '{"wall-painting":["TEST1","TEST2","TEST3"]}' where id = tid;
  for bad in select value from jsonb_array_elements('[
    [], ["TEST1","TEST2"],
    ["TEST1","TEST2","TEST3","TEST4","TEST5"],
    ["TEST1","TEST2","TEST3","TEST3"],
    ["TEST1","TEST2","TEST3","OUTSIDER"]
  ]') loop
    begin
      update public.teams set selected_events = '["wall-painting","paper-dressing"]',
        event_rosters = jsonb_set(lineup, '{wall-painting}', bad) where id = tid;
      raise exception 'Accepted invalid roster %', bad;
    exception when raise_exception then
      if sqlerrm not like 'Invalid participant count%' and sqlerrm not like 'Choose distinct%' then
        raise;
      end if;
    end;
  end loop;
  update public.teams set selected_events = '["wall-painting","paper-dressing"]',
    event_rosters = lineup where id = tid;
  assert (select not is_locked and event_rosters = lineup from public.teams where id = tid);
  begin
    update public.teams set is_locked = true,
      event_rosters = jsonb_set(lineup, '{paper-dressing}', '["TEST5","TEST6","TEST7","TEST8"]') where id = tid;
    raise exception 'Accepted lineup without team leader';
  exception when raise_exception then
    if sqlerrm not like 'The team leader is required%' then raise; end if;
  end;
  update public.teams set is_locked = true where id = tid;
  assert (select is_locked and event_rosters = lineup from public.teams where id = tid);
  assert (select count(*) = 8 from public.team_members where team_id = tid);
  delete from public.team_members where team_id = tid and participant_id = 'TEST6';
  assert (select not is_locked and event_rosters = lineup - 'paper-dressing' from public.teams where id = tid);
  begin
    update public.teams set is_locked = true where id = tid;
    raise exception 'Locked a missing lineup';
  exception when raise_exception then
    if sqlerrm not like 'Invalid participant count%' then raise; end if;
  end;
  update public.teams set selected_events = '["wall-painting"]' where id = tid;
  assert (select event_rosters = lineup - 'paper-dressing' from public.teams where id = tid);
  update public.teams set selected_events = '[]' where id = tid;
  assert (select event_rosters = '{}' from public.teams where id = tid);
end $$;
rollback;
