/**
 * Booking class letter -> cabin. This is the common industry convention only:
 * each airline maps its own letters, so the UI must label it "typical, varies by airline".
 */
export type Cabin = "first" | "business" | "premium-economy" | "economy";

export const CABIN_LABELS: Record<Cabin, string> = {
  first: "First",
  business: "Business",
  "premium-economy": "Premium Economy",
  economy: "Economy",
};

export const CLASS_TO_CABIN: Readonly<Record<string, Cabin>> = {
  F: "first",
  A: "first",
  J: "business",
  C: "business",
  D: "business",
  I: "business",
  Z: "business",
  W: "premium-economy",
  P: "premium-economy",
  Y: "economy",
  B: "economy",
  M: "economy",
  H: "economy",
  K: "economy",
  L: "economy",
  Q: "economy",
  T: "economy",
  V: "economy",
  S: "economy",
  N: "economy",
  O: "economy",
  G: "economy",
  U: "economy",
  E: "economy",
  R: "economy",
  X: "economy",
};

export const CABIN_DISCLAIMER = "Typical cabin for this booking class; varies by airline.";

/** Typical cabin for a booking class letter, or undefined when the letter has no common meaning. */
export function typicalCabin(bookingClass?: string): Cabin | undefined {
  return bookingClass ? CLASS_TO_CABIN[bookingClass.toUpperCase()] : undefined;
}
