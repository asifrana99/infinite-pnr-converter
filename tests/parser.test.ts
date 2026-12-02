// Milestone 1 parser extensions (build plan §7).
import { describe, expect, test } from "vitest";
import { normalizeLine, parsePnr } from "@/lib/pnr/parser";
import { buildItinerary } from "@/lib/pnr/itinerary";
import type { GdsId } from "@/types/pnr";

const NOW = new Date("2026-11-06T00:00:00Z");
const run = (s: string, gds?: GdsId) => buildItinerary(parsePnr(s, { gds }), { now: NOW });

describe("arrival day offsets", () => {
  test("Amadeus #1 is read as +1", () => {
    const p = parsePnr("1  EK 623 K 12OCT 1 LHEDXB HK1  2330 0230#1");
    expect(p.gds.detected).toBe("amadeus");
    expect(p.segments[0].arrDayOffset).toBe(1);
  });
  test("Galileo #1 and +1 attached without a space", () => {
    expect(parsePnr("1. EK 623 K 12OCT LHEDXB HK1 2330 0230#1").segments[0].arrDayOffset).toBe(1);
    expect(parsePnr("1. EK 623 K 12OCT LHEDXB HK1 2330 0230+1").segments[0].arrDayOffset).toBe(1);
  });
  test("Sabre -1 (arrives the calendar day before, crossing the date line east-bound)", () => {
    const it = run("1 QF 99Y 13OCT W SYDLAX*HK1 1230A 815P-1");
    expect(it.gds.detected).toBe("sabre");
    const s = it.segments[0];
    expect(s.arrivalDate).toBe("2027-10-12");
    expect(s.arrivalDateSource).toBe("explicit");
    expect(s.arrivalDateUncertain).toBe(false);
    expect(s.durationMinutes).toBe(825);
  });
});

describe("input clean-up", () => {
  test("lowercase input", () => {
    const it = run("1  ek 621 k 12oct 1 lhedxb hk1  0900 1100");
    expect(it.gds.detected).toBe("amadeus");
    expect(it.segments[0].durationMinutes).toBe(180);
  });
  test("tabs between fields", () => {
    const it = run("1\tEK 621 K\t12OCT 1 LHEDXB HK1\t0900 1100");
    expect(it.gds.detected).toBe("amadeus");
    expect(it.segments.length).toBe(1);
  });
  test("Windows CRLF and old-Mac CR line endings", () => {
    const crlf =
      "1.ALI/MUHAMMAD MR\r\n1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100\r\n2  EK 003 K 12OCT 1 DXBLHR HK1  1520 1935\r\n";
    const p = parsePnr(crlf);
    expect(p.segments.length).toBe(2);
    expect(p.passengers).toEqual(["ALI/MUHAMMAD MR"]);
    expect(p.input).toBe(crlf);
    expect(parsePnr(crlf.replace(/\r\n/g, "\r")).segments.length).toBe(2);
  });
  test("leading dashes, bullets and numbering variations", () => {
    for (const l of [
      "- 1 EK 621K 12OCT M LHEDXB*HK1 900A 1100A",
      "-1 EK 621K 12OCT M LHEDXB*HK1 900A 1100A",
      "> 1 EK 621K 12OCT M LHEDXB*HK1 900A 1100A",
      "1) EK 621K 12OCT M LHEDXB*HK1 900A 1100A",
      "1- EK 621K 12OCT M LHEDXB*HK1 900A 1100A",
      "01 EK 621K 12OCT M LHEDXB*HK1 900A 1100A",
    ]) {
      const p = parsePnr(l);
      expect(p.errors, l).toEqual([]);
      expect(p.gds.detected, l).toBe("sabre");
    }
    expect(normalizeLine("1) ek 621k")).toBe("1 EK 621K");
    expect(normalizeLine("1. EK 621")).toBe("1. EK 621"); // Galileo dot is kept
  });
  test("wrapped segment line is joined with its continuation", () => {
    const p = parsePnr("1 EK 621K 12OCT M LHEDXB*HK1\n   900A 1100A /DCEK /E\n2 EK 003K 12OCT M DXBLHR*HK1 320P 735P");
    expect(p.errors).toEqual([]);
    expect(p.segments.length).toBe(2);
    expect(p.segments[0].continuationLines).toEqual([2]);
    expect(p.segments[0].lineNumber).toBe(1);
    expect(p.segments[1].lineNumber).toBe(3);
  });
  test("a flight line that stays incomplete is still reported, input preserved", () => {
    const input = "1 9P 841Q 12OCT M LHEKHI*HK1\nTHANK YOU";
    const p = parsePnr(input);
    expect(p.errors.map((e) => e.code)).toEqual(["UNSUPPORTED_SEGMENT_LINE"]);
    expect(p.errors[0].line).toBe(1);
    expect(p.input).toBe(input);
  });
});

