// Full-PNR fixtures (all passenger, ticket, passport and phone data is invented).
// Covers: the real Amadeus layout that used to fail, Amadeus variants, Sabre/Galileo/Worldspan full PNRs,
// a leak test for travel-document data across every output, and a junk-input fuzz test.
import fs from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, test } from "vitest";
import { renderToBuffer } from "@react-pdf/renderer";
import { extractText, getDocumentProxy } from "unpdf";
import { convert } from "@/lib/pnr/engine";
import { DEFAULT_DISPLAY_OPTIONS, LAYOUTS, type DisplayOptions } from "@/lib/display/options";
import { DEFAULT_AGENCY } from "@/lib/agency/profile";
import { formatItineraryText } from "@/lib/format/itineraryText";
import { whatsappMessage } from "@/lib/format/whatsapp";
import { travellerCounts, ticketLabels } from "@/lib/format/tickets";
import { ItineraryPdf } from "@/components/pdf/ItineraryPdf";
import { registerPdfFonts } from "@/lib/pdf/fonts";
import type { GdsDetection } from "@/types/pnr";

const NOW = new Date("2026-12-02T00:00:00Z");
const read = (f: string) => fs.readFileSync(path.join("tests/fixtures", f), "utf8");
const run = (f: string) => convert(read(f), { now: NOW }).itinerary;
const flights = (f: string) =>
  run(f).segments.map(
    (s) =>
      `${s.airlineCode} ${s.flightNumber} ${s.origin}-${s.destination} ${s.departureDate} ${s.departureTime}-${s.arrivalTime} ${s.arrivalDate}`,
  );

describe("real Amadeus PNR (was: 'GDS not identified', no itinerary)", () => {
  const it = run("amadeus-real-1.txt");
  test("4 flights in order with the printed dates and times", () => {
    expect(flights("amadeus-real-1.txt")).toEqual([
      "QR 629 LHE-DOH 2026-12-15 03:25-05:35 2026-12-15",
      "QR 001 DOH-LHR 2026-12-15 07:55-12:35 2026-12-15",
      "QR 004 LHR-DOH 2026-12-28 14:15-23:50 2026-12-28",
      "QR 628 DOH-LHE 2026-12-29 01:50-07:35 2026-12-29",
    ]);
    expect(it.segments.every((s) => s.airlineName === "Qatar Airways")).toBe(true);
    expect(it.segments.every((s) => s.arrivalDateSource === "explicit" && !s.arrivalDateUncertain)).toBe(true);
    expect(it.segments.map((s) => s.durationMinutes)).toEqual([250, 460, 395, 225]);
  });
  test("recognised as Amadeus, no errors or warnings, header and element lines ignored", () => {
    expect(it.gds).toMatchObject({ detected: "amadeus", confidence: "likely" });
    expect(it.errors).toEqual([]);
    expect(it.warnings).toEqual([]);
    expect(it.recordLocator).toBe("TST9AB");
  });
  test("3 passengers: 2 adults and 1 infant", () => {
    expect(it.passengerDetails.map((p) => [p.name, p.type])).toEqual([
      ["DOE/AHMED MR", "adult"],
      ["DOE/SARA MRS", "adult"],
      ["DOE/ZAYN", "infant"],
    ]);
    expect(travellerCounts(it.passengerDetails)).toBe("2 adults, 1 infant");
  });
  test("ticket number found; fare only shown when switched on", () => {
    expect(it.tickets.map((t) => t.number)).toEqual(["157-0000000001"]);
    expect(ticketLabels(it, DEFAULT_DISPLAY_OPTIONS)).toEqual(["157-0000000001"]);
    expect(ticketLabels(it, { ...DEFAULT_DISPLAY_OPTIONS, fare: true })).toEqual(["157-0000000001 · Fare PKR 285,000"]);
    expect(ticketLabels(it, { ...DEFAULT_DISPLAY_OPTIONS, tickets: false })).toEqual([]);
    const text = formatItineraryText(it, DEFAULT_DISPLAY_OPTIONS, DEFAULT_AGENCY);
    expect(text).toContain("E-ticket: 157-0000000001");
    expect(text).not.toContain("285");
  });
  test("passport line is hidden, with a note", () => {
    expect(it.notes.map((n) => n.kind)).toContain("documents-hidden");
  });
});

