import type { GdsDetection, GdsId } from "@/types/pnr";

export const GDS_LABELS: Record<GdsDetection, string> = {
  amadeus: "Amadeus",
  sabre: "Sabre",
  galileo: "Galileo / Travelport",
  worldspan: "Worldspan",
  unknown: "Unknown",
  mixed: "Mixed",
};
/** Mirrors the parser's honest support levels (see SUPPORT.md). */
export const GDS_SUPPORT: Record<GdsId, "basic" | "experimental"> = {
  amadeus: "basic",
  sabre: "basic",
  galileo: "experimental",
  worldspan: "experimental",
};
export const GDS_IDS: GdsId[] = ["amadeus", "sabre", "galileo", "worldspan"];
