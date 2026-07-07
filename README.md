# Lapshot

Cinematic AI walkaround videos for cars for sale. Dealers and resellers
upload 6 to 12 photos of a car and get a 15 or 30 second orbit video for
their listing and socials. Built for independent used car dealers,
Australia first.

## Stack

Next.js App Router + TypeScript + Tailwind. Supabase (auth, Postgres,
storage), Stripe subscriptions, Resend email (env-gated with console
fallback), Vercel deploy target.

## Getting started

```sh
npm install
cp .env.example .env.local   # fill in Supabase keys at minimum
npm run dev
```

With only Supabase keys set, everything works end to end: the render
provider defaults to a zero-key mock, billing runs in a simulated dev mode,
and emails are logged to the console.

## Setup checklist

1. Create a Supabase project and run the migrations in
   [supabase/migrations](supabase/migrations/README.md) in order.
2. Copy the project URL, anon key and service role key into `.env.local`.
3. (Optional) Stripe test mode: `STRIPE_SECRET_KEY=sk_test_... node scripts/setup-stripe.mjs`
   then copy the printed price IDs into env, and point a webhook at
   `/api/stripe/webhook` (events: `checkout.session.completed`,
   `customer.subscription.updated`, `customer.subscription.deleted`,
   `invoice.payment_failed`).
4. (Optional) `RESEND_API_KEY` for real email, `PLATE_API_KEY` for automated
   plate detection, `RENDER_PROVIDER=kling` + Kling keys for real renders.

## Scripts

| Script | Purpose |
|---|---|
| `scripts/generate-assets.mjs` | regenerate logo, favicons and OG image |
| `scripts/generate-sample-video.mjs` | regenerate the bundled placeholder MP4 |
| `scripts/generate-fixtures.mjs` | regenerate e2e fixture photos |
| `scripts/setup-stripe.mjs` | create Stripe test products and prices |

## Brand

Single source of truth: [config/brand.ts](config/brand.ts). Change the name
or domain there (and env), rerun the asset scripts, and every page, email
and legal document follows.
