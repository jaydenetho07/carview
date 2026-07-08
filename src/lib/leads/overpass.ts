import type { DealerLead, LeadProvider, LeadSearchArgs } from "./provider";

/**
 * Zero-key provider built on OpenStreetMap: Nominatim geocodes the search
 * area, Overpass returns every car dealership tagged inside it. Free public
 * APIs with fair-use limits, so results are capped and requests identify
 * the app via User-Agent.
 */

const NOMINATIM = "https://nominatim.openstreetmap.org/search";
const OVERPASS = "https://overpass-api.de/api/interpreter";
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
  });
  if (!res.ok) return null;
  const results = (await res.json()) as { boundingbox?: string[] }[];
  const box = results[0]?.boundingbox;
  if (!box || box.length !== 4) return null;
  return {
    south: Number(box[0]),
    north: Number(box[1]),
    west: Number(box[2]),
    east: Number(box[3]),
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

    const res = await fetch(OVERPASS, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": USER_AGENT,
      },
      body: `data=${encodeURIComponent(overpassQuery)}`,
    });
    if (!res.ok) {
      throw new Error(`lead search failed upstream (${res.status})`);
    }
    const body = (await res.json()) as { elements?: OverpassElement[] };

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
}
