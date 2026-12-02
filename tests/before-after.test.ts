// The "See the difference" example on the home page must match what the converter really produces.
import { expect, test } from "vitest";
import { convert } from "@/lib/pnr/engine";
import { DEFAULT_DISPLAY_OPTIONS } from "@/lib/display/options";
import { connectionText, segmentParts } from "@/lib/format/segmentParts";
import { CONNECTION, FLIGHTS, RAW } from "@/components/home/BeforeAfter";

test("before/after example matches the engine", () => {
  const it = convert(RAW.join("\n"), { now: new Date("2026-12-02T00:00:00Z") }).itinerary;
  const o = { ...DEFAULT_DISPLAY_OPTIONS, clock12h: true };
  expect(it.segments).toHaveLength(2);
  it.segments.forEach((s, i) => {
    const p = segmentParts(s, o);
    expect(FLIGHTS[i].title).toContain(p.airlineFlight);
    expect(FLIGHTS[i].route).toBe(`${p.from} ${p.dep} → ${p.to} ${p.arr} · ${p.duration}`);
  });
  expect(connectionText(it.connections[0], it, o)?.text).toBe(CONNECTION);
});
