-- 0002: subscriptions
-- One row per user, kept in sync by Stripe webhooks (service role only).

create type public.plan_tier as enum ('starter', 'dealer', 'group');

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  plan public.plan_tier,
  status text not null default 'inactive',
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;

-- Users can read their own subscription. All writes go through the
-- service role (webhooks and server actions), which bypasses RLS.
create policy "subscriptions_select_own"
  on public.subscriptions for select
  using (auth.uid() = user_id);

create index subscriptions_stripe_customer_idx
  on public.subscriptions (stripe_customer_id);
