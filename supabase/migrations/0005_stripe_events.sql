-- 0005: stripe_events
-- Webhook idempotency ledger. Insert-or-conflict on event_id before
-- processing; a conflict means the event was already handled.
-- Service role only: RLS is enabled with no policies.

create table public.stripe_events (
  event_id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);

alter table public.stripe_events enable row level security;
