import Link from "next/link";
import { NewVideoWizard } from "@/components/app/new-video-wizard";
import { getUsageSummary } from "@/lib/quota";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "New video" };

export default async function NewVideoPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const usage = await getUsageSummary(user.id);

  if (!usage.unlimited && usage.remaining <= 0) {
    return (
      <div className="mx-auto max-w-lg rounded-xl bg-surface p-8 text-center">
        <h1 className="text-2xl text-primary">
          {usage.quota === 0 ? "Pick a plan first" : "No videos left this period"}
        </h1>
        <p className="mt-3 text-sm text-secondary">
          {usage.quota === 0
            ? "You need an active plan to make videos. Every plan includes a set number of videos per month."
            : "You have used all your videos for this billing period. Upgrade for more, or wait for your quota to reset."}
        </p>
        <Link
          href="/app/billing"
          className="mt-5 inline-block rounded-lg bg-accent px-5 py-2.5 font-bold text-white"
        >
          {usage.quota === 0 ? "See plans" : "Upgrade plan"}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl text-primary">New video</h1>
      <p className="mt-2 text-sm text-secondary">
        {usage.unlimited
          ? "Admin account: videos do not use a plan quota."
          : `${usage.remaining} video${usage.remaining === 1 ? "" : "s"} left this period.`}
      </p>
      <div className="mt-6">
        <NewVideoWizard />
      </div>
    </div>
  );
}
