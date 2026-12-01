import type { Itinerary } from "../../types/itinerary";

export interface JourneyGroup {
  /** "Outbound", "Return", "Journey 2"; undefined for a single journey. A display convenience only. */
  label?: string;
  segmentIndexes: number[];
}

const DAY_MS = 86_400_000;

/** Splits at stopovers (> 24 h) and at airport changes separated by more than a day. */
export function groupJourneys(it: Itinerary): JourneyGroup[] {
  if (!it.segments.length) return [];
  const groups: number[][] = [[0]];
  for (const c of it.connections) {
    const a = it.segments[c.fromIndex],
      b = it.segments[c.toIndex];
    let split = c.kind === "stopover";
    if (c.kind === "airport-change") {
      const gap =
        a.arrivalUtc && b.departureUtc
          ? Date.parse(b.departureUtc) - Date.parse(a.arrivalUtc)
          : Date.parse(b.departureDate) - Date.parse(a.arrivalDate ?? a.departureDate);
      split = gap > DAY_MS;
    }
    if (split) groups.push([c.toIndex]);
    else groups[groups.length - 1].push(c.toIndex);
  }
  if (groups.length === 1) return [{ segmentIndexes: groups[0] }];
  const first = it.segments[groups[0][0]],
    lastGroup = groups[groups.length - 1];
  const returnsHome = groups.length === 2 && it.segments[lastGroup[lastGroup.length - 1]].destination === first.origin;
  return groups.map((g, i) => ({
    label: returnsHome ? (i === 0 ? "Outbound" : "Return") : `Journey ${i + 1}`,
    segmentIndexes: g,
  }));
}
