import { extractImageUrls } from "./extract";
import type { ListingImportResult, ListingProvider } from "./provider";
import { readCapped, safeFetch } from "./safe-fetch";

const MAX_HTML_BYTES = 6 * 1024 * 1024;

/**
 * Zero-key provider: fetches the listing page directly with a browser-like
 * User-Agent and extracts photos from the returned HTML. Works for dealer
 * sites and marketplaces that serve their gallery in the initial HTML;
 * bot-protected or JS-only pages need the ScrapeNinja provider. Uses the
 * SSRF-safe fetcher so redirects cannot reach internal hosts.
 */
export class DirectFetchProvider implements ListingProvider {
  readonly name = "direct";

  async importListing(url: string): Promise<ListingImportResult> {
    const { res, url: finalUrl } = await safeFetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) {
      await res.body?.cancel();
      throw new Error(`listing page returned ${res.status}`);
    }
    const html = (await readCapped(res, MAX_HTML_BYTES)).toString("utf8");
    return { photoUrls: extractImageUrls(html, finalUrl) };
  }
}