describe("flight and airline codes", () => {
  test("4-digit flight numbers", () => {
    expect(parsePnr("1  PK 8301 Y 12OCT 1 LHEKHI HK1  0900 1045").segments[0].flightNumber).toBe("8301");
    expect(parsePnr("1 EK 2112Y 12OCT M LHEDXB*HK1 900A 1100A").segments[0].flightNumber).toBe("2112");
  });
  test("airline codes with a digit: 9P, G9, 3U", () => {
    const p = parsePnr(
      "1 9P 8421Y 12OCT M LHEKHI*HK1 900A 1045A\n2 G9 541Y 13OCT T KHIDXB*HK1 1100A 100P\n3 3U 8888Y 14OCT W DXBLHE*HK1 200P 600P",
    );
    expect(p.errors).toEqual([]);
    expect(p.segments.map((s) => `${s.airlineCode} ${s.flightNumber}`)).toEqual(["9P 8421", "G9 541", "3U 8888"]);
  });
  test("an airline not in the dataset warns but still converts", () => {
    const it = run("1 Q0 8421Y 12OCT M LHEKHI*HK1 900A 1045A");
    expect(it.segments[0].durationMinutes).toBe(105);
    expect(it.segments[0].airlineName).toBeUndefined();
    expect(it.warnings.some((w) => w.code === "UNKNOWN_AIRLINE")).toBe(true);
  });
  test("9P now resolves to Fly Jinnah (curated)", () => {
    const it = run("1 9P 8421Y 12OCT M LHEKHI*HK1 900A 1045A");
    expect(it.segments[0].airlineName).toBe("Fly Jinnah");
    expect(it.warnings.some((w) => w.code === "UNKNOWN_AIRLINE")).toBe(false);
  });
  test("codeshare * markers", () => {
    const a = parsePnr("1  *QR 4567 Y 12OCT 1 LHEDOH HK1  0300 0500").segments[0];
    expect(a.codeshare).toBe(true);
    expect(a.airlineCode).toBe("QR");
    const s = parsePnr("1 QR*4567Y 12OCT M LHEDOH*HK1 300A 500A").segments[0];
    expect(s.codeshare).toBe(true);
    expect(s.flightNumber).toBe("4567");
    expect(parsePnr("1 EK 621K 12OCT M LHEDXB*HK1 900A 1100A").segments[0].codeshare).toBeUndefined();
  });
  test("OPERATED BY on its own line and at the end of a segment line", () => {
    const p = parsePnr(
      "1  EK 2112 Y 12OCT 1 LHEDXB HK1  0900 1100\n     OPERATED BY PAKISTAN INTERNATIONAL AIRLINES\n2 EK 2113Y 13OCT T DXBLHE*HK1 900A 100P /OPERATED BY PK",
    );
    expect(p.segments[0].operatedBy).toBe("PAKISTAN INTERNATIONAL AIRLINES");
    expect(p.segments[1].operatedBy).toBe("PK");
    expect(p.segments[1].aircraftCode).toBeUndefined();
    const it = buildItinerary(p, { now: NOW });
    expect(it.segments[0].operatedBy).toBe("PAKISTAN INTERNATIONAL AIRLINES");
  });
});

