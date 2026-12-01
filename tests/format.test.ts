// Output formatting (build plan §9, §15): text layouts, connections, journeys, masking, corrections, samples.
import { describe, expect, test } from "vitest";
import { convert } from "@/lib/pnr/engine";
import { SAMPLE_PNRS } from "@/lib/pnr/samples";
import { validateCorrection } from "@/lib/pnr/corrections";
import { DEFAULT_DISPLAY_OPTIONS, LAYOUTS, parseDisplayOptions, type DisplayOptions } from "@/lib/display/options";
import { DEFAULT_AGENCY, agencyProfileSchema, parseAgencyProfile } from "@/lib/agency/profile";
import { formatItineraryText, itineraryFileName } from "@/lib/format/itineraryText";
import { segmentLines, segmentParts } from "@/lib/format/segmentParts";
import { groupJourneys } from "@/lib/format/journeys";
import { passengerDisplayName } from "@/lib/format/passengers";
import { formatDate, formatLongDuration, formatTime } from "@/lib/format/dates";
import type { GdsId } from "@/types/pnr";

const NOW = new Date("2026-11-06T00:00:00Z");
const EK = "1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100\n2  EK 003 K 12OCT 1 DXBLHR HK1  1520 1935";
const opts = (o: Partial<DisplayOptions> = {}): DisplayOptions => ({ ...DEFAULT_DISPLAY_OPTIONS, ...o });
const body = (text: string) => text.split("\n").slice(3, -3).join("\n"); // drop header (name, title, blank) + footer

describe("text layouts", () => {
  test("two lines matches the plan's §9 example exactly", () => {
    const { itinerary } = convert(EK, { now: NOW });
    expect(body(formatItineraryText(itinerary, opts({ cabin: "off", status: false }), DEFAULT_AGENCY))).toBe(
      [
        "Emirates EK 621 · Tue 12 Oct 2027",
        "Lahore (LHE) 09:00 → Dubai (DXB) 11:00 · 3h 00m",
        "Connection in Dubai: 4h 20m",
        "Emirates EK 003 · Tue 12 Oct 2027",
        "Dubai (DXB) 15:20 → London (LHR) 19:35 · 7h 15m",
      ].join("\n"),
    );
  });
  test("every layout renders both flights, and the defaults add cabin and status", () => {
    const { itinerary } = convert(EK, { now: NOW });
    for (const l of LAYOUTS) {
      const t = formatItineraryText(itinerary, opts({ layout: l.id }), DEFAULT_AGENCY);
      expect(t, l.id).toContain("EK 621");
      expect(t, l.id).toContain("EK 003");
      expect(t, l.id).toContain("Economy (K)");
      expect(t, l.id).toContain("Confirmed (HK)");
    }
  });
  test("each line layout has its own shape", () => {
    const s = convert(EK, { now: NOW }).itinerary.segments[0];
    const p = segmentParts(s, opts({ cabin: "off", status: false }));
    expect(segmentLines(p, "two-lines-reordered")).toEqual([
      "Tue 12 Oct 2027 · Lahore (LHE) 09:00 → Dubai (DXB) 11:00",
      "Emirates EK 621 · 3h 00m",
    ]);
    expect(segmentLines(p, "three-lines")).toEqual([
      "Emirates EK 621 · Tue 12 Oct 2027",
      "Depart: Lahore (LHE) 09:00",
      "Arrive: Dubai (DXB) 11:00 · 3h 00m",
    ]);
    expect(segmentLines(p, "three-lines-reordered")).toEqual([
      "Tue 12 Oct 2027 · Lahore → Dubai",
      "LHE 09:00 → DXB 11:00 · 3h 00m",
      "Emirates EK 621",
    ]);
  });
  test("table layout is aligned with a header row", () => {
    const t = formatItineraryText(convert(EK, { now: NOW }).itinerary, opts({ layout: "table" }), DEFAULT_AGENCY);
    const lines = t.split("\n");
    const h = lines.findIndex((l) => /^Flight\s+Date/.test(l));
    expect(lines[h]).toMatch(/^Flight\s+Date\s+From\s+Depart\s+To\s+Arrive\s+Duration\s+Cabin\s+Status$/);
    expect(lines[h + 1]).toMatch(/^-+(\s+-+)+$/);
    expect(lines[h + 2].indexOf("Tue 12 Oct 2027")).toBe(lines[h].indexOf("Date"));
  });
  test("options: 12-hour clock, time zone label, airline name off, +1 marker, assumed arrival", () => {
    const s = convert("1  EK 623 K 12OCT 1 LHEDXB HK1  2330 0230", { now: NOW }).itinerary.segments[0];
    const p = segmentParts(
      s,
      opts({ clock12h: true, timeZone: true, airlineName: false, cabin: "off", status: false }),
    );
    expect(segmentLines(p, "two-lines")).toEqual([
      "EK 623 · Tue 12 Oct 2027",
      "Lahore (LHE) 11:30 PM GMT+5 → Dubai (DXB) 2:30 AM GMT+4 +1 (arrival date assumed) · 4h 00m",
    ]);
  });
  test("extras only when parsed and switched on", () => {
    const it = convert("1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100  12OCT E 77W\n  OPERATED BY FLYDUBAI\nBAGGAGE 2PC", {
      now: NOW,
    }).itinerary;
    expect(segmentParts(it.segments[0], opts()).extras).toEqual(["Operated by FLYDUBAI", "Baggage 2PC"]);
    expect(segmentParts(it.segments[0], opts({ aircraft: true, operatedBy: false, baggage: false })).extras).toEqual([
      "Aircraft 77W",
    ]);
  });
  test("header, passengers, client note and agency footer", () => {
    const it = convert(`AB12CD\n1.ALI/MUHAMMAD MR  2.ALI/AYESHA MRS\n${EK}`, { now: NOW }).itinerary;
    const t = formatItineraryText(it, opts(), { ...DEFAULT_AGENCY, note: "Please arrive 3 hours early." });
    expect(t.split("\n").slice(0, 4)).toEqual([
      "INFINITE JOURNEY",
      "Flight itinerary",
      "Booking reference: AB12CD",
      "Passengers: Mr Muhammad Ali, Mrs Ayesha Ali",
    ]);
    expect(t).toContain("Note: Please arrive 3 hours early.");
    expect(t).toContain("Infinite Journey · 03111 147 247 · infinitejourney.com.pk");
    expect(t.endsWith("Verify flight details with the airline or issuing agency before travel.")).toBe(true);
    expect(itineraryFileName(it, "txt")).toBe("Itinerary_AB12CD.txt");
  });
  test("transit time off hides connections but never hides an airport change", () => {
    const it = convert("1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100\n2  EY 011 K 12OCT 1 AUHLHR HK1  1520 1935", {
      now: NOW,
    }).itinerary;
    const t = formatItineraryText(it, opts({ transitTime: false }), DEFAULT_AGENCY);
    expect(t).toContain("Change of airport: arrive DXB, next flight departs AUH");
  });
});

