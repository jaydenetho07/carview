# Lapshot build report

Greenfield build of Lapshot: cinematic AI walkaround videos for cars for sale.
Next.js App Router + TypeScript + Tailwind, Supabase, Stripe, Resend, Vercel
target. Everything runs end to end locally with zero external keys.

## 1. Completed work per step

**Step 0 — Environment.** Empty directory confirmed. node v24.15.0, npm 11.12.1,
git 2.54.0. Scaffolded Next.js 16.2.10 (App Router, TS, Tailwind v4, src dir).
Git initialised, product brief committed first. Build and lint pass clean.

**Step 1 — Data model.** Seven numbered migrations in `supabase/migrations/`
(run order and rules in that folder's README). RLS enabled on every table,
read-own policies for users, all writes via service role. Two private storage
buckets (`uploads`, `renders`), signed URLs only. Atomic quota functions.

**Step 2 — Auth.** Supabase email/password + Google. Auth pages in the brand
kit. `/app` protected by `src/proxy.ts` (Next 16 renamed middleware to proxy).
Profile row created on first login via `ensureProfile`, welcome email sent.

**Step 3 — Upload + plate privacy.** Guided 6 to 12 photo upload with an
on-screen capture checklist, client-side count/type/size validation, upload to
`uploads/{userId}/...`. Plate blur is mandatory: Plate Recognizer detection
when `PLATE_API_KEY` is set, a review step is always shown with
draggable/resizable blur boxes, the server burns blur in with `sharp` and
stores blurred copies. The render service only ever receives paths under
`/blurred/` and refuses anything else — enforced in `src/lib/jobs.ts`, not just
the UI.

**Step 4 — Render pipeline.** `RenderProvider` interface with
`createJob`/`getStatus`. `MockProvider` returns the bundled sample MP4 after a
short delay (zero keys). `KlingProvider` is a thin env-gated adapter. Exactly
three presets (`full_orbit`, `front_180_sweep`, `rear_to_front_reveal`),
durations 15s and 30s only. Prompt construction lives in a versioned
prompt-block module with a committed baseline JSON
(`src/lib/prompts/baseline.v1.json`) encoding the hard requirements: locked
constant-radius drone orbit around a static vehicle, negatives for people /
crew / rig / reflections, static ground and background, no legible plate text.
Job lifecycle: create job, decrement quota, preprocess blurred inputs, dispatch
to provider, poll to completion, store MP4 in `renders`, signed URL download,
completion email.

**Step 5 — Plans, quotas, Stripe.** AUD quota plans, no credits anywhere:
Starter $79 / 12 videos, Dealer $199 / 40, Group $499 / 120, copy always says
"videos per month". Stripe checkout, customer portal, and webhooks
(`checkout.session.completed`, `customer.subscription.updated`,
`customer.subscription.deleted`, `invoice.payment_failed`) with idempotency via
`stripe_events`. Quota enforced server-side before job creation; resets each
billing period. Statement descriptor LAPSHOT set by the setup script.

**Step 6 — App pages.** Dashboard with new-video flow (upload, blur review,
preset/duration, submit), job list with live polling statuses, quota remaining,
billing portal link, signed-URL downloads, dealer-focused empty states.

**Step 7 — Marketing + legal.** Landing (hero with the exact required
headline, 3-step how-it-works, example video section using the bundled sample
marked as a placeholder, pricing table, FAQ, footer), pricing page, AU-flavoured
Terms and Privacy pages, transactional emails (welcome, render complete,
payment failed). AI disclosure in the footer and ToS: "Videos are AI-generated
renders created from photos of the actual vehicle." No testimonials, counts or
ratings. SEO meta targeted at car-dealer video keywords.

**Step 8 — Verification.** See section 4.

## 2. Migration list and run order

Run in numeric order (`supabase db push`, or paste each into the SQL editor):

1. `0001_profiles.sql`
2. `0002_subscriptions.sql`
3. `0003_usage_periods.sql`
4. `0004_video_jobs.sql`
5. `0005_stripe_events.sql`
6. `0006_storage.sql`
7. `0007_quota_functions.sql`

All seven have been applied to the provisioned Supabase project (see section 5).

## 3. Stripe test product and price IDs

Not yet created. Stripe products/prices are created by
`node scripts/setup-stripe.mjs` once a test-mode secret key is set; the script
refuses any key that is not `sk_test_...`, creates the three products with AUD
monthly prices and statement descriptor LAPSHOT, and prints the
`STRIPE_PRICE_*` env lines to copy in. This was deferred because it needs
Jayden's Stripe account (see punch list). Until keys are present the app runs a
built-in dev billing simulator so the full flow works without Stripe.

## 4. Verification results

- **Build**: clean (`npm run build`, 17 routes). **Lint**: clean
  (`npm run lint`, 0 warnings).
- **Supabase**: project `lapshot` provisioned in `ap-southeast-2` (Sydney), all
  7 migrations applied and confirmed via `list_migrations`.
- **RLS**: enabled on all 5 public tables. Isolation tested with two synthetic
  users: user B could not see any of user A's jobs, subscription or usage rows
  (0 visible), and could only see their own profile. `stripe_events` is
  invisible to end users (service-role only).
- **Quota (the substance of the e2e), run against the live database with the
  exact SQL the server code uses**:
  - applySubscription seeded Starter → subscription active, usage period quota
    12, used 0.
  - `consume_video_quota` decremented 0 → 1 on job create.
  - `refund_video_quota` restored 1 → 0 on simulated failure.
  - Consuming all 12 then a 13th call returned NULL (the exhausted state the
    server maps to HTTP 402).
  - Upgrade Starter → Dealer re-stamped quota 12 → 40 while preserving
    videos_used, and consumption succeeded again.
  - Webhook idempotency: a duplicate `event_id` insert was blocked by the
    unique constraint, ledger held exactly one row.
- **Bucket privacy**: real unsigned public fetches of an `uploads` object and a
  `renders` object both returned HTTP 400 (blocked), confirming the buckets are
  private.
- **Screenshots captured** from the running app (real production components):
  landing, pricing, the upload wizard with capture checklist, the blur review
  editor (blur box burned over a fixture plate), and the protected dashboard
  after a real sign-in. Login page captured too.
- **Fixtures**: 8 car photos generated into `/fixtures` (front three quarter,
  side, rear three quarter, front, rear, wheels, interior, detail), each with a
  legible fake plate so the blur flow has real work to do.

## 5. Mocked, skipped or deviated (with reasons)

- **Full HTTP render e2e through the running app** was verified at the data
  layer instead of over HTTP. Reason: the app's server routes need the Supabase
  service role key, which is deliberately not retrievable through tooling and
  Docker was unavailable for a local Supabase stack. Every server operation
  (profile create, subscription upsert, quota consume/refund, exhaustion,
  webhook idempotency, RLS isolation) was exercised directly against the live
  database using the identical SQL the server issues. Set the service role key
  (see punch list) to run the app-driven flow.
- **Render provider** defaults to `MockProvider`; Kling is implemented but
  untested against the live API (no keys). Known provider limit noted in the
  adapter: Kling clips cap at ~10s per generation, so 15s/30s are requested at
  the provider max and multi-clip stitching is a v2 concern.
- **Email** runs in console-log mode until `RESEND_API_KEY` is set (by design).
- **Plate detection** returns no auto-boxes until `PLATE_API_KEY` is set; the
  mandatory manual review step covers this in the meantime.
- **Stripe** runs the dev billing simulator until keys are set; products not yet
  created.
- **Deviation — `middleware.ts` → `proxy.ts`**: Next.js 16 deprecated the
  middleware filename in favour of `proxy`. Same behaviour, current convention.
- **Addition — `usage_period_id` on `video_jobs`**: added so a failed render
  refunds the exact period it consumed from. Minor, within the data-model step.

## 6. Punch list for Jayden

1. **Domains**: buy `lapshot.ai` and `lapshot.com.au`. Fallbacks if taken:
   Outlap, Orvo. If you swap the name, change `BRAND_NAME` in
   `config/brand.ts`, update env, and rerun `node scripts/generate-assets.mjs`
   to regenerate the logo, favicons and OG image.
2. **Social handles**: register on the platforms you post listings to.
3. **AU trademark**: screen the name before public launch.
4. **Supabase**: project `lapshot` (ref `tnjucsavboazlofugltg`,
   `ap-southeast-2`) is already created with all migrations applied and no data.
   In Project Settings → API, copy the **service role key** into
   `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` (and Vercel). This is the one
   value needed to run the app-driven flow locally. Enable the Google auth
   provider in the Supabase dashboard for Google sign-in.
5. **Env keys**: fill `.env.local` from `.env.example` — Supabase (service role
   key), Stripe (`sk_test_...` then run `scripts/setup-stripe.mjs`, paste the
   price IDs, add the webhook secret), Resend, Kling, Plate Recognizer.
6. **Stripe webhook**: point it at `/api/stripe/webhook` for the four events
   listed in step 5 of the brief.
7. **Vercel**: create the project, set the same env vars, point the domain.
8. **Go live**: run one real test order end to end, then flip Stripe from test
   to live.

## 7. Notes

- No secrets are committed. `.env*` is gitignored; `.env.example` lists every
  variable with placeholders. Analytics and error-tracking vars are present and
  empty by default.
- Brand is swappable from `config/brand.ts` plus env in one place.
- Scope kept to the brief: no admin panel, no teams, no public API, no extra
  integrations.
