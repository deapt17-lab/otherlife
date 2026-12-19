-- Otherlife+ subscriptions.
-- Run in the Supabase SQL editor (safe to run more than once).

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  provider text not null check (provider in ('stripe','mock')),
  provider_customer_id text,
  provider_subscription_id text not null unique,
  plan text not null check (plan in ('plus_monthly','plus_yearly')),
  status text not null,
  current_period_start timestamptz not null,
  current_period_end timestamptz not null,
  cancel_at_period_end boolean not null default false,
  dossiers_used integer not null default 0 check (dossiers_used >= 0),
  dossiers_period_start timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists subscriptions_user_idx on public.subscriptions(user_id);
alter table public.subscriptions enable row level security;

-- Dossiers unlocked with a membership are recorded as zero-value purchases.
alter table public.purchases drop constraint if exists purchases_provider_check;
alter table public.purchases add constraint purchases_provider_check
  check (provider in ('stripe','mock','credit','subscription'));

-- Atomically use one of the month's included dossiers. Resets the counter
-- when a new allowance window starts. Returns false when none are left.
create or replace function public.consume_plus_dossier(p_sub uuid, p_window timestamptz, p_limit integer)
returns boolean language sql security definer set search_path = public as $$
  with s as (
    update public.subscriptions
      set dossiers_used = case when dossiers_period_start = p_window then dossiers_used + 1 else 1 end,
          dossiers_period_start = p_window,
          updated_at = now()
    where id = p_sub
      and (dossiers_period_start is distinct from p_window or dossiers_used < p_limit)
    returning 1
  ) select exists(select 1 from s);
$$;
revoke all on function public.consume_plus_dossier(uuid, timestamptz, integer) from public, anon, authenticated;
grant execute on function public.consume_plus_dossier(uuid, timestamptz, integer) to service_role;
grant all privileges on public.subscriptions to service_role;

-- Keep a membership with the account when an anonymous browser is merged into it.
create or replace function public.merge_users(p_from uuid, p_to uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_from = p_to then return; end if;
  update public.alternate_lives set user_id = p_to where user_id = p_from;
  update public.user_profiles set user_id = p_to where user_id = p_from;
  update public.purchases set user_id = p_to where user_id = p_from;
  update public.subscriptions set user_id = p_to where user_id = p_from;
  update public.users set credits = credits + coalesce((select credits from public.users where id = p_from), 0)
    where id = p_to;
  delete from public.users where id = p_from;
end $$;
revoke all on function public.merge_users(uuid, uuid) from public, anon, authenticated;
grant execute on function public.merge_users(uuid, uuid) to service_role;
