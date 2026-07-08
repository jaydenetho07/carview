import type { DealerLead } from "./provider";

/** Big franchise marques run corporate marketing; independents buy video. */
const FRANCHISE_MARQUES = [
  "toyota",
  "ford",
  "holden",
  "mazda",
  "hyundai",
  "kia",
  "mitsubishi",
  "nissan",
  "honda",
  "subaru",
  "volkswagen",
  "mercedes",
  "bmw",
  "audi",
  "lexus",
  "isuzu",
  "suzuki",
  "mg ",
  "gwm",
  "ldv",
  "tesla",
  "peugeot",
  "renault",
  "citroen",
  "skoda",
  "volvo",
  "polestar",
  "porsche",
  "jaguar",
  "land rover",
  "jeep",
  "fiat",
  "alfa romeo",
  "genesis",
  "cupra",
  "lexus",
  "byd",
  "chery",
];

const USED_KEYWORDS = ["used", "second hand", "pre-owned", "preowned", "wholesale", "auto sales", "car sales", "motors"];

export interface ScoredLead extends DealerLead {
  score: number;
  scoreReasons: string[];
}

/**
 * Deterministic pitch score out of 100. Transparent factors, no magic:
 * independents with reachable contact details score highest because they
 * are the dealers most likely to need listing videos.
 */
export function scoreLead(lead: DealerLead): ScoredLead {
  const name = lead.name.toLowerCase();
  let score = 30;
  const reasons: string[] = [];

  const franchise = FRANCHISE_MARQUES.some((m) => name.includes(m));
  if (franchise) {
    score += 5;
    reasons.push("Franchise marque, likely has corporate marketing");
  } else {
    score += 30;
    reasons.push("Independent yard, strongest fit for listing videos");
  }

  if (USED_KEYWORDS.some((k) => name.includes(k))) {
    score += 15;
    reasons.push("Used-car focus, listings live and die on presentation");
  }

  if (lead.phone) {
    score += 10;
    reasons.push("Phone number on file, pitch them today");
  }
  if (lead.website) {
    score += 10;
    reasons.push("Has a website, established business");
  } else {
    score += 5;
    reasons.push("No website found, likely no video either");
  }

  return {
    ...lead,
    score: Math.max(0, Math.min(100, score)),
    scoreReasons: reasons,
  };
}
