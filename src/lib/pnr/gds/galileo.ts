import type { GdsParser } from "../../../types/pnr";
import { buildFromMatch, RE } from "../shared";

// 1. EK 621 K 12OCT LHEDXB HK1 0900 1100   (dot after segment number; optional weekday prefix like MO12OCT)
export const GALILEO_RE = new RegExp(
  String.raw`^\s*(?<seq>\d+)\.\s+${RE.airline}(?<flight>\d{1,4})\s+(?<cls>[A-Z])\s+(?:[A-Z]{2})?(?<date>\d{2}[A-Z]{3})\s+(?<origin>[A-Z]{3})(?<dest>[A-Z]{3})\s+${RE.status}\s+(?<dep>\d{3,4}[AP]?)\s+(?<arr>\d{3,4}[AP]?)${RE.offset}`,
);

export const galileo: GdsParser = {
  id: "galileo",
  label: "Galileo / Travelport",
  support: "experimental",
  parseLine: (l, n) => buildFromMatch(GALILEO_RE, l, n),
};
