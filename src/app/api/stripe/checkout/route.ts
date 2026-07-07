import { NextResponse } from "next/server";
import { z } from "zod";
import { isPlanId, stripePriceIdFor } from "@config/plans";
import { applySubscription, getSubscription } from "@/lib/billing";
import { devBillingMode, getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const bodySchema = z.object({ plan: z.string() });

/**
 * Starts a subscription checkout for the given plan.
 * With no STRIPE_SECRET_KEY outside production, runs the dev billing
 * simulator instead so the full product flow works with zero keys.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !isPlanId(parsed.data.plan)) {
    return NextResponse.json({ error: "Unknown plan" }, { status: 400 });
  }
  const plan = parsed.data.plan;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  if (devBillingMode()) {
    // Simulated checkout: applies the same write path the webhook uses.
    const now = new Date();
    const end = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    await applySubscription({
      userId: user.id,
      stripeCustomerId: `cus_dev_${user.id.slice(0, 8)}`,
      stripeSubscriptionId: `sub_dev_${user.id.slice(0, 8)}`,
      plan,
      status: "active",
      currentPeriodStart: now,
      currentPeriodEnd: end,
    });
    return NextResponse.json({ url: `${siteUrl}/app/billing?checkout=dev` });
  }

  const priceId = stripePriceIdFor(plan);
  if (!priceId) {
    return NextResponse.json(
      { error: "Plan is not configured yet" },
      { status: 500 }
    );
  }

  const stripe = getStripe();
  const existing = await getSubscription(user.id);

  let customerId = existing?.stripe_customer_id ?? null;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email ?? undefined,
      metadata: { user_id: user.id },
    });
    customerId = customer.id;
    const admin = createAdminClient();
    await admin
      .from("subscriptions")
      .upsert(
        { user_id: user.id, stripe_customer_id: customerId },
        { onConflict: "user_id" }
      );
  }

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    allow_promotion_codes: true,
    subscription_data: { metadata: { user_id: user.id } },
    metadata: { user_id: user.id },
    success_url: `${siteUrl}/app/billing?checkout=success`,
    cancel_url: `${siteUrl}/app/billing?checkout=cancelled`,
  });

  return NextResponse.json({ url: session.url });
}