describe("statuses, seats, surface and passive segments", () => {
  test("seat counts with 2 digits and a space after the status", () => {
    expect(parsePnr("1  EK 621 K 12OCT 1 LHEDXB HK10 0900 1100").segments[0].seats).toBe(10);
    const s = parsePnr("1 EK 621K 12OCT M LHEDXB*HK 2 900A 1100A").segments[0];
    expect(s.status).toBe("HK");
    expect(s.seats).toBe(2);
  });
  test("unknown status code is kept as-is and marked unknown, not guessed", () => {
    const s = run("1  EK 621 K 12OCT 1 LHEDXB ZZ1  0900 1100").segments[0];
    expect(s.status).toBe("ZZ");
    expect(s.statusFamily).toBe("unknown");
  });
  test("status families: confirmed, waitlisted, cancelled", () => {
    const it = run(
      "1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100\n2  EK 003 K 12OCT 1 DXBLHR HL1  1520 1935\n3  EK 004 K 20OCT 3 LHRDXB UN1  2110 0805+1",
    );
    expect(it.segments.map((s) => s.statusFamily)).toEqual(["confirmed", "waitlisted", "cancelled"]);
  });
  test("ARNK surface segment is skipped with a note and flagged on the connection", () => {
    const it = run("1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100\n2  ARNK\n3  QR 007 K 13OCT 3 DOHLHR HK1  0800 1300");
    expect(it.errors).toEqual([]);
    expect(it.segments.length).toBe(2);
    expect(it.gds.detected).toBe("amadeus");
    expect(it.notes.map((n) => n.kind)).toEqual(["surface-segment"]);
    expect(it.notes[0].line).toBe(2);
    expect(it.connections[0].surfaceSegment).toBe(true);
    expect(it.connections[0].kind).toBe("airport-change");
  });
  test("GK passive segment is flagged as not live", () => {
    const it = run("1  EK 621 K 12OCT 1 LHEDXB GK1  0900 1100");
    expect(it.segments[0].passive).toBe(true);
    expect(it.segments[0].statusFamily).toBe("passive");
    expect(it.segments[0].notes.join(" ")).toMatch(/not a live/);
    expect(it.notes.some((n) => n.kind === "passive-segment")).toBe(true);
  });
});

describe("terminals and baggage (only when printed)", () => {
  test("terminal lines attach to the segment above", () => {
    const p = parsePnr(
      "1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100\n   DEPART: TERMINAL M  ARRIVE: TERMINAL 3\n2  EK 003 K 12OCT 1 DXBLHR HK1  1520 1935\n   DEPARTURE TERMINAL 3\n   ARR-TERMINAL 3",
    );
    expect(p.errors).toEqual([]);
    expect([p.segments[0].departureTerminal, p.segments[0].arrivalTerminal]).toEqual(["M", "3"]);
    expect([p.segments[1].departureTerminal, p.segments[1].arrivalTerminal]).toEqual(["3", "3"]);
  });
  test("no terminal in the input means no terminal in the output", () => {
    const s = run("1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100").segments[0];
    expect(s.departureTerminal).toBeUndefined();
    expect(s.arrivalTerminal).toBeUndefined();
    expect(s.baggage).toBeUndefined();
  });
  test("baggage: following line, city-pair match, standalone value, Sabre 01P", () => {
    const p = parsePnr(
      [
        "1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100",
        "BAGGAGE: 2PC",
        "2  EK 003 K 12OCT 1 DXBLHR HK1  1520 1935",
        "3  EK 004 K 20OCT 3 LHRDXB HK1  2110 0805+1",
        "23K",
        "BAG ALLOWANCE -DXBLHR-30K/EK",
      ].join("\n"),
    );
    expect(p.errors).toEqual([]);
    expect(p.segments.map((s) => s.baggage)).toEqual(["2PC", "30K", "23K"]);
    expect(parsePnr("1 EK 621K 12OCT M LHEDXB*HK1 900A 1100A\nBAG ALLOWANCE -LHEDXB-01P/EK").segments[0].baggage).toBe(
      "1PC",
    );
  });
  test("baggage before any flight applies to the whole booking", () => {
    const p = parsePnr("BAGGAGE 1PC\n1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100");
    expect(p.baggage).toBe("1PC");
    expect(p.segments[0].baggage).toBeUndefined();
  });
});

