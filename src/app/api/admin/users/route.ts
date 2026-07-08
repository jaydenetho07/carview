import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-access";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const bodySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("set_admin"),
    userId: z.string().uuid(),
    value: z.boolean(),
  }),
  z.object({
    action: z.literal("grant_videos"),
    userId: z.string().uuid(),
    amount: z.number().int().min(1).max(500),
  }),
]);

/**
 * Admin actions on users: toggle the admin flag, or grant extra videos to
 * the user's current period (creating a 30-day comp period if they have
 * no active one). Caller must be an admin; writes use the service role.
 */
export async function POST(request: Request) {
  const caller = await requireAdmin();
  if (!caller) {
    return NextResponse.json({ error: "Not authorised" }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const body = parsed.data;
  const admin = createAdminClient();

  if (body.action === "set_admin") {
    if (body.userId === caller.userId && !body.value) {
      return NextResponse.json(
        { error: "You cannot remove your own admin access." },
        { status: 400 }
      );
    }
    const { error } = await admin
      .from("profiles")
      .update({ is_admin: body.value })
      .eq("id", body.userId);
    if (error) {
      return NextResponse.json({ error: "Update failed" }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  // grant_videos
  const nowIso = new Date().toISOString();
  const { data: period } = await admin
    .from("usage_periods")
    .select("id, video_quota, videos_used, period_end")
    .eq("user_id", body.userId)
    .lte("period_start", nowIso)
    .gt("period_end", nowIso)
    .order("period_start", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (period) {
    const { error } = await admin
      .from("usage_periods")
      .update({ video_quota: period.video_quota + body.amount })
      .eq("id", period.id);
    if (error) {
      return NextResponse.json({ error: "Grant failed" }, { status: 500 });
    }
    return NextResponse.json({
      ok: true,
      quota: period.video_quota + body.amount,
      used: period.videos_used,
      periodEnd: period.period_end,
    });
  }

  // No active period: open a 30-day comp period holding the granted videos.
  const end = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const { error } = await admin.from("usage_periods").insert({
    user_id: body.userId,
    period_start: nowIso,
    period_end: end,
    video_quota: body.amount,
  });
  if (error) {
    return NextResponse.json({ error: "Grant failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, quota: body.amount, used: 0, periodEnd: end });
}
