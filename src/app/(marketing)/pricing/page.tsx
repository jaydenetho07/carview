import type { Metadata } from "next";
import Link from "next/link";
import { PricingTable } from "@/components/marketing/pricing-table";
import { Reveal } from "@/components/marketing/reveal";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Quota based plans for car dealers. A set number of cinematic walkaround videos per month, AUD pricing, cancel any time.",
};

export default function PricingPage() {
  return (
    <div className="relative">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 55% 40% at 50% -5%, rgba(255,92,26,0.12), transparent)",
        }}
      />
      <div className="relative mx-auto w-full max-w-6xl px-4 py-20">
        <Reveal>
          <p className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-accent">
            <span className="h-px w-6 bg-accent/60" />
            Pricing
          </p>
          <h1 className="mt-4 text-center text-5xl text-primary sm:text-6xl">
            Priced for the lot, not the film studio
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-center text-secondary">
            Every plan is a set number of videos per month. No lock-in
            contracts, no surprises. All prices in AUD and include GST.
          </p>
        </Reveal>
        <Reveal delay={120} className="mt-14">
          <PricingTable />
        </Reveal>
        <Reveal delay={180}>
          <p className="mt-12 text-center text-sm text-secondary">
            Moving more metal than 120 cars a month?{" "}
            <Link href="/signup" className="font-semibold text-accent">
              Start on Group
            </Link>{" "}
            and talk to us about volume.
          </p>
        </Reveal>
      </div>
    </div>
  );
}
