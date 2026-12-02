import type { Passenger, PassengerType } from "../../types/pnr";

/**
 * Passenger name lines. Handles:
 *   Amadeus  `1.ALI/MUHAMMAD MR   2.KHAN/AYESHA MRS(CHD/05MAY18)`  and `(INFKHAN/BABY/12JAN26)`
 *   Sabre    `1.1ALI/MUHAMMAD MR  2.1KHAN/ZARA MISS*C05`  and infant lines `I/1.1KHAN/BABY`
 * Several passengers on one line are split. Nothing is masked here; masking is a display option.
 */
const PAX_START = /^\s*(?:I\/)?\d{1,2}\.\d{0,2}\s?[A-Z][A-Z'\- ]*\//;
const PAX_ITEM =
  /(?:^|\s)(I\/)?(\d{1,2})\.(?:\d{1,2})?\s?([A-Z][A-Z'\- ]*\/[A-Z][A-Z'\- ]*?)\s*(\([^)]*\))?\s*(\*[A-Z0-9]+)?(?=\s+(?:I\/)?\d{1,2}\.|\s*$)/g;
const TITLES = new Set(["MR", "MRS", "MS", "MISS", "MSTR", "DR", "PROF", "CHD", "INF"]);
const DOB = /^\d{2}[A-Z]{3}\d{2,4}$/;

export const isPassengerLine = (line: string) => PAX_START.test(line);

function splitName(name: string): Pick<Passenger, "surname" | "givenName" | "title"> {
  const [surname, rest = ""] = name.split("/");
  const words = rest.trim().split(/\s+/).filter(Boolean);
  const title = words.length > 1 && TITLES.has(words[words.length - 1]) ? words.pop() : undefined;
  return { surname: surname.trim() || undefined, givenName: words.join(" ") || undefined, title };
}

function infantFrom(annotation: string, adult: Passenger, line: number): Passenger | undefined {
  const inner = annotation.slice(1, -1).trim();
  if (!inner.startsWith("INF")) return undefined;
  const parts = inner
    .slice(3)
    .split("/")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length && DOB.test(parts[parts.length - 1])) parts.pop();
  const base = { type: "infant" as const, line, withAdult: adult.name, ref: adult.ref };
  if (parts.length >= 2) return { ...base, name: `${parts[0]}/${parts[1]}`, ...splitName(`${parts[0]}/${parts[1]}`) };
  if (parts.length === 1 && adult.surname)
    return { ...base, name: `${adult.surname}/${parts[0]}`, ...splitName(`${adult.surname}/${parts[0]}`) };
  return { ...base, name: "INFANT" };
}

/** Returns the passengers on this line, or null when it is not a passenger line. */
export function parsePassengerLine(line: string, lineNumber: number): Passenger[] | null {
  if (!isPassengerLine(line)) return null;
  const out: Passenger[] = [];
  for (const m of line.matchAll(PAX_ITEM)) {
    const [, infantPrefix, ref, rawName, annotation, marker] = m;
    const name = rawName.replace(/\s+/g, " ").trim();
    let type: PassengerType = "adult";
    if (infantPrefix || (marker && /^\*(?:INF|I\d)/.test(marker))) type = "infant";
    else if ((annotation && /^\(CHD|^\(CNN/.test(annotation)) || (marker && /^\*(?:C\d|CHD|CNN)/.test(marker)))
      type = "child";
    const pax: Passenger = { name, type, line: lineNumber, ref: Number(ref), ...splitName(name) };
    out.push(pax);
    if (annotation) {
      const inf = infantFrom(annotation, pax, lineNumber);
      if (inf) out.push(inf);
    }
  }
  return out.length ? out : null;
}
