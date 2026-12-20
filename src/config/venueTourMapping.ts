import { visitData } from "@/data/visit";

export const CAMPUS_TOUR_EMBED_URL =
  "https://walkinside.s3.ap-south-1.amazonaws.com/tce/index.html";

export const OFFICIAL_TCE_TOUR_URL =
  "https://www.tce.edu/360-tour/tour.html";

export const TOUR_PROVIDER_NAME = "WalkThru Tech";
export const TOUR_PROVIDER_URL = "https://walkthru.in/";

export type VenueTourType = "exact" | "nearby" | "campus" | "unavailable";

export interface VenueTourMapping {
  venueId: string;
  venueName: string;
  /** Direct verified scene URL — only populate after live verification */
  panoramaUrl?: string;
  /** Publicly documented scene identifier — never invent */
  sceneId?: string;
  /** Verified Google Maps destination URL */
  mapsUrl: string;
  tourType: VenueTourType;
  /** True only when an exact dedicated panorama has been directly verified */
  verified: boolean;
  /** Accurate user-facing label for the 360° action */
  tourActionLabel: string;
}

export function slugifyVenue(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Honest venue-to-tour mapping.
 * The official WalkInside/WalkThru TCE tour does not expose publicly documented
 * per-venue deep-link URLs or scene IDs, so all venues safely map to the real
 * campus-wide 360° tour (`tourType: "campus"`) without fabricating URLs.
 */
export function getVenueTourMapping(venueName: string): VenueTourMapping {
  return {
    venueId: slugifyVenue(venueName),
    venueName,
    mapsUrl: visitData.googleMapsUrl,
    tourType: "campus",
    verified: false,
    tourActionLabel: "Explore Campus Tour",
  };
}
