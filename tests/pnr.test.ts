// The original 11 Milestone-1 engine tests, ported from node:test to Vitest. Every case kept as-is.
import { describe, expect, test } from "vitest";
import { parsePnr } from "@/lib/pnr/parser";
import { buildItinerary } from "@/lib/pnr/itinerary";
import { localToUtc, utcToLocal } from "@/lib/aviation/timezones";
import type { GdsId } from "@/types/pnr";

const NOW = new Date("2026-11-06T00:00:00Z");
const run = (s: string, gds?: GdsId) => buildItinerary(parsePnr(s, { gds }), { now: NOW });

describe("original engine cases", () => {
  test("Amadeus: detects, rolls year, durations and layover", () => {
    const it = run("1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100  12OCT E 77W\n2  EK 003 K 12OCT 1 DXBLHR HK1  1520 1935");
    expect(it.gds.detected).toBe("amadeus");
    expect(it.segments[0].departureDate).toBe("2027-10-12");
    expect(it.segments[0].durationMinutes).toBe(180);
    expect(it.segments[1].durationMinutes).toBe(435);
    expect(it.connections[0].minutes).toBe(260);
    expect(it.segments[0].aircraftCode).toBe("77W");
    expect(it.segments[1].flightNumber).toBe("003");
  });

  test("Sabre: class attached, 12h times", () => {
    const it = run("1 EK 621K 12OCT M LHEDXB*HK1 900A 1100A\n2 EK 003K 12OCT M DXBLHR*HK1 320P 735P");
    expect(it.gds.detected).toBe("sabre");
    expect(it.segments[1].arrivalTime).toBe("19:35");
    expect(it.connections[0].minutes).toBe(260);
  });

  test("Galileo: dot after segment number", () => {
    expect(run("1. EK 621 K 12OCT LHEDXB HK1 0900 1100").gds.detected).toBe("galileo");
  });

  test("Worldspan: no weekday, 12h times", () => {
    expect(run("1 EK 621K 12OCT LHEDXB HK1 900A 1100A").gds.detected).toBe("worldspan");
  });

  test("Unmarked layout parses but GDS stays unknown (no false claim)", () => {
    const it = run("1 EK 621 K 12OCT LHEDXB HK1 0900 1100");
    expect(it.gds.detected).toBe("unknown");
    expect(it.segments.length).toBe(1);
  });

  test("Midnight arrival without date is rolled forward and flagged", () => {
    const s = run("1 EK 623 K 12OCT 1 LHEDXB HK1 2330 0230").segments[0];
    expect(s.arrivalDate).toBe("2027-10-13");
    expect(s.arrivalDateUncertain).toBe(true);
    expect(s.durationMinutes).toBe(240);
  });

  test("Explicit +1 offset is trusted", () => {
    const s = run("1 EK 623 K 12OCT 1 LHEDXB HK1 2330 0230 +1").segments[0];
    expect(s.arrivalDateSource).toBe("explicit");
    expect(s.arrivalDateUncertain).toBe(false);
  });

  test("DST: London clocks go forward 28 Mar 2027", () => {
    expect(new Date(localToUtc(2027, 3, 28, 2, 30, "Europe/London").ms).toISOString()).toBe("2027-03-28T01:30:00.000Z");
    expect(new Date(localToUtc(2027, 3, 27, 12, 0, "Europe/London").ms).toISOString()).toBe("2027-03-27T12:00:00.000Z");
    expect(localToUtc(2027, 3, 28, 1, 30, "Europe/London").exists).toBe(false);
    expect(utcToLocal(Date.UTC(2027, 2, 28, 1, 30), "Europe/London").hour).toBe(2);
  });

  test("Invalid / empty / manual mismatch keep input and report errors", () => {
    expect(parsePnr("").errors[0].code).toBe("EMPTY_INPUT");
    const bad = parsePnr("hello world");
    expect(bad.errors[0].code).toBe("NO_SEGMENTS");
    expect(bad.input).toBe("hello world");
    // Updated Dec 2026: a manual GDS choice no longer blocks conversion (never block on format);
    // a Sabre line forced as Amadeus converts and carries a MANUAL_GDS_MISMATCH warning instead.
    const forced = parsePnr("1 EK 621K 12OCT M LHEDXB*HK1 900A 1100A", { gds: "amadeus" });
    expect(forced.segments.length).toBe(1);
    expect(forced.warnings.map((w) => w.code)).toContain("MANUAL_GDS_MISMATCH");
    expect(parsePnr("1 EK 621 K 12XYZ 1 LHEDXB HK1 0900 1100").errors[0].code).toBe("INVALID_DATE");
    expect(run("1 EK 621 K 31FEB 1 LHEDXB HK1 0900 1100").errors[0].code).toBe("INVALID_DATE");
  });

  test("Unknown airport: no duration, warning, no crash", () => {
    const it = run("1 EK 621 K 12OCT 1 LHEXXX HK1 0900 1100");
    expect(it.segments[0].durationMinutes).toBeUndefined();
    expect(it.warnings.some((w) => w.code === "UNKNOWN_AIRPORT")).toBe(true);
  });

  test("Passenger and locator lines", () => {
    const p = parsePnr("1.ALI/MUHAMMAD MR\nAB12CD\n1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100");
    expect(p.passengers).toEqual(["ALI/MUHAMMAD MR"]);
    expect(p.recordLocator).toBe("AB12CD");
  });
});
