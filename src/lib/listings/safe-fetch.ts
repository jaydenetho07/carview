import { isPublicHttpUrl } from "./url-guard";

const MAX_REDIRECTS = 5;
const DEFAULT_TIMEOUT_MS = 15000;

export interface SafeFetchResult {
  res: Response;
  /** Final URL after following (re-validated) redirects. */
  url: string;
}

/**
 * SSRF-safe fetch: follows redirects manually, re-validating every hop with
 * isPublicHttpUrl so a public URL cannot 302 the server onto an internal
 * target. Times out per request and caps redirect depth.
 */
export async function safeFetch(
  initialUrl: string,
  opts: { headers?: Record<string, string>; timeoutMs?: number } = {}
): Promise<SafeFetchResult> {
  let url = initialUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!isPublicHttpUrl(url)) {
      throw new Error("blocked non-public URL");
    }
    const res = await fetch(url, {
      headers: opts.headers,
      redirect: "manual",
      signal: AbortSignal.timeout(opts.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) return { res, url };
      await res.body?.cancel();
      url = new URL(location, url).toString();
      continue;
    }
    return { res, url };
  }
  throw new Error("too many redirects");
}

/**
 * Reads a response body into a Buffer, aborting once it exceeds maxBytes so
 * a malicious host cannot exhaust memory with a huge (or decompression-bomb)
 * body. Rejects up front on an oversized Content-Length.
 */
export async function readCapped(res: Response, maxBytes: number): Promise<Buffer> {
  const declared = res.headers.get("content-length");
  if (declared && Number(declared) > maxBytes) {
    throw new Error("response too large");
  }
  const reader = res.body?.getReader();
  if (!reader) return Buffer.alloc(0);

  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error("response too large");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
