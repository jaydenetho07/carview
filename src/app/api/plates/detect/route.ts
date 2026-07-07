import { NextResponse } from "next/server";
import { z } from "zod";
import type { BlurBox } from "@/lib/blur";
import { detectPlates, plateDetectionEnabled } from "@/lib/plates";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const bodySchema = z.object({
  paths: z.array(z.string().min(1)).min(1).max(12),
});

/**
 * Runs automated plate detection over the user's uploaded originals.
 * Detection is env-gated; the response always feeds the mandatory review
 * step where boxes can be adjusted or added by hand.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { paths } = parsed.data;

  if (paths.some((p) => !p.startsWith(`${user.id}/`))) {
    return NextResponse.json({ error: "Invalid path" }, { status: 403 });
  }

  const boxes: Record<string, BlurBox[]> = {};
  if (plateDetectionEnabled()) {
    const admin = createAdminClient();
    await Promise.all(
      paths.map(async (path) => {
        const { data: file } = await admin.storage
          .from("uploads")
          .download(path);
        boxes[path] = file
          ? await detectPlates(Buffer.from(await file.arrayBuffer()))
          : [];
      })
    );
  } else {
    for (const path of paths) boxes[path] = [];
  }

  return NextResponse.json({
    detectionEnabled: plateDetectionEnabled(),
    boxes,
  });
}
