begin;
alter table public.teams add column if not exists event_rosters jsonb not null default '{}'::jsonb;

create or replace function public.team_event_limits()
returns table(slug text, minimum int, maximum int)
language sql immutable as $$
  values
    ('group-singing', 2, 8),
    ('dynamix', 7, 15),
    ('instrumentals', 1, 8),
    ('unvoiced', 5, 10),
    ('taletrix', 2, 15),
    ('face-painting', 2, 2),
    ('movie-verse', 3, 3),
    ('wall-painting', 4, 4),
    ('frame-by-frame', 1, 6),
    ('paper-dressing', 4, 4),
    ('the-literary-escape-room', 3, 3),
    ('கவிப்போமா', 1, 3),
    ('the-word-rush', 3, 3),
    ('சொற்போர்', 1, 3),
    ('தமிழோடு விளையாடு', 3, 3),
    ('think-like-eleven', 3, 3),
    ('connect-x', 2, 3)
$$;

-- Move lineups saved by clients using the original selected_events array.
update public.teams t set
  event_rosters = t.selected_events -> -1 -> 'event_rosters',
  selected_events = t.selected_events - (-1)
where t.event_rosters = '{}' and jsonb_typeof(t.selected_events -> -1 -> 'event_rosters') = 'object';

-- Preserve existing confirmations only when the whole team fits every event.
-- Never silently choose which people to drop from an oversized entry.
with legacy as (
  select t.id, jsonb_agg(m.participant_id order by m.added_at) ids, count(*) n
  from public.teams t join public.team_members m on m.team_id = t.id
  where t.is_locked and t.event_rosters = '{}'
  group by t.id
)
update public.teams t set event_rosters = (
  select jsonb_object_agg(e.slug, l.ids) from jsonb_array_elements_text(t.selected_events) e(slug)
)
from legacy l where t.id = l.id and jsonb_array_length(t.selected_events) > 0
and not exists (
  select 1 from jsonb_array_elements_text(t.selected_events) e(slug)
  left join public.team_event_limits() r using (slug)
  where r.minimum is null or l.n not between r.minimum and r.maximum
);

update public.teams set is_locked = false, locked_at = null
where is_locked and event_rosters = '{}' and selected_events <> '[]';

create or replace function public.check_event_rosters() returns trigger
language plpgsql set search_path = public as $$
declare
  event_slug text;
  ids jsonb;
  lo int;
  hi int;
begin
  if jsonb_typeof(new.event_rosters) <> 'object' or (new.is_locked and new.selected_events = '[]') then
    raise exception 'Select team events and participants before locking';
  end if;
  -- Discard removed events on admin edits. New events need a fresh lineup.
  new.event_rosters := coalesce((select jsonb_object_agg(key, value)
    from jsonb_each(new.event_rosters) where new.selected_events ? key), '{}');
  for event_slug in select jsonb_array_elements_text(new.selected_events) loop
    select minimum, maximum into lo, hi from public.team_event_limits() where slug = event_slug;
    ids := new.event_rosters -> event_slug;
    -- Existing drafts may need repair after migration or a member removal.
    if not new.is_locked and ids is null and tg_op = 'UPDATE'
       and old.selected_events ? event_slug then
      continue;
    end if;
    if lo is null or ids is null or jsonb_typeof(ids) <> 'array'
       or jsonb_array_length(ids) not between lo and hi then
      raise exception 'Invalid participant count for %', event_slug;
    end if;
    if new.is_locked and not (ids ? new.leader_id) then
      raise exception 'The team leader is required for %', event_slug;
    end if;
    if (select count(distinct participant_id) from public.team_members
        where team_id = new.id and ids ? participant_id) <> jsonb_array_length(ids) then
      raise exception 'Choose distinct current team members for %', event_slug;
    end if;
  end loop;
  return new;
end $$;

drop trigger if exists validate_event_rosters on public.teams;
create trigger validate_event_rosters before insert or update on public.teams
for each row execute function public.check_event_rosters();

-- Serialize removals against confirmation, including administrative removals.
create or replace function public.invalidate_removed_member() returns trigger
language plpgsql set search_path = public as $$
begin
  perform 1 from public.teams where id = old.team_id for update;
  update public.teams set is_locked = false, locked_at = null,
    event_rosters = coalesce((select jsonb_object_agg(key, value)
      from jsonb_each(event_rosters) where not (value ? old.participant_id)), '{}')
    where id = old.team_id and exists (
      select 1 from jsonb_each(event_rosters) where value ? old.participant_id
    );
  return old;
end $$;

drop trigger if exists reopen_removed_member on public.team_members;
create trigger reopen_removed_member before delete on public.team_members
for each row execute function public.invalidate_removed_member();
commit;
