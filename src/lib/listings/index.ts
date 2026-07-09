import { DirectFetchProvider } from "./direct";
import { ScrapeNinjaProvider } from "./scrapeninja";
import type { ListingProvider } from "./provider";

/**
 * ScrapeNinja when a RapidAPI key is present (handles bot-protected
 * marketplaces), otherwise the zero-key direct page fetch.
 */
export function getListingProvider(): ListingProvider {
  if (process.env.RAPIDAPI_KEY) {
    return new ScrapeNinjaProvider();
  }
  return new DirectFetchProvider();
}

export type { ListingImportResult, ListingProvider } from "./provider";