const CASES: {
  file: string;
  gds: GdsDetection;
  flights: string[];
  counts: string;
  tickets?: string[];
  notes?: string[];
  warnings?: string[];
}[] = [
  {
    file: "pnr/amadeus-joined-route.txt",
    gds: "amadeus",
    flights: ["EK 601 KHI-DXB 2027-01-10 04:30-05:45 2027-01-10", "EK 602 DXB-KHI 2027-01-17 21:55-01:45 2027-01-18"],
    counts: "1 adult",
    notes: ["documents-hidden"],
  },
  {
    file: "pnr/amadeus-no-arrival-dates.txt",
    gds: "amadeus",
    flights: ["PK 785 ISB-MAN 2027-02-05 11:00-15:30 2027-02-05", "PK 702 MAN-ISB 2027-02-20 18:30-08:00 2027-02-21"],
    counts: "1 adult",
    warnings: ["ARRIVAL_DATE_ASSUMED"],
  },
  {
    file: "pnr/amadeus-return-child.txt",
    gds: "amadeus",
    flights: ["EK 623 LHE-DXB 2027-03-12 04:50-07:15 2027-03-12", "EK 622 DXB-LHE 2027-03-26 10:15-14:15 2027-03-26"],
    counts: "2 adults, 1 child",
    tickets: ["176-0000000011 (Omar Fake)", "176-0000000012 (Noor Fake)", "176-0000000013 (Ali Fake (child))"],
    notes: ["documents-hidden"],
  },
  {
    file: "pnr/amadeus-multi-city.txt",
    gds: "amadeus",
    flights: [
      "TK 709 KHI-IST 2027-04-02 06:45-11:40 2027-04-02",
      "TK 1979 IST-LHR 2027-04-06 08:20-10:10 2027-04-06",
      "BA 259 LHR-LHE 2027-04-15 20:30-09:20 2027-04-16",
    ],
    counts: "1 adult, 1 infant",
    tickets: ["235-0000000021 (Zaid Demo)", "235-0000000022 (Zoya Demo (infant))"],
  },
  {
    file: "pnr/amadeus-overnight.txt",
    gds: "amadeus",
    flights: [
      "QR 615 LHE-DOH 2026-12-20 23:30-01:45 2026-12-21",
      "QR 017 DOH-DUB 2026-12-21 08:15-13:25 2026-12-21",
      "QR 018 DUB-DOH 2027-01-03 15:00-00:05 2027-01-04",
      "QR 610 DOH-LHE 2027-01-04 02:15-08:15 2027-01-04",
    ],
    counts: "1 adult",
  },
  {
    file: "pnr/amadeus-arnk-open.txt",
    gds: "amadeus",
    flights: ["SV 705 KHI-JED 2027-02-15 04:30-07:45 2027-02-15", "SV 702 MED-KHI 2027-03-01 14:00-20:45 2027-03-01"],
    counts: "2 adults",
    notes: ["surface-segment", "open-segment", "non-air-segment"],
  },
  {
    file: "pnr/amadeus-messy.txt",
    gds: "amadeus",
    flights: ["QR 629 LHE-DOH 2026-12-15 03:25-05:35 2026-12-15", "QR 001 DOH-LHR 2026-12-15 07:55-12:35 2026-12-15"],
    counts: "1 adult",
  },
  {
    file: "pnr/amadeus-segments-only.txt",
    gds: "amadeus",
    flights: ["QR 629 LHE-DOH 2026-12-15 03:25-05:35 2026-12-15", "QR 001 DOH-LHR 2026-12-15 07:55-12:35 2026-12-15"],
    counts: "",
  },
  {
    file: "pnr/sabre-full.txt",
    gds: "sabre",
    flights: ["EK 623 LHE-DXB 2026-12-15 04:50-07:15 2026-12-15", "EK 001 DXB-LHR 2026-12-15 08:55-13:00 2026-12-15"],
    counts: "2 adults, 1 child",
    notes: ["documents-hidden"],
  },
  {
    file: "pnr/galileo-full.txt",
    gds: "galileo",
    flights: ["QR 629 LHE-DOH 2026-12-15 03:25-05:35 2026-12-15", "QR 1 DOH-LHR 2026-12-15 07:55-12:35 2026-12-15"],
    counts: "2 adults",
    notes: ["documents-hidden"],
  },
  {
    file: "pnr/worldspan-full.txt",
    gds: "worldspan",
    flights: ["TK 715 LHE-IST 2027-05-20 06:50-11:35 2027-05-20", "TK 1993 IST-MAN 2027-05-20 13:35-15:35 2027-05-20"],
    counts: "1 adult",
  },
];

