import Link from "next/link";
import { PLAN_ORDER, PLANS } from "@config/plans";

export function PricingTable() {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {PLAN_ORDER.map((id, index) => {
        const plan = PLANS[id];
        const featured = index === 1;
        return (
          <div
            key={id}
            className={`relative rounded-2xl border p-7 ${
              featured
                ? "border-accent bg-accent/5"
                : "border-white/10 bg-surface"
            }`}
          >
            {featured && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-accent px-3 py-1 text-xs font-bold text-white">
                Most popular
              </span>
            )}
            <h3 className="text-2xl text-primary">{plan.name}</h3>
            <p className="mt-4 text-4xl font-bold text-primary">
              ${plan.priceAud}
              <span className="text-base font-normal text-secondary">
                {" "}
                AUD/month
              </span>
            </p>
            <p className="mt-2 text-lg font-semibold text-accent">
              {plan.videosPerMonth} videos per month
            </p>
            <p className="mt-2 text-sm text-secondary">{plan.blurb}</p>
            <ul className="mt-5 space-y-2 text-sm text-secondary">
              <li>15 or 30 second videos</li>
              <li>Three cinematic camera moves</li>
              <li>Automatic plate privacy</li>
              <li>Download ready for listings and socials</li>
              <li>Cancel any time</li>
            </ul>
            <Link
              href="/signup"
              className={`mt-6 block rounded-lg px-4 py-3 text-center font-bold transition ${
                featured
                  ? "bg-accent text-white hover:brightness-110"
                  : "border border-white/20 text-primary hover:border-accent"
              }`}
            >
              Start with {plan.name}
            </Link>
          </div>
        );
      })}
    </div>
  );
}
