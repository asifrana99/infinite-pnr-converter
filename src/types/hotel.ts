export type HotelCity = "makkah" | "madinah";
export type HotelCategory = "economy" | "3-star" | "4-star" | "5-star" | "unconfirmed";
export type HotelAccess = "walking" | "walking-shuttle" | "shuttle-only";
export type HotelStatus = "active" | "closed" | "renovating";
/** Walking-time bands for the finder. 15-plus also holds every shuttle-only hotel. */
export type DistanceBand = "under-5" | "5-10" | "10-15" | "15-plus";

/** A distance exactly as a source published it. */
export interface PublishedDistance {
  value: number;
  /** Upper end of a range such as 550-600 m. */
  valueMax?: number;
  /** "min-walk" for "5 min walk" style listings. */
  unit: "m" | "km" | "min-walk";
  /** What the source measured to. */
  from: "haram" | "nabawi" | "gate";
  gateName?: string;
  measure: "straight-line" | "walking" | "unspecified";
  sourceName: string;
  sourceUrl?: string;
  /** YYYY-MM-DD. Only our own figures may come without one. */
  retrievedAt?: string;
}

export interface HotelShuttle {
  available: boolean;
  frequency?: string;
  hours?: string;
  free?: boolean;
  note?: string;
}

/** Self-hosted photo written by `npm run hotels:import-images`. */
export interface HotelImage {
  /** 960x600 WebP, e.g. /hotels/{slug}/cover.webp */
  file: string;
  /** 480x300 WebP */
  thumb: string;
  alt: string;
  credit: string;
  licence: string;
  /** The page the photo came from. */
  sourceUrl: string;
}

/** One hotel as staff enter it in data/hotels/hotels.csv. */
export interface Hotel {
  slug: string;
  name: string;
  nameAr?: string;
  city: HotelCity;
  /** Agency grouping used for filters. A hotel is in exactly one; "unconfirmed" until somebody gives a rating. */
  category: HotelCategory;
  /** As published; null if unclassified or unknown. */
  officialStars: 1 | 2 | 3 | 4 | 5 | null;
  starsSource?: string;
  /** Sources give different ratings; officialStars is the higher one. */
  starsDiffer?: true;
  area?: string;
  street?: string;
  addressNote?: string;
  lat?: number;
  lon?: number;
  /** Preferred first; empty when nobody has given a distance. */
  published: PublishedDistance[];
  /** Set by staff, never derived; left out when not known. */
  access?: HotelAccess;
  /** Only when a source states it. */
  walkMinutesPublished?: number;
  shuttle?: HotelShuttle;
  nearestGate?: string;
  /** Where the street, gate, shuttle and walking time come from. */
  detailsSource?: string;
  features?: string[];
  website?: string;
  status: HotelStatus;
}

/** Worked out at build time, never typed by staff. null = cannot be calculated. */
export interface HotelCalculated {
  /** To the reference point in src/lib/hotels/reference.ts. */
  straightLineMeters: number | null;
  /** Only when no source publishes a walking time; show as "est.". */
  estWalkMinutes: number | null;
  distanceBand: DistanceBand | null;
}

/** One entry of src/data/hotels.json (published hotels only; staff notes are never included). */
export interface PublicHotel extends Hotel, HotelCalculated {
  image?: HotelImage;
}
