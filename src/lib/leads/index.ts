import { GooglePlacesProvider } from "./google-places";
import { OverpassProvider } from "./overpass";
import type { LeadProvider } from "./provider";

/**
 * Provider selection mirrors the render pipeline: Google Places when a key
 * is present, otherwise the zero-key OpenStreetMap provider so the feature
 * works out of the box.
 */
export function getLeadProvider(): LeadProvider {
  if (process.env.GOOGLE_PLACES_API_KEY) {
    return new GooglePlacesProvider();
  }
  return new OverpassProvider();
}

export type { DealerLead, LeadProvider } from "./provider";
