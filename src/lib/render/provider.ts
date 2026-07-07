import type { BuiltPrompt, DurationS, PresetId } from "@/lib/prompts/prompt-blocks";

export type ProviderJobStatus = "queued" | "rendering" | "complete" | "failed";

export interface CreateJobArgs {
  /** Signed URLs of the BLURRED photos. Originals must never reach a provider. */
  photoUrls: string[];
  preset: PresetId;
  durationS: DurationS;
  prompt: BuiltPrompt;
}

export interface ProviderStatus {
  status: ProviderJobStatus;
  /**
   * Where the finished MP4 can be fetched from. http(s) URLs are downloaded;
   * the special mock://sample URL resolves to the bundled sample file.
   */
  outputUrl?: string;
  error?: string;
}

export interface RenderProvider {
  readonly name: string;
  createJob(args: CreateJobArgs): Promise<string>;
  getStatus(providerJobId: string): Promise<ProviderStatus>;
}
