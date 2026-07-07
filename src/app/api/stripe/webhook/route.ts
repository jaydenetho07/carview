import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { isPlanId, planForStripePriceId } from "@config/plans";
import { applySubscription, markSubscriptionCanceled } from "@/lib/billing";
import { paymentFailedEmail } from "@/lib/email/templates";
import { sendEmail } from "@/lib/email/send";
import { getStripe, stripeEnabled } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

/**
 * Stripe webhook. Signature-verified, idempotent via the stripe_events
 * ledger: a duplicate event id short-circuits before any processing.
 */
export async function POST(request: Request) {
  if (!stripeEnabled() || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
  }

  const stripe = getStripe();
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      await request.text(),
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error: ledgerError } = await admin
    .from("stripe_events")
    .insert({ event_id: event.id, type: event.type });
  if (ledgerError) {
    // Unique violation means we already processed this event.
    return NextResponse.json({ received: true, duplicate: true });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        if (session.mode === "subscription" && session.subscription) {
          const subscription = await stripe.subscriptions.retrieve(
            session.subscription as string
          );
          await syncSubscription(subscription);
        }
        break;
      }
      case "customer.subscription.updated": {
        await syncSubscription(event.data.object);
        break;
      }
      case "customer.subscription.deleted": {
        await markSubscriptionCanceled(event.data.object.id);
        break;
      }
      case "invoice.payment_failed": {
        const invoice = event.data.object;
        const email =
          invoice.customer_email ?? (await emailForCustomer(invoice.customer));
        if (email) {
          const siteUrl =
            process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
          await sendEmail({ to: email, ...paymentFailedEmail(siteUrl) });
        }
        break;
      }
      default:
        break;
    }
  } catch (err) {
    console.error(
      `[stripe] webhook ${event.type} failed:`,
      err instanceof Error ? err.message : err
    );
    // Remove from the ledger so Stripe's retry can reprocess it.
    await admin.from("stripe_events").delete().eq("event_id", event.id);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

async function syncSubscription(subscription: Stripe.Subscription) {
  const userId = subscription.metadata?.user_id;
  if (!userId) {
    console.error(`[stripe] subscription ${subscription.id} has no user_id metadata`);
    return;
  }

  const item = subscription.items.data[0];
  const priceId = item?.price?.id;
  const plan = priceId ? planForStripePriceId(priceId) : undefined;
  if (!plan || !isPlanId(plan)) {
    console.error(`[stripe] no plan match for price ${priceId}`);
    return;
  }

  // Current period moved to the item level in recent Stripe API versions.
  const periodStart = item.current_period_start;
  const periodEnd = item.current_period_end;

  await applySubscription({
    userId,
    stripeCustomerId: subscription.customer as string,
    stripeSubscriptionId: subscription.id,
    plan,
    status: subscription.status,
    currentPeriodStart: new Date(periodStart * 1000),
    currentPeriodEnd: new Date(periodEnd * 1000),
  });
}

async function emailForCustomer(
  customer: string | Stripe.Customer | Stripe.DeletedCustomer | null
): Promise<string | null> {
  const customerId = typeof customer === "string" ? customer : customer?.id;
  if (!customerId) return null;
  const admin = createAdminClient();
  const { data: sub } = await admin
    .from("subscriptions")
    .select("user_id")
    .eq("stripe_customer_id", customerId)
    .maybeSingle();
  if (!sub) return null;
  const { data: profile } = await admin
    .from("profiles")
    .select("email")
    .eq("id", sub.user_id)
    .maybeSingle();
  return profile?.email ?? null;
}
