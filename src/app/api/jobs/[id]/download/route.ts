import { NextResponse } from "next/server";
import { signedDownloadUrl } from "@/lib/jobs";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/**
 * Redirects to a short-lived signed URL for the finished render.
 * RLS on the select guarantees users can only reach their own jobs.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const { data: job } = await supabase
    .from("video_jobs")
    .select("id, status, output_path")
    .eq("id", id)
    .maybeSingle();

  if (!job || job.status !== "complete" || !job.output_path) {
    return NextResponse.json({ error: "Not ready" }, { status: 404 });
  }

  const url = await signedDownloadUrl(job.output_path);
  return NextResponse.redirect(url);
}
