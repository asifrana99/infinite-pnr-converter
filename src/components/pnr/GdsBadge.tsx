import type { GdsDetectionResult } from "@/types/pnr";
import { GDS_LABELS, GDS_SUPPORT } from "./gds";

/** Shows what the parser concluded about the GDS. Never says "certain". */
export function GdsBadge({ gds, hasFlights }: { gds?: GdsDetectionResult; hasFlights?: boolean }) {
  if (!gds) return null;
  const d = gds.detected;
  const known = d !== "unknown" && d !== "mixed";
  const text =
    gds.confidence === "manual"
      ? `${GDS_LABELS[d]} · selected manually`
      : known
        ? `${GDS_LABELS[d]} · likely`
        : d === "mixed"
          ? "Mixed layouts"
          : hasFlights
            ? "Format: not identified (converted anyway)"
            : "GDS not identified";
  const tone = known ? "border-brand/30 bg-brand-50 text-brand" : "border-orange-300 bg-orange-50 text-orange-900";
  return (
    <span
      title={gds.note}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${tone}`}
    >
      {text}
      {known && <span className="font-normal opacity-80">({GDS_SUPPORT[d]} support)</span>}
    </span>
  );
}
