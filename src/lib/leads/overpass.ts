import type { DealerLead, LeadProvider, LeadSearchArgs } from "./provider";

/**
 * Zero-key provider built on OpenStreetMap: Nominatim geocodes the search
 * area, Overpass returns every car dealership tagged inside it. Free public
 * APIs with fair-use limits, so results are capped and requests identify
 * the app via User-Agent.
 */

const NOMINATIM = "https://nominatim.openstreetmap.org/search";
// Public Overpass mirrors, tried in order. Serverless egress IPs get rate
// limited quickly on any single host, so rolling over to the next keeps the
// search working when the primary returns 429 or is slow.
const OVERPASS_MIRRORS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];
const OVERPASS_TIMEOUT_MS = 12000;
// Max half-span of the search box in degrees (~28 km). A place like "Sydney"
// geocodes to a region ~100 km across; scanning all of it is slow and mostly
// returns the same metro dealers, so clamp to a radius around the centre.
const MAX_HALF_SPAN_DEG = 0.25;
const USER_AGENT = "Lapshot lead finder (support@lapshot.ai)";

interface OverpassElement {
  type: string;
  id: number;
  tags?: Record<string, string>;
}

async function geocode(query: string): Promise<
  { south: number; west: number; north: number; east: number } | null
> {
  const params = new URLSearchParams({
    q: `${query}, Australia`,
    format: "json",
    limit: "1",
  });
  const res = await fetch(`${NOMINATIM}?${params}`, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) return null;
  const results = (await res.json()) as { boundingbox?: string[] }[];
  const box = results[0]?.boundingbox;
  if (!box || box.length !== 4) return null;
  const south = Number(box[0]);
  const north = Number(box[1]);
  const west = Number(box[2]);
  const east = Number(box[3]);
  // Clamp an oversized region to a radius around its centre so Overpass
  // queries stay fast.
  const midLat = (south + north) / 2;
  const midLon = (west + east) / 2;
  const halfLat = Math.min(Math.abs(north - south) / 2, MAX_HALF_SPAN_DEG);
  const halfLon = Math.min(Math.abs(east - west) / 2, MAX_HALF_SPAN_DEG);
  return {
    south: midLat - halfLat,
    north: midLat + halfLat,
    west: midLon - halfLon,
    east: midLon + halfLon,
  };
}

export class OverpassProvider implements LeadProvider {
  readonly name = "overpass";

  async searchDealers({ query, limit }: LeadSearchArgs): Promise<DealerLead[]> {
    const box = await geocode(query);
    if (!box) return [];

    const bbox = `${box.south},${box.west},${box.north},${box.east}`;
    const overpassQuery = `
[out:json][timeout:25];
(
  node["shop"="car"](${bbox});
  way["shop"="car"](${bbox});
  node["shop"="car_repair"]["second_hand"="yes"](${bbox});
);
out tags ${Math.min(limit * 2, 100)};`;

    const body = await this.runOverpass(overpassQuery);

    const leads: DealerLead[] = [];
    for (const el of body.elements ?? []) {
      const tags = el.tags ?? {};
      if (!tags.name) continue;
      const street = [tags["addr:housenumber"], tags["addr:street"]]
        .filter(Boolean)
        .join(" ");
      leads.push({
        name: tags.name,
        address: street || null,
        suburb: tags["addr:suburb"] ?? tags["addr:city"] ?? null,
        state: tags["addr:state"] ?? null,
        postcode: tags["addr:postcode"] ?? null,
        phone: tags.phone ?? tags["contact:phone"] ?? null,
        website: tags.website ?? tags["contact:website"] ?? null,
        source: this.name,
        sourceRef: `${el.type}/${el.id}`,
      });
      if (leads.length >= limit) break;
    }
    return leads;
  }

  /**
   * Runs an Overpass query against all mirrors at once and returns the first
   * successful response, so latency is bounded to the fastest mirror rather
   * than the sum of slow ones. Throws only when every mirror fails, which the
   * route surfaces as a retry message.
   */
  private async runOverpass(
    query: string
  ): Promise<{ elements?: OverpassElement[] }> {
    const raceMirrors = () =>
      Promise.any(
        OVERPASS_MIRRORS.map(async (mirror) => {
          const res = await fetch(mirror, {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
              "User-Agent": USER_AGENT,
            },
            body: `data=${encodeURIComponent(query)}`,
            signal: AbortSignal.timeout(OVERPASS_TIMEOUT_MS),
          });
          if (!res.ok) {
            throw new Error(`overpass ${res.status}`);
          }
          return (await res.json()) as { elements?: OverpassElement[] };
        })
      );

    try {
      return await raceMirrors();
    } catch {
      // A momentary rate-limit burst can trip every mirror at once; one
      // short-backoff retry clears the common transient case.
      await new Promise((r) => setTimeout(r, 900));
      try {
        return await raceMirrors();
      } catch {
        throw new Error("all overpass mirrors failed");
      }
    }
  }
}
