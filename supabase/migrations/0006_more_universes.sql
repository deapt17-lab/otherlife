-- Four new universes. (The app also registers a missing universe on first use.)
insert into public.universes (id, name) values
  ('elder-realm', 'The Elder Realm'),
  ('victorian-london', 'Victorian London'),
  ('age-of-pirates', 'The Age of Pirates'),
  ('feudal-japan', 'Feudal Japan')
on conflict (id) do nothing;
