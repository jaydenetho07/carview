import type {
  CreateJobArgs,
  ProviderStatus,
  RenderProvider,
} from "./provider";

/** Seconds a mock render takes before completing. */
const MOCK_RENDER_SECONDS = 12;

/**
 * Zero-key provider for local dev and e2e. The job id encodes its creation
 * time; status flips to complete after a short delay and points at the
 * bundled sample MP4.
 */
export class MockProvider implements RenderProvider {
  readonly name = "mock";

  async createJob(args: CreateJobArgs): Promise<string> {
    if (args.photoUrls.length === 0) {
      throw new Error("mock provider needs at least one photo");
    }
    return `mock_${Date.now()}`;
  }

  async getStatus(providerJobId: string): Promise<ProviderStatus> {
    const createdAt = Number(providerJobId.replace("mock_", ""));
    if (!Number.isFinite(createdAt)) {
      return { status: "failed", error: "unknown mock job id" };
    }
    const elapsedS = (Date.now() - createdAt) / 1000;
    if (elapsedS < MOCK_RENDER_SECONDS / 2) {
      return { status: "queued" };
    }
    if (elapsedS < MOCK_RENDER_SECONDS) {
      return { status: "rendering" };
    }
    return { status: "complete", outputUrl: "mock://sample" };
  }
}
