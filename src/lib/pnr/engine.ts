import type { Itinerary } from "../../types/itinerary";
import type { GdsId, ParseResult } from "../../types/pnr";
import { parsePnr } from "./parser";
import { buildItinerary } from "./itinerary";
import { applyCorrections, type Corrections } from "./corrections";

/**
 * Single entry point for the converter UI. Loaded with a dynamic import() so the parser and the
 * ~170 KB (gzip) airport dataset stay out of the initial page bundle. Runs entirely in the browser.
 */
export function convert(
  input: string,
  opts: { gds?: GdsId; corrections?: Corrections; now?: Date } = {},
): { parsed: ParseResult; itinerary: Itinerary } {
  const parsed = parsePnr(input, { gds: opts.gds });
  const itinerary = buildItinerary(applyCorrections(parsed, opts.corrections ?? {}), { now: opts.now });
  return { parsed, itinerary };
}
