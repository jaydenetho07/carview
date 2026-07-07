-- 0003: usage_periods
-- One row per user per billing period. Quota is stamped at period creation
-- from the plan, so mid-period plan changes are handled explicitly by the
-- webhook handler. Written by the service role only.

create table public.usage_periods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  period_start timestamptz not null,
  period_end timestamptz not null,
  video_quota integer not null check (video_quota >= 0),
  videos_used integer not null default 0 check (videos_used >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, period_start)
);

alter table public.usage_periods enable row level security;

create policy "usage_periods_select_own"
  on public.usage_periods for select
  using (auth.uid() = user_id);

create index usage_periods_user_window_idx
  on public.usage_periods (user_id, period_start desc);
