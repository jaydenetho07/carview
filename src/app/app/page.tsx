import Link from "next/link";
import { PLANS } from "@config/plans";
import { JobList } from "@/components/app/job-list";
import { getSubscription } from "@/lib/billing";
import { getUsageSummary } from "@/lib/quota";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [usage, subscription] = await Promise.all([
    getUsageSummary(user.id),
    getSubscription(user.id),
  ]);

  const hasPlan =
    subscription &&
    subscription.plan &&
    (subscription.status === "active" || subscription.status === "trialing");

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl text-primary">Dashboard</h1>
        <Link
          href="/app/new"
          className="rounded-lg bg-accent px-5 py-2.5 font-bold text-white transition hover:brightness-110"
        >
          New video
        </Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-surface p-5">
          <p className="text-sm text-secondary">Videos left this period</p>
          <p className="mt-1 text-3xl font-bold text-primary">
            {usage.unlimited ? (
              "Unlimited"
            ) : (
              <>
                {usage.remaining}
                <span className="ml-1 text-base font-normal text-secondary">
                  of {usage.quota}
                </span>
              </>
            )}
          </p>
          {usage.unlimited ? (
            <p className="mt-1 text-xs text-accent">Admin account</p>
          ) : (
            usage.periodEnd && (
              <p className="mt-1 text-xs text-secondary">
                Resets {new Date(usage.periodEnd).toLocaleDateString("en-AU")}
              </p>
            )
          )}
        </div>
        <div className="rounded-xl bg-surface p-5">
          <p className="text-sm text-secondary">Plan</p>
          <p className="mt-1 text-3xl font-bold text-primary">
            {usage.unlimited
              ? "Admin"
              : hasPlan && subscription.plan
                ? PLANS[subscription.plan].name
                : "None"}
          </p>
          {!usage.unlimited && (
            <Link
              href="/app/billing"
              className="mt-1 inline-block text-xs font-semibold text-accent"
            >
              {hasPlan ? "Manage billing" : "Choose a plan"}
            </Link>
          )}
        </div>
        <div className="rounded-xl bg-surface p-5">
          <p className="text-sm text-secondary">Videos used</p>
          <p className="mt-1 text-3xl font-bold text-primary">{usage.used}</p>
          <p className="mt-1 text-xs text-secondary">this billing period</p>
        </div>
      </div>

      {!hasPlan && !usage.unlimited && (
        <div className="mt-6 rounded-xl border border-accent/40 bg-accent/10 p-5">
          <p className="font-semibold text-primary">
            Pick a plan to start making videos.
          </p>
          <p className="mt-1 text-sm text-secondary">
            Every plan is quota based: a set number of videos per month, cancel
            any time.
          </p>
          <Link
            href="/app/billing"
            className="mt-3 inline-block rounded-lg bg-accent px-4 py-2 font-bold text-white"
          >
            See plans
          </Link>
        </div>
      )}

      <h2 className="mt-10 text-xl text-primary">Your videos</h2>
      <JobList />
    </div>
  );
}