describe("passengers and locator", () => {
  test("Amadeus: several passengers on one line, child and infant markers", () => {
    const p = parsePnr(
      "1.ALI/MUHAMMAD MR   2.KHAN/AYESHA MRS(CHD/05MAY18)\n3.ALI/FATIMA MRS(INFALI/ZAINAB/12JAN26)\n1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100",
    );
    expect(p.passengers).toEqual(["ALI/MUHAMMAD MR", "KHAN/AYESHA MRS", "ALI/FATIMA MRS", "ALI/ZAINAB"]);
    expect(p.passengerDetails.map((x) => x.type)).toEqual(["adult", "child", "adult", "infant"]);
    expect(p.passengerDetails[3].withAdult).toBe("ALI/FATIMA MRS");
    expect(p.passengerDetails[0]).toMatchObject({ surname: "ALI", givenName: "MUHAMMAD", title: "MR", line: 1 });
  });
  test("Amadeus infant with given name only takes the adult's surname", () => {
    const p = parsePnr("1.ALI/FATIMA MRS(INFZAINAB/12JAN26)\n1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100");
    expect(p.passengers).toEqual(["ALI/FATIMA MRS", "ALI/ZAINAB"]);
  });
  test("Sabre: 1.1 numbering, *C05 child, I/ infant line", () => {
    const p = parsePnr(
      "1.1ALI/MUHAMMAD MR  2.1KHAN/ZARA MISS*C05\nI/1.1ALI/BABY\n1 EK 621K 12OCT M LHEDXB*HK3 900A 1100A",
    );
    expect(p.passengers).toEqual(["ALI/MUHAMMAD MR", "KHAN/ZARA MISS", "ALI/BABY"]);
    expect(p.passengerDetails.map((x) => x.type)).toEqual(["adult", "child", "infant"]);
    expect(p.segments.length).toBe(1);
  });
  test("full Amadeus paste with header and remark lines: locator from RP line, no false errors", () => {
    const p = parsePnr(
      [
        "RP/LHEPK2100/LHEPK2100            AA/SU  12OCT26/0900Z   XY7Z9Q",
        "  1.ALI/MUHAMMAD MR   2.ALI/AYESHA MRS",
        "  3  EK 621 K 12OCT 1 LHEDXB HK2  0900 1100  12OCT E 77W",
        "  4  EK 003 K 12OCT 1 DXBLHR HK2  1520 1935  12OCT E 388",
        "  5 AP LHE 0423-1234567 - INFINITE JOURNEY - A",
        "  6 TK OK01OCT/LHEPK2100",
        "  7 SSR DOCS EK HK1 P/PK/XX0000009/PK/01JAN80/M/01JAN30/ALI/MUHAMMAD/P1",
      ].join("\n"),
    );
    expect(p.errors).toEqual([]);
    expect(p.recordLocator).toBe("XY7Z9Q");
    expect(p.passengers.length).toBe(2);
    expect(p.segments.length).toBe(2);
    expect(p.segments[1].aircraftCode).toBe("388");
    expect(p.gds).toMatchObject({ detected: "amadeus", confidence: "likely" });
  });
});

describe("GDS detection", () => {
  test("mixed layouts are reported, never resolved by guessing", () => {
    const p = parsePnr("1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100\n2 EK 003K 12OCT M DXBLHR*HK1 320P 735P");
    expect(p.gds.detected).toBe("mixed");
    expect(p.gds.confidence).toBe("none");
    expect(p.warnings.some((w) => w.code === "MIXED_FORMATS")).toBe(true);
  });
  test("manual selection is reported as manual, never certain", () => {
    const p = parsePnr("1 EK 621K 12OCT M LHEDXB*HK1 900A 1100A", { gds: "sabre" });
    expect(p.gds).toMatchObject({ detected: "sabre", confidence: "manual" });
  });
  test("manual selection that contradicts the layout warns but still converts", () => {
    const p = parsePnr("1. EK 621 K 12OCT LHEDXB HK1 0900 1100", { gds: "worldspan" });
    expect(p.segments.length).toBe(1);
    expect(p.gds).toMatchObject({ detected: "worldspan", confidence: "manual" });
    expect(p.warnings.map((w) => w.code)).toContain("MANUAL_GDS_MISMATCH");
    expect(p.errors).toEqual([]);
  });
  test("input over 20,000 characters is refused but kept", () => {
    const big = "X".repeat(20_001);
    const p = parsePnr(big);
    expect(p.errors[0].code).toBe("INPUT_TOO_LARGE");
    expect(p.input).toBe(big);
  });
});
