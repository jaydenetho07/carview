import { PLANS, type PlanId } from "@config/plans";
import { createAdminClient } from "@/lib/supabase/admin";

export interface ApplySubscriptionArgs {
  userId: string;
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  plan: PlanId;
  status: string;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
}

/**
 * Single write path for subscription state, used by the Stripe webhook and
 * the dev billing simulator. Keeps the subscription row and the current
 * usage period in sync with the plan's quota.
 */
export async function applySubscription(args: ApplySubscriptionArgs) {
  const admin = createAdminClient();

  const { error: subError } = await admin.from("subscriptions").upsert(
    {
      user_id: args.userId,
      stripe_customer_id: args.stripeCustomerId,
      stripe_subscription_id: args.stripeSubscriptionId,
      plan: args.plan,
      status: args.status,
      current_period_start: args.currentPeriodStart.toISOString(),
      current_period_end: args.currentPeriodEnd.toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );
  if (subError) {
    throw new Error(`subscription upsert failed: ${subError.message}`);
  }

  const active = args.status === "active" || args.status === "trialing";
  if (!active) return;

  // New billing period inserts a fresh quota row; a mid-period plan change
  // hits the (user_id, period_start) conflict and re-stamps the quota while
  // keeping videos_used.
  const { error: usageError } = await admin.from("usage_periods").upsert(
    {
      user_id: args.userId,
      period_start: args.currentPeriodStart.toISOString(),
      period_end: args.currentPeriodEnd.toISOString(),
      video_quota: PLANS[args.plan].videosPerMonth,
    },
    { onConflict: "user_id,period_start" }
  );
  if (usageError) {
    throw new Error(`usage period upsert failed: ${usageError.message}`);
  }
}

export async function markSubscriptionCanceled(stripeSubscriptionId: string) {
  const admin = createAdminClient();
  await admin
    .from("subscriptions")
    .update({ status: "canceled", updated_at: new Date().toISOString() })
    .eq("stripe_subscription_id", stripeSubscriptionId);
}

export interface SubscriptionRow {
  plan: PlanId | null;
  status: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  current_period_end: string | null;
}

export async function getSubscription(
  userId: string
): Promise<SubscriptionRow | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("subscriptions")
    .select(
      "plan, status, stripe_customer_id, stripe_subscription_id, current_period_end"
    )
    .eq("user_id", userId)
    .maybeSingle();
  return data as SubscriptionRow | null;
}
