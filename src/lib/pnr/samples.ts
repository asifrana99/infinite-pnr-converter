import type { GdsId } from "../../types/pnr";

/**
 * Synthetic sample PNRs (invented names and booking references) for the "Try a sample" buttons.
 * Dates carry no year, like real GDS screens: they resolve to the next occurrence.
 */
export const SAMPLE_PNRS: Record<GdsId, { label: string; description: string; text: string }> = {
  amadeus: {
    label: "Amadeus",
    description: "Lahore – Dubai – London return",
    text: [
      "RP/LHEPK2100/LHEPK2100            AA/SU  01DEC26/1012Z   7XK2QA",
      "  1.ALI/MUHAMMAD MR   2.ALI/AYESHA MRS",
      "  3  EK 623 Y 12MAR 5 LHEDXB HK2  0450 0715  12MAR E 77W",
      "  4  EK 001 Y 12MAR 5 DXBLHR HK2  0855 1300  12MAR E 388",
      "  5  EK 004 Y 26MAR 5 LHRDXB HK2  2145 0840+1 E 388",
      "  6  EK 622 Y 27MAR 6 DXBLHE HK2  1015 1415  27MAR E 77W",
    ].join("\n"),
  },
  sabre: {
    label: "Sabre",
    description: "Karachi – Jeddah, Madinah – Karachi (Umrah)",
    text: [
      "QB7MNP",
      " 1.1KHAN/BILAL MR  2.1KHAN/SANA MRS  3.1KHAN/ZARA MISS*C08",
      " 1 SV 705Y 15FEB S KHIJED*HK3   430A  745A /DCSV /E",
      " 2 ARNK",
      " 3 SV 702Y 01MAR S MEDKHI*HK3   200P  845P /DCSV /E",
    ].join("\n"),
  },
  galileo: {
    label: "Galileo",
    description: "Islamabad – Doha – New York",
    text: [
      " 1.1RAZA/AHMED MR",
      " 1. QR 633 Y 18APR ISBDOH HK1 0350 0555 O*",
      " 2. QR 701 Y 18APR DOHJFK HK1 0820 1505 O*",
    ].join("\n"),
  },
  worldspan: {
    label: "Worldspan",
    description: "Lahore – Istanbul – Manchester",
    text: [
      "1.1HUSSAIN/FATIMA MS",
      "1 TK 715Y 20MAY LHEIST HK1 650A 1135A",
      "2 TK1993Y 20MAY ISTMAN HK1 135P 335P",
    ].join("\n"),
  },
};
