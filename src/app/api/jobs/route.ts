import { NextResponse } from "next/server";
import { z } from "zod";
import { advanceJob, createVideoJob, MAX_PHOTOS, MIN_PHOTOS } from "@/lib/jobs";
import { isDuration, isPresetId } from "@/lib/prompts/prompt-blocks";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 120;

const blurBoxSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  w: z.number().min(0).max(1),
  h: z.number().min(0).max(1),
});

const createSchema = z.object({
  originalPaths: z.array(z.string().min(1)).min(MIN_PHOTOS).max(MAX_PHOTOS),
  blurBoxes: z.record(z.string(), z.array(blurBoxSchema).max(20)),
  preset: z.string(),
  durationS: z.number(),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { originalPaths, blurBoxes, preset, durationS } = parsed.data;

  if (!isPresetId(preset)) {
    return NextResponse.json({ error: "Unknown preset" }, { status: 400 });
  }
  if (!isDuration(durationS)) {
    return NextResponse.json(
      { error: "Duration must be 15 or 30 seconds" },
      { status: 400 }
    );
  }

  const result = await createVideoJob({
    userId: user.id,
    originalPaths,
    blurBoxes,
    preset,
    durationS,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.message },
      { status: result.status }
    );
  }
  return NextResponse.json({ jobId: result.jobId });
}

/**
 * Lists the user's jobs. Active jobs are advanced against the provider
 * first, so polling this endpoint is what moves renders forward — no
 * background worker required.
 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const { data: active } = await supabase
    .from("video_jobs")
    .select("id")
    .in("status", ["queued", "rendering"])
    .order("created_at", { ascending: false })
    .limit(10);

  for (const job of active ?? []) {
    await advanceJob(job.id);
  }

  const { data: jobs, error } = await supabase
    .from("video_jobs")
    .select(
      "id, status, preset, duration_s, output_path, error, created_at, updated_at"
    )
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: "Could not load jobs" }, { status: 500 });
  }
  return NextResponse.json({ jobs });
}