describe("PNR variants and other GDS", () => {
  test.each(CASES)("$file", (c) => {
    const it = run(c.file);
    expect(flights(c.file)).toEqual(c.flights);
    expect(it.gds.detected).toBe(c.gds);
    expect(it.errors).toEqual([]);
    expect(it.warnings.map((w) => w.code)).toEqual(c.warnings ?? []);
    expect(travellerCounts(it.passengerDetails)).toBe(c.counts);
    expect(it.notes.map((n) => n.kind)).toEqual(c.notes ?? []);
    if (c.tickets) expect(ticketLabels(it, DEFAULT_DISPLAY_OPTIONS)).toEqual(c.tickets);
  });

  test("one unreadable flight line is reported with its line number; the others still convert", () => {
    const input = read("amadeus-real-1.txt").replace(
      "QR 004 Y 28DEC 1 LHR-DOH HK2       1415 2350",
      "QR 004 Y 28DEC 1 LHR-DOH HK2",
    );
    const it = convert(input, { now: NOW }).itinerary;
    expect(it.segments.map((s) => s.flightNumber)).toEqual(["629", "001", "628"]);
    expect(it.errors).toEqual([expect.objectContaining({ code: "UNSUPPORTED_SEGMENT_LINE", line: 5 })]);
  });

  test("a format without GDS markers still converts and says so", () => {
    const it = convert("1 QR 629 Y 15DEC LHE-DOH HK1 0325 0535", { now: NOW }).itinerary;
    expect(it.segments.length).toBe(1);
    expect(it.gds.detected).toBe("unknown");
    expect(it.warnings.map((w) => w.code)).toEqual(["GENERIC_FORMAT"]);
  });

  test("route separators: joined, hyphen, slash, space", () => {
    for (const route of ["LHEDOH", "LHE-DOH", "LHE/DOH", "LHE DOH"]) {
      const it = convert(`1  QR 629 Y 15DEC 2 ${route} HK1  0325 0535`, { now: NOW }).itinerary;
      expect(
        it.segments.map((s) => `${s.origin}-${s.destination}`),
        route,
      ).toEqual(["LHE-DOH"]);
    }
  });

  test("12-hour times with noon/midnight suffixes", () => {
    const it = convert("1 QR 629Y 15DEC LHEDOH HK1 1200N 200P", { now: NOW }).itinerary;
    expect([it.segments[0].departureTime, it.segments[0].arrivalTime]).toEqual(["12:00", "14:00"]);
  });

  test("aircraft, meal, terminals and airline locator on the flight line", () => {
    const it = convert(
      "1  EK 623 Y 15DEC 2 LHEDXB HK1  0450 0715  15DEC  E  0 77W  MEAL B  DEP TERMINAL M ARR TERMINAL 3",
      {
        now: NOW,
      },
    ).itinerary;
    expect(it.segments[0]).toMatchObject({
      aircraftCode: "77W",
      meal: "B",
      departureTerminal: "M",
      arrivalTerminal: "3",
    });
  });
});

// ---- No passport / document data anywhere in the output --------------------------------------------

