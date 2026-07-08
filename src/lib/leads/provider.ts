/** A dealership surfaced by a lead search. */
export interface DealerLead {
  name: string;
  address: string | null;
  suburb: string | null;
  state: string | null;
  postcode: string | null;
  phone: string | null;
  website: string | null;
  /** Provider id, e.g. "overpass" or "google". */
  source: string;
  /** Stable id within the provider, used for dedupe per user. */
  sourceRef: string;
}

export interface LeadSearchArgs {
  /** Free-text place: suburb, postcode or town. Australia-first. */
  query: string;
  limit: number;
}

export interface LeadProvider {
  readonly name: string;
  searchDealers(args: LeadSearchArgs): Promise<DealerLead[]>;
}
