import { extractImageUrls } from "./extract";
import type { ListingImportResult, ListingProvider } from "./provider";

/**
 * Env-gated provider using ScrapeNinja on RapidAPI. Renders JavaScript and
 * routes through anti-bot proxies, so it handles marketplace listing pages
 * (carsales, Gumtree, dealer stock) that the direct fetch cannot.
 */
export class ScrapeNinjaProvider implements ListingProvider {
  readonly name = "scrapeninja";

  async importListing(url: string): Promise<ListingImportResult> {
    const key = process.env.RAPIDAPI_KEY;
    if (!key) {
      throw new Error("RAPIDAPI_KEY is not set");
    }

    const res = await fetch("https://scrapeninja.p.rapidapi.com/scrape-js", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-RapidAPI-Key": key,
        "X-RapidAPI-Host": "scrapeninja.p.rapidapi.com",
      },
      body: JSON.stringify({ url }),
    });
    if (!res.ok) {
      throw new Error(`scrapeninja returned ${res.status}`);
    }
    const body = (await res.json()) as { body?: string; info?: { url?: string } };
    if (!body.body) {
      throw new Error("scrapeninja returned no page body");
    }
    return { photoUrls: extractImageUrls(body.body, body.info?.url ?? url) };
  }
}
