import type { GdsParser } from "../../../types/pnr";
import { buildFromMatch, RE } from "../shared";

// 1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100  12OCT E 77W   (class separate, weekday DIGIT, 24h times)
// Also: +1 / -1 / #1 after the arrival time, codeshare `*`, airline codes with a digit (9P, G9).
export const AMADEUS_RE = new RegExp(
  String.raw`^\s*(?<seq>\d+)\s+${RE.airline}(?<flight>\d{1,4}[A-Z]?)\s+(?<cls>[A-Z])\s+(?<date>\d{2}[A-Z]{3})\s+(?<dow>\d)\s+(?<origin>[A-Z]{3})(?<dest>[A-Z]{3})\s+${RE.status}\s+(?<dep>\d{4})\s+(?<arr>\d{4})${RE.offset}`,
);

export const amadeus: GdsParser = {
  id: "amadeus",
  label: "Amadeus",
  support: "basic",
  parseLine: (l, n) => buildFromMatch(AMADEUS_RE, l, n),
};
