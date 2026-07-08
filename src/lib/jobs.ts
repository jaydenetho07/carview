import { readFile } from "node:fs/promises";
import path from "node:path";
import { isAdminUser } from "@/lib/admin-access";
import { applyBlurBoxes, type BlurBox } from "@/lib/blur";
import { renderCompleteEmail } from "@/lib/email/templates";
import { sendEmail } from "@/lib/email/send";
import {
  buildPrompt,
  type DurationS,
  type PresetId,
} from "@/lib/prompts/prompt-blocks";
import { consumeQuota, refundQuota } from "@/lib/quota";
import { getRenderProvider } from "@/lib/render";
import { createAdminClient } from "@/lib/supabase/admin";

export const MIN_PHOTOS = 6;
export const MAX_PHOTOS = 12;

const SIGNED_URL_TTL_S = 60 * 60;

export interface CreateJobRequest {
  userId: string;
  /** Paths of the ORIGINAL uploads within the uploads bucket. */
  originalPaths: string[];
  /** Blur boxes per original path (normalised). Every image gets a blurred copy regardless. */
  blurBoxes: Record<string, BlurBox[]>;
  preset: PresetId;
  durationS: DurationS;
}

export type CreateJobResult =
  | { ok: true; jobId: string }
  | { ok: false; status: number; message: string };

/**
 * Full create flow: quota -> job row -> blur preprocess -> provider dispatch.
 * The render provider only ever receives blurred copies; this function is the
 * single place provider input is assembled, and it refuses non-blurred paths.
 */