const ALL_FIXTURES = ["amadeus-real-1.txt", ...fs.readdirSync("tests/fixtures/pnr").map((f) => `pnr/${f}`)];
/** Patterns that only occur in the DOCS/FOID/contact lines of the fixtures. */
const SENSITIVE = [/XX\d{7}/, /\bDOCS\b/, /SSRDOCS/, /P\/PAK\//, /CTCM/, /923000000000/, /01JAN80|01FEB81|02MAR82/];
const ALL_ON: DisplayOptions = {
  ...DEFAULT_DISPLAY_OPTIONS,
  aircraft: true,
  timeZone: true,
  tickets: true,
  fare: true,
};

beforeAll(() => registerPdfFonts((f) => path.resolve("public/fonts", f)));

describe("travel-document data never leaks", () => {
  test.each(ALL_FIXTURES)("%s: itinerary, text (all layouts), WhatsApp and PDF", async (file) => {
    const raw = read(file);
    const it = convert(raw, { now: NOW }).itinerary;
    const outputs = [
      JSON.stringify(it),
      ...LAYOUTS.map((l) => formatItineraryText(it, { ...ALL_ON, layout: l.id }, DEFAULT_AGENCY)),
      whatsappMessage(it, ALL_ON, DEFAULT_AGENCY),
    ];
    const pdf = await renderToBuffer(<ItineraryPdf itinerary={it} options={ALL_ON} agency={DEFAULT_AGENCY} />);
    const { text } = await extractText(await getDocumentProxy(new Uint8Array(pdf)), { mergePages: true });
    outputs.push(String(text));
    const fixtureHasDocs = SENSITIVE.some((re) => re.test(raw.toUpperCase()));
    for (const out of outputs) for (const re of SENSITIVE) expect(out, `${file}: ${re}`).not.toMatch(re);
    if (fixtureHasDocs) expect(it.notes.map((n) => n.kind)).toContain("documents-hidden");
  });
});

// ---- Junk input never throws -------------------------------------------------------------------------

function prng(seed: number) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
}

describe("robustness", () => {
  test("random junk, shuffled PNR fragments and edge cases never throw", () => {
    const rand = prng(42);
    const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)];
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 /-*.+#:()\t\n\r";
    const fragments = ALL_FIXTURES.flatMap((f) => read(f).split(/\r?\n/));
    const inputs: string[] = [
      "1",
      "1 ",
      "ARNK",
      "RP/",
      "1 QR",
      "1 QR 629",
      "1 QR 629 Y 32DEC 2 LHEDOH HK1 2500 9999",
      "1 QR 629 Y 15XXX 2 LHEDOH HK1 0325 0535",
      "FA PAX 157-",
      "1.DOE/",
      "1.(INF",
      "\u0000\u0001\u0002",
      "🙂✈️ PNR",
      "X".repeat(20_000),
    ];
    for (let i = 0; i < 300; i++)
      inputs.push(Array.from({ length: 1 + Math.floor(rand() * 400) }, () => pick([...chars])).join(""));
    for (let i = 0; i < 300; i++)
      inputs.push(
        Array.from({ length: 1 + Math.floor(rand() * 12) }, () => {
          const l = pick(fragments);
          const cut = Math.floor(rand() * (l.length + 1));
          return rand() < 0.5 ? l.slice(0, cut) : l.slice(cut);
        }).join("\n"),
      );
    for (const input of inputs) {
      expect(
        () => {
          const it = convert(input, { now: NOW }).itinerary;
          formatItineraryText(it, ALL_ON, DEFAULT_AGENCY);
          whatsappMessage(it, ALL_ON, DEFAULT_AGENCY);
        },
        JSON.stringify(input.slice(0, 80)),
      ).not.toThrow();
    }
  });
});

