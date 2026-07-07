import { KlingProvider } from "./kling";
import { MockProvider } from "./mock";
import type { RenderProvider } from "./provider";

/**
 * Provider selection: RENDER_PROVIDER=kling with keys present uses Kling,
 * anything else falls back to the zero-key mock so the full flow always works.
 */
export function getRenderProvider(): RenderProvider {
  if (
    process.env.RENDER_PROVIDER === "kling" &&
    process.env.KLING_ACCESS_KEY &&
    process.env.KLING_SECRET_KEY
  ) {
    return new KlingProvider();
  }
  return new MockProvider();
}

export type { RenderProvider } from "./provider";