describe("helpers", () => {
  test("dates and durations", () => {
    expect(formatDate("2028-02-29")).toBe("Tue 29 Feb 2028");
    expect(formatTime("00:05", true)).toBe("12:05 AM");
    expect(formatTime("12:30", true)).toBe("12:30 PM");
    expect(formatLongDuration(260)).toBe("4h 20m");
    expect(formatLongDuration(3 * 1440 + 120)).toBe("3 days 2h");
  });
  test("passenger names, masking, child/infant", () => {
    const p = convert("1.ALI/MUHAMMAD MR(INFALI/ZAINAB/12JAN26)  2.KHAN/SARA MISS(CHD/01JAN19)\n" + EK, { now: NOW })
      .itinerary.passengerDetails;
    expect(p.map((x) => passengerDisplayName(x))).toEqual([
      "Mr Muhammad Ali",
      "Zainab Ali (infant)",
      "Miss Sara Khan (child)",
    ]);
    expect(passengerDisplayName(p[0], { mask: true })).toBe("Mr M***** A**");
  });
  test("stored options and profiles fall back to defaults on bad data", () => {
    expect(parseDisplayOptions({ layout: "nope", clock12h: "yes", duration: false })).toEqual({
      ...DEFAULT_DISPLAY_OPTIONS,
      duration: false,
    });
    expect(parseDisplayOptions(null)).toEqual(DEFAULT_DISPLAY_OPTIONS);
    expect(parseAgencyProfile({ name: 5 })).toEqual(DEFAULT_AGENCY);
    expect(agencyProfileSchema.safeParse({ ...DEFAULT_AGENCY, phone: "call me" }).success).toBe(false);
    expect(agencyProfileSchema.safeParse({ ...DEFAULT_AGENCY, website: "https://www.example.com.pk/" }).success).toBe(
      true,
    );
    expect(
      agencyProfileSchema.safeParse({ ...DEFAULT_AGENCY, logoDataUrl: "data:image/svg+xml;base64,PHN2Zz4=" }).success,
    ).toBe(false);
  });
});

