import type { GdsParser } from "../../../types/pnr";
import { buildFromMatch, RE } from "../shared";

// 1 EK 621K 12OCT M LHEDXB*HK1 900A 1100A   (class attached to flight, weekday LETTER, 12h times)
export const SABRE_RE = new RegExp(
  String.raw`^\s*(?<seq>\d+)\s+${RE.airline}(?<flight>\d{1,4})(?<cls>[A-Z])\s+(?<date>\d{2}[A-Z]{3})\s+(?<dow>[A-Z])\s+(?<origin>[A-Z]{3})\s*(?<dest>[A-Z]{3})\s*\*?${RE.status}\s+(?<dep>\d{3,4}[AP])\s+(?<arr>\d{3,4}[AP])${RE.offset}`,
);

export const sabre: GdsParser = {
  id: "sabre",
  label: "Sabre",
  support: "basic",
  parseLine: (l, n) => buildFromMatch(SABRE_RE, l, n),
};