describe("text altered by copy-paste (WhatsApp, email, Word, terminal emulators)", () => {
  const ch = (n: number) => String.fromCharCode(n);
  const base = read("amadeus-real-1.txt");
  const routeSep = (sep: string) => base.replace(/([A-Z]{3})-([A-Z]{3})/g, `$1${sep}$2`);
  const variants: Record<string, string> = {
    "en dash in routes": routeSep(ch(0x2013)),
    "em dash in routes": routeSep(ch(0x2014)),
    "non-breaking hyphen in routes": routeSep(ch(0x2011)),
    "minus sign in routes": routeSep(ch(0x2212)),
    "full-width hyphen in routes": routeSep(ch(0xff0d)),
    "non-breaking spaces": base.replace(/ /g, ch(0xa0)),
    "zero-width spaces": base.replace(/ (?=\S)/g, " " + ch(0x200b)),
    "byte-order mark at start": ch(0xfeff) + base,
    "full-width letters and digits": base.replace(/[A-Z0-9]/g, (c) => ch(c.charCodeAt(0) + 0xfee0)),
  };
  test.each(Object.entries(variants))("%s: still 4 flights, no errors", (_name, text) => {
    const it = convert(text, { now: NOW }).itinerary;
    expect(it.errors).toEqual([]);
    expect(it.gds.detected).toBe("amadeus");
    expect(it.segments.map((s) => `${s.airlineCode} ${s.flightNumber} ${s.origin}-${s.destination}`)).toEqual([
      "QR 629 LHE-DOH",
      "QR 001 DOH-LHR",
      "QR 004 LHR-DOH",
      "QR 628 DOH-LHE",
    ]);
  });
});

describe("Sabre lines copied without their segment number (24h clock, weekday digit)", () => {
  const LINE = "BA6187L 19DEC 6 LHEDOH*HK1  0255  0500  /DCBA*TSTBA1 /E";
  test("a single unnumbered Sabre line converts and is recognised as Sabre", () => {
    const it = convert(LINE, { now: NOW }).itinerary;
    expect(it.errors).toEqual([]);
    expect(it.gds).toMatchObject({ detected: "sabre", confidence: "likely" });
    expect(it.segments[0]).toMatchObject({
      airlineCode: "BA",
      airlineName: "British Airways",
      flightNumber: "6187",
      bookingClass: "L",
      origin: "LHE",
      destination: "DOH",
      departureDate: "2026-12-19",
      departureTime: "02:55",
      arrivalTime: "05:00",
      status: "HK",
      durationMinutes: 245,
    });
  });
  test("the same line with its number is still Sabre", () => {
    expect(convert(` 1 ${LINE}`, { now: NOW }).itinerary.gds.detected).toBe("sabre");
  });
  test("full Sabre fixture: two unnumbered flights and a connection", () => {
    const it = run("pnr/sabre-24h-unnumbered.txt");
    expect(flights("pnr/sabre-24h-unnumbered.txt")).toEqual([
      "BA 6187 LHE-DOH 2026-12-19 02:55-05:00 2026-12-19",
      "BA 122 DOH-LHR 2026-12-19 07:45-12:25 2026-12-19",
    ]);
    expect(it.gds.detected).toBe("sabre");
    expect(it.connections[0]).toMatchObject({ kind: "connection", minutes: 165 });
    expect(it.recordLocator).toBe("TSTS02");
  });
  test("an unnumbered line without GDS fingerprints converts but is not claimed for any GDS", () => {
    const it = convert("QR 629 Y 15DEC 2 LHEDOH HK1 0325 0535", { now: NOW }).itinerary;
    expect(it.segments.length).toBe(1);
    expect(it.gds.detected).toBe("unknown");
  });
  test("unnumbered element lines are never mistaken for flights", () => {
    const it = convert(
      [
        "RM EK 621 PLEASE CALL PASSENGER 15DEC",
        "SSR DOCS QR HK1 P/PAK/XX0000007/PAK/01JAN80/M/01JAN31/TEST/ONE",
        "FA PAX 157-0000000002/ETQR/PKR1000/15NOV26/LHEPK2100/00000000/S3",
        "TK OK15NOV/LHEPK2100",
        "OSI QR CTCM 920000000000",
      ].join("\n"),
      { now: NOW },
    ).itinerary;
    expect(it.segments).toEqual([]);
    expect(it.errors.map((e) => e.code)).not.toContain("UNSUPPORTED_SEGMENT_LINE");
  });
});
