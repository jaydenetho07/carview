import { PLAN_ORDER, PLANS, type PlanId } from "@config/plans";
import { PlanPicker } from "@/components/app/plan-picker";
import { getSubscription } from "@/lib/billing";
import { getUsageSummary } from "@/lib/quota";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Billing" };

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const { checkout } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [subscription, usage] = await Promise.all([
    getSubscription(user.id),
    getUsageSummary(user.id),
  ]);

  const activePlan =
    subscription &&
    subscription.plan &&
    (subscription.status === "active" || subscription.status === "trialing")
      ? (subscription.plan as PlanId)
      : null;

  const plans = PLAN_ORDER.map((id) => ({
    id,
    name: PLANS[id].name,
    priceAud: PLANS[id].priceAud,
    videosPerMonth: PLANS[id].videosPerMonth,
    blurb: PLANS[id].blurb,
  }));

  return (
    <div>
      <h1 className="text-3xl text-primary">Billing</h1>

      {(checkout === "success" || checkout === "dev") && (
        <p className="mt-4 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
          Your plan is active. Time to make some videos.
        </p>
      )}
      {checkout === "cancelled" && (
        <p className="mt-4 rounded-lg border border-white/15 bg-surface px-4 py-3 text-sm text-secondary">
          Checkout was cancelled. No changes were made.
        </p>
      )}

      {activePlan ? (
        <p className="mt-2 text-sm text-secondary">
          You are on the {PLANS[activePlan].name} plan with {usage.remaining} of{" "}
          {usage.quota} videos left this period.
        </p>
      ) : (
        <p className="mt-2 text-sm text-secondary">
          Pick a plan to start making videos. All prices in AUD, cancel any
          time.
        </p>
      )}

      <div className="mt-8">
        <PlanPicker
          plans={plans}
          currentPlan={activePlan}
          hasBillingAccount={Boolean(subscription?.stripe_customer_id)}
        />
      </div>
    </div>
  );
}
