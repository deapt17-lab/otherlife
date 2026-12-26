-- The Anime Realm. (The app also registers a missing universe on first use.)
insert into public.universes (id, name) values
  ('anime-realm', 'The Anime Realm')
on conflict (id) do nothing;
