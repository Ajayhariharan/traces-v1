-- Run against the test database after the team-name and TARANG migration.
begin;
do $$
declare
  first_id uuid;
  second_id uuid;
  n int;
begin
  insert into public.teams(team_name,college_name,leader_id)
    values ('QA Tarang A','QA','QATAR1') returning id into first_id;
  insert into public.teams(team_name,college_name,leader_id)
    values ('QA Tarang B','QA','QATAR17') returning id into second_id;
  begin
    insert into public.teams(team_name,college_name,leader_id)
      values ('  qa    TARANG A  ','QA','QATAR18');
    raise exception 'Duplicate creation accepted';
  exception when unique_violation then null;
  end;
  begin
    update public.teams set team_name='qa TARANG  a' where id=second_id;
    raise exception 'Duplicate rename accepted';
  exception when unique_violation then null;
  end;
  insert into public.team_members(team_id,participant_id)
    select first_id,'QATAR'||i from generate_series(1,16) i;
  foreach n in array array[6,7,15,16] loop
    begin
      update public.teams set selected_events='["tarang"]',is_locked=true,
        event_rosters=jsonb_build_object('tarang',(select jsonb_agg('QATAR'||i) from generate_series(1,n) i))
        where id=first_id;
      if n in (6,16) then raise exception 'Invalid lineup accepted'; end if;
    exception when raise_exception then
      if n in (7,15) or sqlerrm not like 'Invalid participant count%' then raise; end if;
    end;
  end loop;
end $$;
rollback;
