-- 0009: leads
-- Dealership leads found via the Lead Finder. Fully user-scoped: users
-- create and manage their own leads, so RLS covers all four verbs and no
-- service-role path is needed.

create type public.lead_status as enum (
  'new',
  'contacted',
  'replied',
  'won',
  'lost'
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  address text,
  suburb text,
  state text,
  postcode text,
  phone text,
  website text,
  score integer not null default 0 check (score between 0 and 100),
  score_reasons text[] not null default '{}',
  status public.lead_status not null default 'new',
  notes text,
  source text not null,
  source_ref text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, source, source_ref)
);

alter table public.leads enable row level security;

create policy "leads_select_own"
  on public.leads for select
  using (auth.uid() = user_id);

create policy "leads_insert_own"
  on public.leads for insert
  with check (auth.uid() = user_id);

create policy "leads_update_own"
  on public.leads for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "leads_delete_own"
  on public.leads for delete
  using (auth.uid() = user_id);

create index leads_user_created_idx
  on public.leads (user_id, created_at desc);
