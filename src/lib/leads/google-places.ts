import type { DealerLead, LeadProvider, LeadSearchArgs } from "./provider";

/**
 * Env-gated richer provider using the Google Places Text Search API.
 * Selected automatically when GOOGLE_PLACES_API_KEY is set.
 */
export class GooglePlacesProvider implements LeadProvider {
  readonly name = "google";

  async searchDealers({ query, limit }: LeadSearchArgs): Promise<DealerLead[]> {
    const key = process.env.GOOGLE_PLACES_API_KEY;
    if (!key) {
      throw new Error("GOOGLE_PLACES_API_KEY is not set");
    }

    const res = await fetch(
      "https://places.googleapis.com/v1/places:searchText",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": key,
          "X-Goog-FieldMask":
            "places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.websiteUri,places.addressComponents",
        },
        body: JSON.stringify({
          textQuery: `car dealership in ${query}, Australia`,
          maxResultCount: Math.min(limit, 20),
        }),
      }
    );
    if (!res.ok) {
      throw new Error(`lead search failed upstream (${res.status})`);
    }

    interface Place {
      id: string;
      displayName?: { text?: string };
      formattedAddress?: string;
      nationalPhoneNumber?: string;
      websiteUri?: string;
      addressComponents?: {
        types?: string[];
        shortText?: string;
        longText?: string;
      }[];
    }
    const body = (await res.json()) as { places?: Place[] };

    const componentOf = (place: Place, type: string) =>
      place.addressComponents?.find((c) => c.types?.includes(type));

    return (body.places ?? [])
      .filter((p) => p.displayName?.text)
      .slice(0, limit)
      .map((p) => ({
        name: p.displayName!.text!,
        address: p.formattedAddress ?? null,
        suburb: componentOf(p, "locality")?.longText ?? null,
        state: componentOf(p, "administrative_area_level_1")?.shortText ?? null,
        postcode: componentOf(p, "postal_code")?.longText ?? null,
        phone: p.nationalPhoneNumber ?? null,
        website: p.websiteUri ?? null,
        source: this.name,
        sourceRef: p.id,
      }));
  }
}
