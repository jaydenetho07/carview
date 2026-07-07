import Stripe from "stripe";

/**
 * One-time Stripe TEST MODE setup: creates the three quota-based products
 * with AUD monthly prices and statement descriptor LAPSHOT, then prints the
 * env lines to copy into .env.local / Vercel.
 *
 * Usage: STRIPE_SECRET_KEY=sk_test_xxx node scripts/setup-stripe.mjs
 */

const PLANS = [
  { id: "starter", name: "Lapshot Starter", priceAud: 79, videos: 12, env: "STRIPE_PRICE_STARTER" },
  { id: "dealer", name: "Lapshot Dealer", priceAud: 199, videos: 40, env: "STRIPE_PRICE_DEALER" },
  { id: "group", name: "Lapshot Group", priceAud: 499, videos: 120, env: "STRIPE_PRICE_GROUP" },
];

async function main() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    console.error("Set STRIPE_SECRET_KEY (test mode key) and re-run.");
    process.exit(1);
  }
  if (!key.startsWith("sk_test_")) {
    console.error("Refusing to run: key is not a TEST mode key (sk_test_...).");
    process.exit(1);
  }

  const stripe = new Stripe(key);
  const lines = [];

  for (const plan of PLANS) {
    const product = await stripe.products.create({
      name: plan.name,
      description: `${plan.videos} videos per month`,
      statement_descriptor: "LAPSHOT",
      metadata: { plan: plan.id, videos_per_month: String(plan.videos) },
    });
    const price = await stripe.prices.create({
      product: product.id,
      currency: "aud",
      unit_amount: plan.priceAud * 100,
      recurring: { interval: "month" },
      metadata: { plan: plan.id },
    });
    console.log(`${plan.name}: product=${product.id} price=${price.id}`);
    lines.push(`${plan.env}=${price.id}`);
  }

  console.log("\nAdd to your env:\n" + lines.join("\n"));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