export async function createVideoJob(
  req: CreateJobRequest
): Promise<CreateJobResult> {
  const admin = createAdminClient();

  if (
    req.originalPaths.length < MIN_PHOTOS ||
    req.originalPaths.length > MAX_PHOTOS
  ) {
    return {
      ok: false,
      status: 400,
      message: `Between ${MIN_PHOTOS} and ${MAX_PHOTOS} photos are required.`,
    };
  }
  if (req.originalPaths.some((p) => !p.startsWith(`${req.userId}/`))) {
    return { ok: false, status: 403, message: "Invalid upload path." };
  }

  // Quota first: create job -> decrement quota, refund on failure.
  // Admin accounts bypass plan quotas entirely.
  const bypassQuota = await isAdminUser(req.userId);
  let periodId: string | null = null;
  if (!bypassQuota) {
    periodId = await consumeQuota(req.userId);
    if (!periodId) {
      return {
        ok: false,
        status: 402,
        message:
          "No videos left this period. Upgrade your plan or wait for the next billing period.",
      };
    }
  }

  const provider = getRenderProvider();
  const { data: jobRow, error: insertError } = await admin
    .from("video_jobs")
    .insert({
      user_id: req.userId,
      status: "preprocessing",
      preset: req.preset,
      duration_s: req.durationS,
      input_paths: req.originalPaths,
      provider: provider.name,
      quota_consumed: Boolean(periodId),
      usage_period_id: periodId,
    })
    .select("id")
    .single();

  if (insertError || !jobRow) {
    if (periodId) {
      await refundQuota(periodId);
    }
    return { ok: false, status: 500, message: "Could not create the job." };
  }
  const jobId = jobRow.id as string;

  try {
    // Preprocess: apply blur, store blurred copies. EVERY image goes through
    // this step so only paths under blurred/ can ever reach a provider.
    const blurredPaths: string[] = [];
    for (let i = 0; i < req.originalPaths.length; i++) {
      const originalPath = req.originalPaths[i];
      const { data: file, error: dlError } = await admin.storage
        .from("uploads")
        .download(originalPath);
      if (dlError || !file) {
        throw new Error(`could not read upload ${originalPath}`);
      }
      const blurred = await applyBlurBoxes(
        Buffer.from(await file.arrayBuffer()),
        req.blurBoxes[originalPath] ?? []
      );
      const blurredPath = `${req.userId}/${jobId}/blurred/${String(i + 1).padStart(2, "0")}.jpg`;
      const { error: upError } = await admin.storage
        .from("uploads")
        .upload(blurredPath, blurred, {
          contentType: "image/jpeg",
          upsert: true,
        });
      if (upError) {
        throw new Error(`could not store blurred copy: ${upError.message}`);
      }
      blurredPaths.push(blurredPath);
    }

    // Hard enforcement, independent of the UI: provider input must be blurred.
    const unblurred = blurredPaths.filter((p) => !p.includes("/blurred/"));
    if (unblurred.length > 0) {
      throw new Error("refusing to send non-blurred images to a render provider");
    }

    const signed = await Promise.all(
      blurredPaths.map(async (p) => {
        const { data, error } = await admin.storage
          .from("uploads")
          .createSignedUrl(p, SIGNED_URL_TTL_S);
        if (error || !data) {
          throw new Error(`could not sign ${p}`);
        }
        return data.signedUrl;
      })
    );

    const prompt = buildPrompt(req.preset, req.durationS);
    const providerJobId = await provider.createJob({
      photoUrls: signed,
      preset: req.preset,
      durationS: req.durationS,
      prompt,
    });

    await admin
      .from("video_jobs")
      .update({
        status: "queued",
        provider_job_id: providerJobId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", jobId);

    return { ok: true, jobId };
  } catch (err) {
    const message = err instanceof Error ? err.message : "render dispatch failed";
    await failJob(jobId, message);
    return { ok: false, status: 500, message };
  }
}

async function failJob(jobId: string, message: string) {
  const admin = createAdminClient();
  const { data: job } = await admin
    .from("video_jobs")
    .select("quota_consumed, usage_period_id")
    .eq("id", jobId)
    .single();

  await admin
    .from("video_jobs")
    .update({
      status: "failed",
      error: message,
      quota_consumed: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", jobId);

  if (job?.quota_consumed && job.usage_period_id) {
    await refundQuota(job.usage_period_id);
  }
}

/**
 * Poll-and-advance. Called whenever the dashboard asks for job status, so no
 * background worker is needed: queued/rendering jobs check the provider, and
 * completed renders are copied into the private renders bucket.
 */
export async function advanceJob(jobId: string): Promise<void> {
  const admin = createAdminClient();
  const { data: job } = await admin
    .from("video_jobs")
    .select(
      "id, user_id, status, provider, provider_job_id, quota_consumed, usage_period_id"
    )
    .eq("id", jobId)
    .single();

  if (!job) return;
  if (job.status !== "queued" && job.status !== "rendering") return;
  if (!job.provider_job_id) return;

  const provider = getRenderProvider();
  if (provider.name !== job.provider) return;

  const status = await provider.getStatus(job.provider_job_id);

  if (status.status === "queued") return;

  if (status.status === "rendering") {
    if (job.status !== "rendering") {
      await admin
        .from("video_jobs")
        .update({ status: "rendering", updated_at: new Date().toISOString() })
        .eq("id", jobId);
    }
    return;
  }

  if (status.status === "failed") {
    await failJob(jobId, status.error ?? "render failed");
    return;
  }

  // Complete: fetch the MP4 and store it in the private renders bucket.
  try {
    const video = await fetchRenderOutput(status.outputUrl);
    const outputPath = `${job.user_id}/${job.id}.mp4`;
    const { error: upError } = await admin.storage
      .from("renders")
      .upload(outputPath, video, { contentType: "video/mp4", upsert: true });
    if (upError) {
      throw new Error(`could not store render: ${upError.message}`);
    }

    await admin
      .from("video_jobs")
      .update({
        status: "complete",
        output_path: outputPath,
        updated_at: new Date().toISOString(),
      })
      .eq("id", jobId);

    const { data: profile } = await admin
      .from("profiles")
      .select("email")
      .eq("id", job.user_id)
      .single();
    if (profile?.email) {
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
      const email = renderCompleteEmail(siteUrl);
      await sendEmail({ to: profile.email, ...email });
    }
  } catch (err) {
    await failJob(
      jobId,
      err instanceof Error ? err.message : "could not store render output"
    );
  }
}

async function fetchRenderOutput(outputUrl: string | undefined): Promise<Buffer> {
  if (!outputUrl) {
    throw new Error("provider returned no output url");
  }
  if (outputUrl === "mock://sample") {
    // Local dev: read the bundled sample from disk. On serverless hosts the
    // public dir is not on the function filesystem, so fall back to fetching
    // the deployed asset over HTTP.
    const samplePath = path.join(
      process.cwd(),
      "public",
      "sample",
      "example-render.mp4"
    );
    try {
      return await readFile(samplePath);
    } catch {
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
      const res = await fetch(`${siteUrl}/sample/example-render.mp4`);
      if (!res.ok) {
        throw new Error(`could not fetch bundled sample: ${res.status}`);
      }
      return Buffer.from(await res.arrayBuffer());
    }
  }
  if (!outputUrl.startsWith("https://")) {
    throw new Error("unexpected output url scheme");
  }
  const res = await fetch(outputUrl);
  if (!res.ok) {
    throw new Error(`could not download render output: ${res.status}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

/** Signed URL for a completed render. */
export async function signedDownloadUrl(
  outputPath: string,
  ttlSeconds = 60 * 10
): Promise<string> {
  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from("renders")
    .createSignedUrl(outputPath, ttlSeconds, {
      download: true,
    });
  if (error || !data) {
    throw new Error("could not create signed download url");
  }
  return data.signedUrl;
}
