-- Otherlife initial schema.
-- All application access goes through server-side route handlers using the
-- service-role key. RLS is enabled on every table with NO policies for the
-- anon/authenticated roles, so the public anon key cannot read or write data.

create extension if not exists pgcrypto;

create table public.users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  credits integer not null default 0 check (credits >= 0),
  account_status text not null default 'active' check (account_status in ('active','deleted')),
  created_at timestamptz not null default now()
);

create table public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  first_name text not null,
  age_range text not null,
  interests text[] not null default '{}',
  personality text[] not null default '{}',
  occupation text not null default '',
  ambition text not null default '',
  motivation text not null default '',
  consent_status text not null default 'none' check (consent_status in ('none','photo_consented')),
  photo_path text,
  created_at timestamptz not null default now()
);
create index on public.user_profiles(user_id);
create index on public.user_profiles(created_at) where photo_path is not null;

-- Operational overrides for the universe catalogue defined in code.
create table public.universes (
  id text primary key,
  name text not null default '',
  description text not null default '',
  historical_period text not null default '',
  world_rules text not null default '',
  narrative_style text not null default '',
  image_style text not null default '',
  active boolean not null default true
);
insert into public.universes (id, name) values
  ('ancient-rome','Ancient Rome'), ('distant-future','The Distant Future'),
  ('parallel-present','A Parallel Present'), ('dystopia','The Algorithm State');

create table public.alternate_lives (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  profile_id uuid not null references public.user_profiles(id) on delete cascade,
  universe_id text not null references public.universes(id),
  character_name text not null,
  character_title text not null,
  free_identity jsonb not null,
  premium jsonb,
  premium_status text not null default 'locked'
    check (premium_status in ('locked','paid','generating','ready','failed')),
  portrait_url text,
  current_state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.alternate_lives(user_id, created_at desc);

-- Phase three: interactive simulation.
create table public.life_events (
  id uuid primary key default gen_random_uuid(),
  life_id uuid not null references public.alternate_lives(id) on delete cascade,
  event_description text not null,
  available_choices jsonb not null default '[]'::jsonb,
  selected_choice text,
  consequences text,
  state_changes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index on public.life_events(life_id, created_at);

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  life_id uuid references public.alternate_lives(id) on delete set null,
  product text not null check (product in ('premium','multiverse')),
  provider text not null check (provider in ('stripe','mock','credit')),
  provider_session_id text not null unique,          -- idempotency key
  provider_payment_id text,
  amount integer not null,                            -- minor units (cents)
  currency text not null,
  status text not null default 'pending' check (status in ('pending','paid','refunded','failed')),
  created_at timestamptz not null default now()
);
create index on public.purchases(user_id);

create table public.generation_logs (
  id uuid primary key default gen_random_uuid(),
  life_id uuid references public.alternate_lives(id) on delete set null,
  user_id uuid references public.users(id) on delete set null,
  provider text not null,
  model text not null,
  generation_type text not null check (generation_type in ('free_identity','premium_dossier','portrait')),
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  estimated_cost_usd numeric(12,6) not null default 0,
  processing_ms integer not null default 0,
  status text not null check (status in ('success','error')),
  error text,
  created_at timestamptz not null default now()
);
create index on public.generation_logs(created_at);

alter table public.users enable row level security;
alter table public.user_profiles enable row level security;
alter table public.universes enable row level security;
alter table public.alternate_lives enable row level security;
alter table public.life_events enable row level security;
alter table public.purchases enable row level security;
alter table public.generation_logs enable row level security;

-- Atomic helpers ---------------------------------------------------------

create or replace function public.consume_credit(p_user uuid) returns boolean
language sql security definer set search_path = public as $$
  with u as (
    update public.users set credits = credits - 1
    where id = p_user and credits > 0 and account_status = 'active'
    returning 1
  ) select exists(select 1 from u);
$$;

create or replace function public.add_credits(p_user uuid, p_delta integer) returns void
language sql security definer set search_path = public as $$
  update public.users set credits = credits + p_delta where id = p_user;
$$;

create or replace function public.merge_users(p_from uuid, p_to uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_from = p_to then return; end if;
  update public.alternate_lives set user_id = p_to where user_id = p_from;
  update public.user_profiles set user_id = p_to where user_id = p_from;
  update public.purchases set user_id = p_to where user_id = p_from;
  update public.users set credits = credits + coalesce((select credits from public.users where id = p_from), 0)
    where id = p_to;
  delete from public.users where id = p_from;
end $$;

create or replace function public.sum_generation_cost(p_since timestamptz, p_types text[] default null)
returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(sum(estimated_cost_usd), 0) from public.generation_logs
  where created_at >= p_since and (p_types is null or generation_type = any(p_types));
$$;

revoke all on function public.consume_credit(uuid) from public, anon, authenticated;
revoke all on function public.add_credits(uuid, integer) from public, anon, authenticated;
revoke all on function public.merge_users(uuid, uuid) from public, anon, authenticated;
revoke all on function public.sum_generation_cost(timestamptz, text[]) from public, anon, authenticated;

-- Storage: photos are private; portraits are public-read under unguessable paths.
insert into storage.buckets (id, name, public) values ('photos', 'photos', false) on conflict do nothing;
insert into storage.buckets (id, name, public) values ('portraits', 'portraits', true) on conflict do nothing;