describe("journeys", () => {
  test("return trip splits into Outbound and Return at the stopover", () => {
    const it = convert(SAMPLE_PNRS.amadeus.text, { now: NOW }).itinerary;
    expect(groupJourneys(it)).toEqual([
      { label: "Outbound", segmentIndexes: [0, 1] },
      { label: "Return", segmentIndexes: [2, 3] },
    ]);
  });
  test("a single journey has no label", () => {
    expect(groupJourneys(convert(EK, { now: NOW }).itinerary)).toEqual([{ segmentIndexes: [0, 1] }]);
  });
});

describe("agent corrections", () => {
  test("setting the arrival day removes the 'assumed' flag and recalculates", () => {
    const line = "1 EK 623 K 12OCT 1 LHEDXB HK1 2330 0230";
    const before = convert(line, { now: NOW }).itinerary.segments[0];
    expect(before.arrivalDateUncertain).toBe(true);
    const after = convert(line, { now: NOW, corrections: { [before.sourceKey]: { arrDayOffset: 1 } } }).itinerary;
    expect(after.segments[0]).toMatchObject({
      arrivalDateUncertain: false,
      arrivalDateSource: "explicit",
      corrected: ["arrDayOffset"],
    });
    expect(after.warnings.some((w) => w.code === "ARRIVAL_DATE_ASSUMED")).toBe(false);
  });
  test("correcting an airport and a time recalculates duration and connection", () => {
    const first = convert(EK, { now: NOW }).itinerary.segments[1];
    const it = convert(EK, {
      now: NOW,
      corrections: { [first.sourceKey]: { destination: "MAN", depTime: "15:50" } },
    }).itinerary;
    expect(it.segments[1].destinationAirport?.city).toBe("Manchester");
    expect(it.segments[1].durationMinutes).toBe(405);
    expect(it.connections[0].minutes).toBe(290);
    expect(it.segments[1].corrected).toEqual(["destination", "depTime"]);
  });
  test("invalid corrections are reported and ignored", () => {
    expect(validateCorrection({ origin: "LH", depTime: "25:00", arrDayOffset: 7 })).toEqual({
      origin: "Use a 3-letter airport code.",
      depTime: "Use 24-hour time, e.g. 09:30.",
      arrDayOffset: "Arrival day must be between -1 and +3.",
    });
    const s = convert(EK, { now: NOW }).itinerary.segments[0];
    const it = convert(EK, { now: NOW, corrections: { [s.sourceKey]: { origin: "lh", arrTime: "99:99" } } }).itinerary;
    expect(it.segments[0]).toMatchObject({ origin: "LHE", arrivalTime: "11:00", corrected: [] });
  });
});

describe("sample PNRs (Milestone 3 done criteria)", () => {
  test.each(Object.entries(SAMPLE_PNRS) as [GdsId, (typeof SAMPLE_PNRS)[GdsId]][])(
    "%s sample converts cleanly and is detected as its GDS",
    (gds, sample) => {
      const { itinerary } = convert(sample.text);
      expect(itinerary.errors).toEqual([]);
      expect(itinerary.warnings).toEqual([]);
      expect(itinerary.gds).toMatchObject({ detected: gds, confidence: "likely" });
      expect(itinerary.passengerDetails.length).toBeGreaterThan(0);
      for (const s of itinerary.segments) {
        expect(s.airlineName, s.sourceKey).toBeTruthy();
        expect(s.originAirport && s.destinationAirport, s.sourceKey).toBeTruthy();
        expect(s.durationMinutes, s.sourceKey).toBeGreaterThan(60);
      }
    },
  );
  test("Sabre sample: ARNK is noted, child marked, airport change flagged as surface travel", () => {
    const it = convert(SAMPLE_PNRS.sabre.text).itinerary;
    expect(it.notes.map((n) => n.kind)).toEqual(["surface-segment"]);
    expect(it.passengerDetails.map((p) => p.type)).toEqual(["adult", "adult", "child"]);
    expect(formatItineraryText(it, DEFAULT_DISPLAY_OPTIONS, DEFAULT_AGENCY)).toContain(
      "Change of airport: arrive JED, next flight departs MED (surface travel, not a flight)",
    );
    expect(it.recordLocator).toBe("QB7MNP");
  });
});
