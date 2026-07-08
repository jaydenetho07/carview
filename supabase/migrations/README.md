# Migrations

Run in filename order (the numeric prefix is the run order):

| # | File | What it does |
|---|------|--------------|
| 1 | `0001_profiles.sql` | `profiles` table, RLS: own row only |
| 2 | `0002_subscriptions.sql` | `plan_tier` enum, `subscriptions` table, read-own RLS |
| 3 | `0003_usage_periods.sql` | `usage_periods` quota ledger, read-own RLS |
| 4 | `0004_video_jobs.sql` | job status/preset enums, `video_jobs` table, read-own RLS |
| 5 | `0005_stripe_events.sql` | webhook idempotency ledger, service-role only |
| 6 | `0006_storage.sql` | private `uploads` and `renders` buckets + object policies |
| 7 | `0007_quota_functions.sql` | atomic `consume_video_quota` / `refund_video_quota` |
| 8 | `0008_admin.sql` | `profiles.is_admin` + column-level write protection |
| 9 | `0009_leads.sql` | `leads` pipeline table, fully user-scoped RLS |

## How to run

With the Supabase CLI linked to your project:

```sh
supabase db push
```

Or paste each file into the Supabase dashboard SQL editor in order.

## Rules baked in

- RLS is enabled on every table. Users can only read their own rows.
- All writes to `subscriptions`, `usage_periods`, `video_jobs` and
  `stripe_events` happen server-side with the service role.
- Both storage buckets are private. Downloads are signed URLs only.
- Quota consumption is atomic: `consume_video_quota` only increments when a
  unit is available in the active period, and returns the period id so a
  failed render refunds the exact period it consumed from.
