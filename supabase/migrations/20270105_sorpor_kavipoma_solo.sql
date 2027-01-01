-- Convert கவிப்போமா (Kavipoma) and சொற்போர் (Sorpor) from team events to solo events.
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
    ('wall-painting', 3, 4),
    ('frame-by-frame', 1, 6),
    ('paper-dressing', 4, 4),
    ('the-literary-escape-room', 3, 3),
    ('the-word-rush', 3, 3),
    ('தமிழோடு விளையாடு', 3, 3),
    ('think-like-eleven', 3, 3),
    ('connect-x', 2, 3)
$$;
