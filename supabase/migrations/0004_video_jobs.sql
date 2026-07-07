-- 0004: video_jobs
-- Render jobs. Users can read their own jobs; all writes go through the
-- service role so status transitions and quota accounting stay server-side.

create type public.video_job_status as enum (
  'created',
  'preprocessing',
  'queued',
  'rendering',
  'complete',
  'failed'
);

create type public.video_preset as enum (
  'full_orbit',
  'front_180_sweep',
  'rear_to_front_reveal'
);

create table public.video_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  status public.video_job_status not null default 'created',
  preset public.video_preset not null,
  duration_s integer not null check (duration_s in (15, 30)),
  input_paths text[] not null default '{}',
  output_path text,
  provider text,
  provider_job_id text,
  quota_consumed boolean not null default false,
  -- Which period the quota unit came from, so failures refund the right period.
  usage_period_id uuid references public.usage_periods (id),
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.video_jobs enable row level security;

create policy "video_jobs_select_own"
  on public.video_jobs for select
  using (auth.uid() = user_id);

create index video_jobs_user_created_idx
  on public.video_jobs (user_id, created_at desc);

create index video_jobs_status_idx
  on public.video_jobs (status);
