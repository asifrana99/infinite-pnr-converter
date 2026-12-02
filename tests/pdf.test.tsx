// Branded PDF (build plan §11, §15): renders, real selectable text, multi-page, footer on every page.
import fs from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, test } from "vitest";
import { renderToBuffer } from "@react-pdf/renderer";
import { extractImages, extractText, getDocumentProxy, getMeta } from "unpdf";
import { ItineraryPdf } from "@/components/pdf/ItineraryPdf";
import { registerPdfFonts } from "@/lib/pdf/fonts";
import { convert } from "@/lib/pnr/engine";
import { DEFAULT_DISPLAY_OPTIONS, type DisplayOptions } from "@/lib/display/options";
import { DEFAULT_AGENCY, type AgencyProfile } from "@/lib/agency/profile";
import { segmentParts } from "@/lib/format/segmentParts";
import { passengerDisplayName } from "@/lib/format/passengers";
import { EIGHT_SEGMENTS } from "./fixtures/eight-segments";

const NOW = new Date("2026-11-06T00:00:00Z");
// A data URL, as react-pdf does not load Windows file paths (the browser passes an http URL).
const LOGO = `data:image/png;base64,${fs.readFileSync(path.resolve("public/brand/infinite-journey-logo-white.png")).toString("base64")}`;
const squash = (t: string) => t.replace(/\s+/g, " ");

async function render(input: string, o: Partial<DisplayOptions> = {}, a: Partial<AgencyProfile> = {}) {
  const itinerary = convert(input, { now: NOW }).itinerary;
  const options = { ...DEFAULT_DISPLAY_OPTIONS, ...o },
    agency = { ...DEFAULT_AGENCY, ...a };
  const buf = await renderToBuffer(
    <ItineraryPdf
      itinerary={itinerary}
      options={options}
      agency={agency}
      preparedOn="1 Dec 2026"
      brandLogoSrc={LOGO}
    />,
  );
  const doc = await getDocumentProxy(new Uint8Array(buf));
  const { totalPages, text } = await extractText(doc, { mergePages: false });
  const meta = await getMeta(doc);
  return { buf, itinerary, options, totalPages, pages: (text as string[]).map(squash), meta };
}

beforeAll(() => registerPdfFonts((f) => path.resolve("public/fonts", f)));

describe("itinerary PDF", () => {
  test("8 segments + 5 passengers: multi-page, footer and page numbers on every page", async () => {
    const r = await render(EIGHT_SEGMENTS, {}, { note: "Café Müller – Ağrı, Łódź: carry your passport." });
    expect(r.buf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(r.totalPages).toBeGreaterThanOrEqual(2);
    r.pages.forEach((p, i) => {
      expect(p, `page ${i + 1}`).toContain(`Page ${i + 1} of ${r.totalPages}`);
      expect(p, `page ${i + 1}`).toContain("Verify flight details with the airline");
      expect(p, `page ${i + 1}`).toContain("03111 147 247 · infinitejourney.com.pk");
      // Pages after the first carry a running header so loose pages stay identifiable.
      if (i > 0) expect(p, `page ${i + 1}`).toContain("Infinite Journey · Flight itinerary · 8SEGPX");
    });
    const all = r.pages.join(" ");
    expect(all).toContain("FLIGHT ITINERARY");
    expect(all).toContain("Booking reference 8SEGPX");
    for (const p of r.itinerary.passengerDetails) expect(all).toContain(passengerDisplayName(p));
    expect(all).toContain("Café Müller – Ağrı, Łódź: carry your passport.");
    expect(r.meta.info.Title).toBe("Flight itinerary 8SEGPX");
    // Airline badge code is real text, not clipped (regression: fixed-size Text clipped its content).
    expect(all).toContain("EK Emirates EK 623");
    expect(all).toContain("Confirmed HK");
  });

  test("a journey label is never left alone at the bottom of a page", async () => {
    const r = await render(EIGHT_SEGMENTS);
    r.pages.forEach((p, i) => {
      const body = p.replace(/Infinite Journey · 03111[\s\S]*$/, "").trim();
      expect(body, `page ${i + 1}`).not.toMatch(/JOURNEY \d+$/);
    });
  });

  test("long airline/airport names, 8 flights, all options: nothing cut, credit on every page", async () => {
    const input = fs.readFileSync(path.resolve("tests/fixtures/pnr/amadeus-long-names-8seg.txt"), "utf8");
    const r = await render(input, {
      aircraft: true,
      tickets: true,
      fare: true,
      duration: true,
      status: true,
      cabin: "cabin",
    });
    expect(r.itinerary.segments).toHaveLength(8);
    r.pages.forEach((p, i) => {
      expect(p, `page ${i + 1}`).toContain("Developed by ASIF RANA · masif.tech");
      expect(p, `page ${i + 1}`).toContain(`Page ${i + 1} of ${r.totalPages}`);
    });
    const all = r.pages.join(" ");
    for (const name of ["Pakistan International Airlines", "KLM Royal Dutch Airlines", "Newcastle"])
      expect(all).toContain(name);
    for (const seg of r.itinerary.segments) {
      const p = segmentParts(seg, r.options);
      const on = r.pages.filter((t) => t.includes(p.airlineFlight));
      expect(on, p.flight).toHaveLength(1);
      for (const part of [p.from, p.to, p.dep, p.arr]) expect(on[0], `${p.flight}: ${part}`).toContain(part);
    }
    expect(all).toContain("214-0000000031");
  });

  test("brand logo is embedded as an image", async () => {
    const r = await render("1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100");
    expect(await extractImages(await getDocumentProxy(new Uint8Array(r.buf)), 1)).toHaveLength(1);
  });

  test("no flight is split across pages", async () => {
    const r = await render(EIGHT_SEGMENTS);
    for (const seg of r.itinerary.segments) {
      const p = segmentParts(seg, r.options);
      const on = r.pages.map((t, i) => (t.includes(p.airlineFlight) ? i : -1)).filter((i) => i >= 0);
      expect(on, p.flight).toHaveLength(1);
      const page = r.pages[on[0]];
      for (const part of [p.from, p.to, p.dep, p.arr, p.duration!])
        expect(page, `${p.flight}: ${part}`).toContain(part);
    }
  });

  test("short itinerary is one page; masked names never appear in clear", async () => {
    const r = await render("1.ALI/MUHAMMAD MR\n1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100", { maskNames: true });
    expect(r.totalPages).toBe(1);
    expect(r.pages[0]).toContain("Page 1 of 1");
    expect(r.pages[0]).toContain("Mr M***** A**");
    expect(r.pages[0]).not.toMatch(/Muhammad|ALI\/MUHAMMAD/);
  });

  test("assumed arrival and unknown airport are stated in the PDF, never hidden", async () => {
    const r = await render("1  EK 623 K 12OCT 1 LHEDXB HK1  2330 0230\n2  EK 777 K 14OCT 2 DXBXXX HK1  0900 1100");
    expect(r.pages[0]).toContain("Arrival date assumed");
    expect(r.pages[0]).toContain("not in our database");
  });

  test("another agency's branding replaces the default contact details", async () => {
    const r = await render(
      "1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100",
      {},
      { name: "Test Travels", phone: "042 111 222", website: "https://testtravels.pk/" },
    );
    expect(r.pages[0]).toContain("Test Travels · 042 111 222 · testtravels.pk");
    expect(r.pages[0]).not.toContain("03111 147 247");
  });
});
