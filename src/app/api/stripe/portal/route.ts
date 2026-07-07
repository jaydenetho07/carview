import { NextResponse } from "next/server";
import { getSubscription } from "@/lib/billing";
import { devBillingMode, getStripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/** Opens the Stripe customer portal for plan and payment management. */
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  if (devBillingMode()) {
    return NextResponse.json({ url: `${siteUrl}/app/billing?portal=dev` });
  }

  const subscription = await getSubscription(user.id);
  if (!subscription?.stripe_customer_id) {
    return NextResponse.json({ error: "No billing account" }, { status: 400 });
  }

  const stripe = getStripe();
  const session = await stripe.billingPortal.sessions.create({
    customer: subscription.stripe_customer_id,
    return_url: `${siteUrl}/app/billing`,
  });

  return NextResponse.json({ url: session.url });
}
