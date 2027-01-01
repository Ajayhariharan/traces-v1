alter table public.participants add column if not exists email text;

-- The registration importer may refresh only email on existing matching rows.
create or replace function public.sync_registration_emails(batch jsonb)
returns void language sql security invoker set search_path = '' as $$
  with source as (
    select participant_id, full_name, dob, lower(trim(email)) as email,
           count(*) over (partition by participant_id) as occurrences
    from jsonb_to_recordset(batch) as r(participant_id text, full_name text, dob text, email text)
  )
  update public.participants p set email = s.email
  from source s
  where p.participant_id = s.participant_id and s.occurrences = 1
    and p.dob = s.dob and p.full_name = s.full_name
    and s.email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
    and length(s.email) <= 254 and p.email is distinct from s.email;
$$;
revoke all on function public.sync_registration_emails(jsonb) from public, anon, authenticated;
grant execute on function public.sync_registration_emails(jsonb) to service_role;
