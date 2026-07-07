import type { Metadata } from "next";
import Link from "next/link";
import { PricingTable } from "@/components/marketing/pricing-table";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Quota based plans for car dealers. A set number of cinematic walkaround videos per month, AUD pricing, cancel any time.",
};

export default function PricingPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16">
      <h1 className="text-center text-5xl text-primary">Pricing</h1>
      <p className="mx-auto mt-4 max-w-xl text-center text-secondary">
        Every plan is a set number of videos per month. No lock-in contracts,
        no surprises. All prices in AUD and include GST.
      </p>
      <div className="mt-12">
        <PricingTable />
      </div>
      <p className="mt-10 text-center text-sm text-secondary">
        Moving more metal than 120 cars a month?{" "}
        <Link href="/signup" className="font-semibold text-accent">
          Start on Group
        </Link>{" "}
        and talk to us about volume.
      </p>
    </div>
  );
}
