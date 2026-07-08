import { isAdminUser } from "@/lib/admin-access";
import { createAdminClient } from "@/lib/supabase/admin";

export interface UsageSummary {
  periodId: string | null;
  periodEnd: string | null;
  quota: number;
  used: number;
  remaining: number;
  /** Admin accounts bypass plan quotas entirely. */
  unlimited: boolean;
}

/** Current-period usage for a user, or an empty summary with no active plan. */
export async function getUsageSummary(userId: string): Promise<UsageSummary> {
  if (await isAdminUser(userId)) {
    return {
      periodId: null,
      periodEnd: null,
      quota: 0,
      used: 0,
      remaining: 0,
      unlimited: true,
    };
  }

  const admin = createAdminClient();
  const nowIso = new Date().toISOString();
  const { data } = await admin
    .from("usage_periods")
    .select("id, period_end, video_quota, videos_used")
    .eq("user_id", userId)
    .lte("period_start", nowIso)
    .gt("period_end", nowIso)
    .order("period_start", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) {
    return {
      periodId: null,
      periodEnd: null,
      quota: 0,
      used: 0,
      remaining: 0,
      unlimited: false,
    };
  }
  return {
    periodId: data.id,
    periodEnd: data.period_end,
    quota: data.video_quota,
    used: data.videos_used,
    remaining: Math.max(0, data.video_quota - data.videos_used),
    unlimited: false,
  };
}

/**
 * Atomically consumes one video from the active period.
 * Returns the period id, or null when no quota is available.
 */
export async function consumeQuota(userId: string): Promise<string | null> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("consume_video_quota", {
    p_user_id: userId,
  });
  if (error) {
    console.error("[quota] consume failed:", error.message);
    return null;
  }
  return (data as string | null) ?? null;
}

export async function refundQuota(periodId: string): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.rpc("refund_video_quota", {
    p_period_id: periodId,
  });
  if (error) {
    console.error("[quota] refund failed:", error.message);
  }
}
