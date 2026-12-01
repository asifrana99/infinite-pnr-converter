// Itinerary rules (build plan §8) and the date/time-zone cases from §15.
import { describe, expect, test } from "vitest";
import { parsePnr } from "@/lib/pnr/parser";
import { buildItinerary } from "@/lib/pnr/itinerary";
import { formatDuration, localToUtc } from "@/lib/aviation/timezones";

const NOW = new Date("2026-11-06T00:00:00Z");
const run = (s: string) => buildItinerary(parsePnr(s), { now: NOW });
const iso = (ms: number) => new Date(ms).toISOString();

describe("year inference", () => {
  test("December then January rolls into the next year", () => {
    const it = run("1  EK 621 K 20DEC 1 LHEDXB HK1  0900 1100\n2  EK 622 K 05JAN 1 DXBLHE HK1  0900 1300");
    expect(it.segments.map((s) => s.departureDate)).toEqual(["2026-12-20", "2027-01-05"]);
    expect(it.segments[1].durationMinutes).toBe(180);
  });
  test("29 FEB resolves to the next leap year", () => {
    expect(run("1  EK 621 K 29FEB 1 LHEDXB HK1  0900 1100").segments[0].departureDate).toBe("2028-02-29");
  });
});

describe("time zones and DST", () => {
  test("New York DST start (14 Mar 2027) and end (7 Nov 2027)", () => {
    const ny = "America/New_York";
    expect(localToUtc(2027, 3, 14, 2, 30, ny).exists).toBe(false);
    expect(iso(localToUtc(2027, 3, 13, 12, 0, ny).ms)).toBe("2027-03-13T17:00:00.000Z");
    expect(iso(localToUtc(2027, 3, 14, 12, 0, ny).ms)).toBe("2027-03-14T16:00:00.000Z");
    expect(iso(localToUtc(2027, 11, 6, 12, 0, ny).ms)).toBe("2027-11-06T16:00:00.000Z");
    expect(iso(localToUtc(2027, 11, 7, 12, 0, ny).ms)).toBe("2027-11-07T17:00:00.000Z");
  });
  test("London DST end (31 Oct 2027)", () => {
    expect(iso(localToUtc(2027, 10, 30, 12, 0, "Europe/London").ms)).toBe("2027-10-30T11:00:00.000Z");
    expect(iso(localToUtc(2027, 10, 31, 12, 0, "Europe/London").ms)).toBe("2027-10-31T12:00:00.000Z");
  });
  test("LHR-JFK duration changes when only New York has switched to summer time", () => {
    expect(run("1  BA 117 Y 13MAR 6 LHRJFK HK1  0830 1130").segments[0].durationMinutes).toBe(480);
    expect(run("1  BA 117 Y 15MAR 1 LHRJFK HK1  0830 1130").segments[0].durationMinutes).toBe(420);
  });
  test("LHR-JFK duration changes when only London has left summer time", () => {
    expect(run("1  BA 117 Y 30OCT 6 LHRJFK HK1  0830 1130").segments[0].durationMinutes).toBe(480);
    expect(run("1  BA 117 Y 01NOV 1 LHRJFK HK1  0830 1130").segments[0].durationMinutes).toBe(420);
  });
  test("arrival at exactly midnight rolls to the next day and is flagged", () => {
    const s = run("1  PK 300 Y 12OCT 2 LHEKHI HK1  2200 0000").segments[0];
    expect(s.arrivalDate).toBe("2027-10-13");
    expect(s.arrivalTime).toBe("00:00");
    expect(s.durationMinutes).toBe(120);
    expect(s.arrivalDateUncertain).toBe(true);
  });
  test("SYD-LAX arrives the same calendar day, earlier clock time: no roll, no flag", () => {
    const s = run("1  QF 11 Y 12OCT 2 SYDLAX HK1  1100 0640").segments[0];
    expect(s.arrivalDate).toBe("2027-10-12");
    expect(s.durationMinutes).toBe(820);
    expect(s.arrivalDateUncertain).toBe(false);
  });
  test("LAX-SYD with explicit +2 is trusted", () => {
    const s = run("1  QF 12 Y 12OCT 2 LAXSYD HK1  2140 0645+2").segments[0];
    expect(s.arrivalDate).toBe("2027-10-14");
    expect(s.durationMinutes).toBe(905);
    expect(s.arrivalDateSource).toBe("explicit");
  });
  test("LAX-SYD without an offset is rolled +2 and flagged", () => {
    const it = run("1  QF 12 Y 12OCT 2 LAXSYD HK1  2140 0645");
    expect(it.segments[0].arrivalDate).toBe("2027-10-14");
    expect(it.segments[0].arrivalDateUncertain).toBe(true);
    expect(it.warnings.find((w) => w.code === "ARRIVAL_DATE_ASSUMED")?.message).toMatch(/\+2 day/);
  });
  test("formatDuration", () => {
    expect(formatDuration(180)).toBe("3h 00m");
    expect(formatDuration(45)).toBe("45m");
  });
});

describe("layovers", () => {
  test("normal connection", () => {
    const c = run("1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100\n2  EK 003 K 12OCT 1 DXBLHR HK1  1520 1935")
      .connections[0];
    expect(c).toMatchObject({ kind: "connection", minutes: 260, overnight: false, airportCode: "DXB" });
  });
  test("overnight connection", () => {
    const c = run("1  EK 623 K 12OCT 1 LHEDXB HK1  2000 2200\n2  EK 001 K 13OCT 2 DXBLHR HK1  0230 0630")
      .connections[0];
    expect(c).toMatchObject({ kind: "connection", minutes: 270, overnight: true });
  });
  test("impossible connection", () => {
    const c = run("1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100\n2  EK 003 K 12OCT 1 DXBLHR HK1  1030 1500")
      .connections[0];
    expect(c.kind).toBe("impossible");
    expect(c.minutes).toBeUndefined();
  });
  test("short connection is a note, never a compliance claim", () => {
    const c = run("1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100\n2  EK 003 K 12OCT 1 DXBLHR HK1  1130 1600")
      .connections[0];
    expect(c.minutes).toBe(30);
    expect(c.notes.join(" ")).toMatch(/not checked/);
  });
  test("airport change", () => {
    const c = run("1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100\n2  EY 011 K 12OCT 1 AUHLHR HK1  1520 1935")
      .connections[0];
    expect(c.kind).toBe("airport-change");
  });
  test("stopover longer than 24 hours", () => {
    const c = run("1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100\n2  EK 003 K 15OCT 5 DXBLHR HK1  1520 1935")
      .connections[0];
    expect(c.kind).toBe("stopover");
    expect(c.minutes).toBeGreaterThan(24 * 60);
  });
});
