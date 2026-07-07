import Stripe from "stripe";

export function stripeEnabled() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not set");
  }
  return new Stripe(key);
}

/**
 * Dev fallback: with no Stripe key outside production, billing runs in a
 * simulated mode so the full product flow works with zero external keys.
 */
export function devBillingMode() {
  return !stripeEnabled() && process.env.NODE_ENV !== "production";
}
