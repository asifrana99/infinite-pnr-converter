import type { GdsDetectionResult, GdsId, GdsParser, ParseIssue } from "../../types/pnr";

export type LayoutKind = GdsId | "generic";

/**
 * Decide the GDS from which layouts the segment lines matched.
 * Confidence is never "certain": a layout match is evidence, not proof.
 */
export function detectGds(
  kinds: LayoutKind[],
  parsers: Record<GdsId, GdsParser>,
  opts: { forced?: GdsParser; segmentCount: number },
): { gds: GdsDetectionResult; errors: ParseIssue[]; warnings: ParseIssue[] } {
  const errors: ParseIssue[] = [],
    warnings: ParseIssue[] = [];
  const unique = [...new Set(kinds)];
  let gds: GdsDetectionResult = { detected: "unknown", confidence: "none" };

  if (opts.forced) {
    gds = { detected: opts.forced.id, confidence: "manual", note: "Selected manually." };
    if (!opts.segmentCount)
      errors.push({ code: "MANUAL_GDS_MISMATCH", message: `No segments matched the ${opts.forced.label} layout.` });
  } else if (unique.length === 1 && unique[0] !== "generic") {
    const p = parsers[unique[0]];
    gds = { detected: p.id, confidence: "likely", note: `Detected from segment layout only (${p.support} support).` };
  } else if (unique.length === 1) {
    gds = {
      detected: "unknown",
      confidence: "none",
      note: "Segments were readable but carry no GDS-specific markers; choose the GDS manually if needed.",
    };
    warnings.push({ code: "GENERIC_FORMAT", message: "GDS could not be identified from this layout." });
  } else if (unique.length > 1) {
    gds = { detected: "mixed", confidence: "none", note: "Lines match different GDS layouts." };
    warnings.push({ code: "MIXED_FORMATS", message: "Segment lines match more than one GDS layout; check the input." });
  }
  return { gds, errors, warnings };
}
