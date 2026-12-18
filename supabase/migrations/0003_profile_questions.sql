-- Otherlife: answers to the personal questions added to the questionnaire.
alter table public.user_profiles
  add column if not exists core_drive text not null default ''
    check (core_drive in ('', 'Power', 'Freedom', 'Knowledge', 'Love')),
  add column if not exists road_not_taken text not null default '';
