import Link from "next/link";
import { PLAN_ORDER, PLANS, type PlanId } from "@config/plans";

const FEATURES = [
  "15 or 30 second videos",
  "Three cinematic camera moves",
  "Automatic plate privacy",
  "Ready for listings and socials",
  "Cancel any time",
];

/** Per-tier tint, staying inside the brand family: silver, signal orange, amber. */
const TIER_STYLE: Record<
  PlanId,
  { card: string; name: string; check: string; cta: string }
> = {
  starter: {
    card: "border-white/10 bg-gradient-to-b from-white/[0.05] to-white/[0.01]",
    name: "text-primary",
    check: "text-secondary",
    cta: "border border-white/20 text-primary hover:border-white/50",
  },
  dealer: {
    card: "border-accent/50 bg-gradient-to-b from-accent/[0.12] to-accent/[0.02] shadow-[0_0_50px_rgba(255,92,26,0.12)]",
    name: "text-accent",
    check: "text-accent",
    cta: "btn-glow bg-accent text-white",
  },
  group: {
    card: "border-amber-400/30 bg-gradient-to-b from-amber-400/[0.08] to-amber-400/[0.01]",
    name: "text-amber-400",
    check: "text-amber-400",
    cta: "border border-amber-400/40 text-primary hover:border-amber-400/80",
  },
};

function Check({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`mt-0.5 h-4 w-4 shrink-0 ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 8.5 6.5 12 13 4.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PricingTable() {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {PLAN_ORDER.map((id) => {
        const plan = PLANS[id];
        const tier = TIER_STYLE[id];
        const featured = id === "dealer";
        return (
          <div
            key={id}
            className={`relative flex flex-col rounded-2xl border p-7 ${tier.card}`}
          >
            {featured && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-accent px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-white">
                Most popular
              </span>
            )}
            <div className="flex items-center justify-between">
              <h3 className={`font-display text-2xl ${tier.name}`}>{plan.name}</h3>
            </div>
            <p className="mt-2 text-sm text-secondary">{plan.blurb}</p>
            <p className="mt-6 font-display text-5xl text-primary">
              ${plan.priceAud}
              <span className="ml-1 font-sans text-sm font-normal text-secondary">
                AUD/month
              </span>
            </p>
            <p className={`mt-2 text-base font-bold ${tier.name}`}>
              {plan.videosPerMonth} videos per month
            </p>

            <ul className="mt-6 flex-1 space-y-2.5 text-sm text-secondary">
              {FEATURES.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5">
                  <Check className={tier.check} />
                  {feature}
                </li>
              ))}
            </ul>

            <Link
              href="/signup"
              className={`mt-7 block rounded-full px-4 py-3 text-center font-bold transition ${tier.cta}`}
            >
              Start with {plan.name}
            </Link>
          </div>
        );
      })}
    </div>
  );
}
