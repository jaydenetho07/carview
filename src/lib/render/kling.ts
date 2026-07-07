import { createHmac } from "node:crypto";
import type {
  CreateJobArgs,
  ProviderStatus,
  RenderProvider,
} from "./provider";

const KLING_BASE = "https://api-singapore.klingai.com";

function b64url(input: Buffer | string) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** Kling authenticates with a short-lived HS256 JWT built from AK/SK. */
function klingToken(accessKey: string, secretKey: string) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({ iss: accessKey, exp: now + 1800, nbf: now - 5 })
  );
  const signature = createHmac("sha256", secretKey)
    .update(`${header}.${payload}`)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `${header}.${payload}.${signature}`;
}

/**
 * Thin adapter over Kling image-to-video. The first (front three quarter)
 * blurred photo is used as the driving frame; the prompt block encodes the
 * orbit, scene-lock and plate-safety requirements.
 *
 * Known provider limit: Kling clips max out at 10 seconds per generation, so
 * 15s and 30s product durations are requested at the provider maximum. A
 * stitching pass is a v2 concern; the adapter stays thin on purpose.
 */
export class KlingProvider implements RenderProvider {
  readonly name = "kling";

  private headers() {
    const ak = process.env.KLING_ACCESS_KEY;
    const sk = process.env.KLING_SECRET_KEY;
    if (!ak || !sk) {
      throw new Error("KLING_ACCESS_KEY and KLING_SECRET_KEY are required");
    }
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${klingToken(ak, sk)}`,
    };
  }

  async createJob(args: CreateJobArgs): Promise<string> {
    const res = await fetch(`${KLING_BASE}/v1/videos/image2video`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        model_name: "kling-v1-6",
        mode: "pro",
        image: args.photoUrls[0],
        prompt: args.prompt.prompt.slice(0, 2500),
        negative_prompt: args.prompt.negativePrompt.slice(0, 2500),
        duration: "10",
        cfg_scale: 0.5,
      }),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body || body.code !== 0) {
      throw new Error(
        `kling createJob failed: ${res.status} ${body?.message ?? "unknown error"}`
      );
    }
    return body.data.task_id as string;
  }

  async getStatus(providerJobId: string): Promise<ProviderStatus> {
    const res = await fetch(
      `${KLING_BASE}/v1/videos/image2video/${providerJobId}`,
      { headers: this.headers() }
    );
    const body = await res.json().catch(() => null);
    if (!res.ok || !body || body.code !== 0) {
      return {
        status: "failed",
        error: `kling getStatus failed: ${res.status} ${body?.message ?? ""}`,
      };
    }
    const task = body.data;
    switch (task.task_status) {
      case "submitted":
        return { status: "queued" };
      case "processing":
        return { status: "rendering" };
      case "succeed": {
        const url = task.task_result?.videos?.[0]?.url;
        if (!url) {
          return { status: "failed", error: "kling returned no video url" };
        }
        return { status: "complete", outputUrl: url };
      }
      case "failed":
        return {
          status: "failed",
          error: task.task_status_msg ?? "kling render failed",
        };
      default:
        return { status: "queued" };
    }
  }
}
