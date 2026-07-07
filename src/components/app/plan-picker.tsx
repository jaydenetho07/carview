"use client";

import { useState } from "react";
import type { PlanId } from "@config/plans";

interface PlanCard {
  id: PlanId;
  name: string;
  priceAud: number;
  videosPerMonth: number;
  blurb: string;
}

export function PlanPicker({
  plans,
  currentPlan,
  hasBillingAccount,
}: {
  plans: PlanCard[];
  currentPlan: PlanId | null;
  hasBillingAccount: boolean;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function checkout(plan: PlanId) {
    setBusy(plan);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const body = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !body.url) {
        throw new Error(body.error ?? "Could not start checkout.");
      }
      window.location.assign(body.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
      setBusy(null);
    }
  }

  async function openPortal() {
    setBusy("portal");
    setError(null);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const body = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !body.url) {
        throw new Error(body.error ?? "Could not open the billing portal.");
      }
      window.location.assign(body.url);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not open the billing portal."
      );
      setBusy(null);
    }
  }

  return (
    <div>
      {error && (
        <p className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = plan.id === currentPlan;
          return (
            <div
              key={plan.id}
              className={`rounded-2xl border p-6 ${
                isCurrent
                  ? "border-accent bg-accent/5"
                  : "border-white/10 bg-surface"
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xl text-primary">{plan.name}</h3>
                {isCurrent && (
                  <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-white">
                    Current
                  </span>
                )}
              </div>
              <p className="mt-3 text-3xl font-bold text-primary">
                ${plan.priceAud}
                <span className="text-sm font-normal text-secondary">
                  {" "}
                  AUD/month
                </span>
              </p>
              <p className="mt-1 font-semibold text-accent">
                {plan.videosPerMonth} videos per month
              </p>
              <p className="mt-2 text-sm text-secondary">{plan.blurb}</p>
              <button
                type="button"
                disabled={busy !== null || isCurrent}
                onClick={() => checkout(plan.id)}
                className={`mt-5 w-full rounded-lg px-4 py-2.5 font-bold transition disabled:opacity-50 ${
                  isCurrent
                    ? "border border-white/15 text-secondary"
                    : "bg-accent text-white hover:brightness-110"
                }`}
              >
                {isCurrent
                  ? "Your plan"
                  : busy === plan.id
                    ? "Starting checkout..."
                    : currentPlan
                      ? "Switch to this plan"
                      : "Choose this plan"}
              </button>
            </div>
          );
        })}
      </div>

      {hasBillingAccount && (
        <button
          type="button"
          disabled={busy !== null}
          onClick={openPortal}
          className="mt-6 rounded-lg border border-white/15 px-5 py-2.5 font-semibold text-secondary transition hover:text-primary disabled:opacity-50"
        >
          {busy === "portal"
            ? "Opening portal..."
            : "Manage payment details and invoices"}
        </button>
      )}
    </div>
  );
}
