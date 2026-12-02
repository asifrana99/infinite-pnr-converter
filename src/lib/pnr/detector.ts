import type { GdsDetectionResult, GdsId, GdsParser, ParseIssue } from "../../types/pnr";

export type GdsScores = Record<GdsId, number>;
export const emptyScores = (): GdsScores => ({ amadeus: 0, sabre: 0, galileo: 0, worldspan: 0 });

/** Points needed before a GDS is named. A single matching flight line (2 points) is enough. */
const MIN_EVIDENCE = 2;

const NAMES: Record<GdsId, string> = {
  amadeus: "Amadeus",
  sabre: "Sabre",
  galileo: "Galileo / Travelport",
  worldspan: "Worldspan",
};

/**
 * Decide the GDS from scored evidence (flight lines matching a GDS layout, and tell-tale lines such as
 * the Amadeus RP/ header, Sabre section headers or Galileo FONE-/TKTG- lines). It never blocks conversion:
 * with weak or conflicting evidence the flights are still converted and the format is "not identified".
 * Confidence is never "certain".
 */
export function detectGds(
  scores: GdsScores,
  parsers: Record<GdsId, GdsParser>,
  opts: { forced?: GdsParser; segmentCount: number },
): { gds: GdsDetectionResult; errors: ParseIssue[]; warnings: ParseIssue[] } {
  const errors: ParseIssue[] = [],
    warnings: ParseIssue[] = [];
  const ranked = (Object.keys(scores) as GdsId[]).sort((a, b) => scores[b] - scores[a]);
  const [top, second] = ranked;

  if (opts.forced) {
    const gds: GdsDetectionResult = { detected: opts.forced.id, confidence: "manual", note: "Selected manually." };
    const other = ranked.find((g) => g !== opts.forced!.id);
    if (opts.segmentCount && scores[opts.forced.id] === 0 && other && scores[other] >= MIN_EVIDENCE)
      warnings.push({
        code: "MANUAL_GDS_MISMATCH",
        message: `The flight lines look like ${NAMES[other]}, not ${opts.forced.label}. They were converted anyway.`,
      });
    return { gds, errors, warnings };
  }

  if (scores[top] >= MIN_EVIDENCE && scores[top] === scores[second])
    return {
      gds: { detected: "mixed", confidence: "none", note: "Lines match different GDS layouts." },
      errors,
      warnings: [
        {
          code: "MIXED_FORMATS",
          message: "Lines look like more than one GDS; check the input. Flights were converted anyway.",
        },
      ],
    };

  if (scores[top] >= MIN_EVIDENCE) {
    const p = parsers[top];
    return {
      gds: { detected: p.id, confidence: "likely", note: `Recognised from the PNR layout (${p.support} support).` },
      errors,
      warnings,
    };
  }

  if (opts.segmentCount)
    warnings.push({ code: "GENERIC_FORMAT", message: "Format not identified; the flights were converted anyway." });
  return {
    gds: {
      detected: "unknown",
      confidence: "none",
      note: opts.segmentCount
        ? "No GDS-specific markers found; converted anyway. Choose the GDS manually if needed."
        : undefined,
    },
    errors,
    warnings,
  };
}
