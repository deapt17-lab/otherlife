-- Interactive chapters (Otherlife+).
-- Run in the Supabase SQL editor (safe to run more than once).

-- Chapter generations are logged and costed like the other generations.
alter table public.generation_logs drop constraint if exists generation_logs_generation_type_check;
alter table public.generation_logs add constraint generation_logs_generation_type_check
  check (generation_type in ('free_identity','premium_dossier','portrait','story_chapter'));
create index if not exists generation_logs_user_type_idx on public.generation_logs(user_id, generation_type, created_at);

-- One row per chapter of a life; the chapter number lives in state_changes.
-- This index stops two simultaneous requests creating the same chapter twice.
create unique index if not exists life_events_chapter_uidx
  on public.life_events (life_id, ((state_changes->>'chapter')));

grant all privileges on public.life_events to service_role;
