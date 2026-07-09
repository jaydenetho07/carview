export interface ListingImportResult {
  /** Ordered candidate photo URLs, most gallery-representative first. */
  photoUrls: string[];
}

export interface ListingProvider {
  readonly name: string;
  /** Fetches the listing page and returns candidate car-photo URLs. */
  importListing(url: string): Promise<ListingImportResult>;
}
