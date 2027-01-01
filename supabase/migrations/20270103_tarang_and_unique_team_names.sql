create or replace function public.team_event_limits()
returns table(slug text, minimum int, maximum int)
language sql immutable as $$
  values
    ('group-singing', 2, 8),
    ('dynamix', 7, 15),
    ('tarang', 7, 15),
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

create unique index teams_unique_name on public.teams
  (lower(btrim(regexp_replace(team_name, '[[:space:]]+', ' ', 'g'))));
