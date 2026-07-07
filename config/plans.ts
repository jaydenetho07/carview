/**
 * Subscription plans. Quota based, AUD, no concept of credits anywhere.
 * Stripe price IDs come from env so test/live can be swapped without a deploy.
 */

export type PlanId = "starter" | "dealer" | "group";

export interface Plan {
  id: PlanId;
  name: string;
  priceAud: number;
  videosPerMonth: number;
  blurb: string;
  /** Env var name that holds the Stripe price ID for this plan. */
  stripePriceEnv: string;
}

export const PLANS: Record<PlanId, Plan> = {
  starter: {
    id: "starter",
    name: "Starter",
    priceAud: 79,
    videosPerMonth: 12,
    blurb: "For resellers moving a few cars a month.",
    stripePriceEnv: "STRIPE_PRICE_STARTER",
  },
  dealer: {
    id: "dealer",
    name: "Dealer",
    priceAud: 199,
    videosPerMonth: 40,
    blurb: "For independent yards with steady turnover.",
    stripePriceEnv: "STRIPE_PRICE_DEALER",
  },
  group: {
    id: "group",
    name: "Group",
    priceAud: 499,
    videosPerMonth: 120,
    blurb: "For multi-site dealers and wholesale groups.",
    stripePriceEnv: "STRIPE_PRICE_GROUP",
  },
} as const;

export const PLAN_ORDER: PlanId[] = ["starter", "dealer", "group"];

export function isPlanId(value: string): value is PlanId {
  return value in PLANS;
}

export function stripePriceIdFor(plan: PlanId): string | undefined {
  return process.env[PLANS[plan].stripePriceEnv];
}

export function planForStripePriceId(priceId: string): PlanId | undefined {
  return PLAN_ORDER.find((p) => stripePriceIdFor(p) === priceId);
}
