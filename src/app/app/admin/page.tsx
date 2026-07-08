import { redirect } from "next/navigation";
import { PLANS, type PlanId } from "@config/plans";
import { AdminUsersTable, type AdminUserRow } from "@/components/app/admin-users-table";
import { requireAdmin } from "@/lib/admin-access";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata = { title: "Admin" };

interface StatTile {
  label: string;
  value: string;
  accent: boolean;
}

const PRESET_LABEL: Record<string, string> = {
  full_orbit: "Full orbit",
  front_180_sweep: "Front 180 sweep",
  rear_to_front_reveal: "Rear to front reveal",
};

export default async function AdminPage() {
  const caller = await requireAdmin();
  if (!caller) {
    redirect("/app");
  }

  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  const [
    { count: userCount },
    { data: subscriptions },
    { count: jobCount },
    { count: completeCount },
    { count: failedCount },
    { data: activePeriods },
    { data: profiles },
    { data: recentJobs },
  ] = await Promise.all([
    admin.from("profiles").select("*", { count: "exact", head: true }),
    admin.from("subscriptions").select("user_id, plan, status"),
    admin.from("video_jobs").select("*", { count: "exact", head: true }),
    admin
      .from("video_jobs")
      .select("*", { count: "exact", head: true })
      .eq("status", "complete"),
    admin
      .from("video_jobs")
      .select("*", { count: "exact", head: true })
      .eq("status", "failed"),
    admin
      .from("usage_periods")
      .select("user_id, video_quota, videos_used, period_end")
      .lte("period_start", nowIso)
      .gt("period_end", nowIso),
    admin
      .from("profiles")
      .select("id, email, name, is_admin, created_at")
      .order("created_at", { ascending: false })
      .limit(500),
    admin
      .from("video_jobs")
      .select("id, user_id, status, preset, duration_s, created_at")
      .order("created_at", { ascending: false })
      .limit(12),
  ]);

  const subByUser = new Map(
    (subscriptions ?? []).map((s) => [s.user_id as string, s])
  );
  const periodByUser = new Map(
    (activePeriods ?? []).map((p) => [p.user_id as string, p])
  );
  const emailByUser = new Map(
    (profiles ?? []).map((p) => [p.id as string, (p.email as string) || "unknown"])
  );

  const activeStatuses = new Set(["active", "trialing"]);
  const payingCount = (subscriptions ?? []).filter((s) =>
    activeStatuses.has(s.status as string)
  ).length;
  const videosUsedThisPeriod = (activePeriods ?? []).reduce(
    (sum, p) => sum + (p.videos_used as number),
    0
  );

  const tiles: StatTile[] = [
    { label: "Users", value: String(userCount ?? 0), accent: false },
    { label: "Paying", value: String(payingCount), accent: true },
    { label: "Videos", value: String(jobCount ?? 0), accent: false },
    { label: "Complete", value: String(completeCount ?? 0), accent: true },
    { label: "Failed", value: String(failedCount ?? 0), accent: false },
    { label: "Used this period", value: String(videosUsedThisPeriod), accent: true },
  ];

  const users: AdminUserRow[] = (profiles ?? []).map((p) => {
    const sub = subByUser.get(p.id as string);
    const period = periodByUser.get(p.id as string);
    const plan =
      sub && activeStatuses.has(sub.status as string) && sub.plan
        ? PLANS[sub.plan as PlanId].name
        : null;
    return {
      id: p.id as string,
      email: p.email as string,
      name: (p.name as string | null) ?? null,
      isAdmin: Boolean(p.is_admin),
      plan,
      quota: (period?.video_quota as number | undefined) ?? null,
      used: (period?.videos_used as number | undefined) ?? null,
      joined: p.created_at as string,
      paying: Boolean(sub && activeStatuses.has(sub.status as string)),
    };
  });

  return (
    <div>
      <h1 className="text-3xl text-primary">Admin</h1>
      <p className="mt-2 text-sm text-secondary">
        Platform stats, user management, video grants. Admin accounts bypass
        plan quotas.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {tiles.map((tile) => (
          <div key={tile.label} className="panel rounded-xl p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-secondary/60">
              {tile.label}
            </p>
            <p
              className={`mt-1.5 font-display text-3xl ${tile.accent ? "text-accent" : "text-primary"}`}
            >
              {tile.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm text-secondary">
        <span className="font-semibold text-primary">Admin perks active:</span>{" "}
        your renders skip plan quotas, so you can make videos without a
        subscription.
      </div>

      <h2 className="mt-10 text-xl text-primary">Recent videos</h2>
      <div className="mt-4 overflow-x-auto rounded-xl bg-surface">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs uppercase tracking-wide text-secondary">
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Shot</th>
              <th className="px-4 py-3">Length</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Created</th>
            </tr>
          </thead>
          <tbody>
            {(recentJobs ?? []).length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-secondary">
                  No videos yet.
                </td>
              </tr>
            )}
            {(recentJobs ?? []).map((job) => (
              <tr key={job.id as string} className="border-b border-white/5 last:border-0">
                <td className="px-4 py-3 text-primary">
                  {emailByUser.get(job.user_id as string) ?? "unknown"}
                </td>
                <td className="px-4 py-3 text-secondary">
                  {PRESET_LABEL[job.preset as string] ?? job.preset}
                </td>
                <td className="px-4 py-3 text-secondary">{job.duration_s as number}s</td>
                <td className="px-4 py-3 text-secondary">{job.status as string}</td>
                <td className="px-4 py-3 text-secondary">
                  {new Date(job.created_at as string).toLocaleString("en-AU", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 text-xl text-primary">Users</h2>
      <div className="mt-4">
        <AdminUsersTable users={users} selfId={caller.userId} />
      </div>
    </div>
  );
}
