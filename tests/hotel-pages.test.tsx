// Hotel detail pages and sharing (Hotels milestone H3): verifier name, share message, PDF, shortlist, 404 routing.
import fs from "node:fs";
import path from "node:path";
import { renderToBuffer } from "@react-pdf/renderer";
import sharp from "sharp";
import { extractImages, extractText, getDocumentProxy } from "unpdf";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { HotelsPdf } from "@/components/pdf/HotelsPdf";
import { MAX_SHORTLIST, parseShortlists } from "@/hooks/useShortlist";
import { DEFAULT_AGENCY } from "@/lib/agency/profile";
import { whatsappUrl } from "@/lib/format/whatsapp";
import { HOTEL_VERIFIER_NAME } from "@/lib/hotels/config";
import { findHotel, withVerifier } from "@/lib/hotels/data";
import { demoHotels } from "@/lib/hotels/demo";
import { distanceCredit, measureText, verifiedText } from "@/lib/hotels/labels";
import { hotelsFileName, hotelsWhatsappMessage } from "@/lib/hotels/share";
import { registerPdfFonts } from "@/lib/pdf/fonts";
import { routeDecision } from "@/lib/routing";
import type { PublicHotel } from "@/types/hotel";

const DEMO = demoHotels();
const by = (slug: string) => DEMO.find((h) => h.slug === slug)!;
const five = by("demo-five-makkah"),
  economy = by("demo-economy-makkah"),
  four = by("demo-four-madinah");

describe("verified line", () => {
  test("only with a configured name and a date", () => {
    expect(verifiedText(withVerifier(five, "Ayesha Khan"))).toBe("Verified by Ayesha Khan on 12 Dec 2026");
    const hidden = withVerifier(five, " ");
    expect(verifiedText(hidden)).toBeNull();
    expect(hidden).not.toHaveProperty("verifiedAt");
    expect(verifiedText(withVerifier(economy, "Ayesha Khan"))).toBeNull();
  });

  test("the configured name is empty or a real-looking name, never a leftover demo value", () => {
    expect(HOTEL_VERIFIER_NAME).not.toMatch(/demo|test|todo/i);
  });
});

describe("published distances", () => {
  test("credit and measure type", () => {
    expect(distanceCredit(five.published[1])).toBe(
      "Distance as published by Demo website (invented), retrieved 17 Dec 2026",
    );
    expect(measureText(five.published[0])).toBe("Walking time");
    expect(measureText(five.published[1])).toBe("Not stated by the source");
    expect(measureText({ ...five.published[1], measure: "walking" })).toBe("Walking distance");
    expect(measureText({ ...five.published[1], measure: "straight-line" })).toBe("Straight-line");
  });
});

describe("WhatsApp message", () => {
  test("numbered list with sources, disclaimer and contact details", () => {
    expect(hotelsWhatsappMessage("makkah", [five, economy], DEFAULT_AGENCY)).toBe(
      [
        "🕋 *INFINITE JOURNEY*",
        "*HOTEL OPTIONS – MAKKAH*",
        "",
        "1) *DEMO five (not a real hotel)* (5 star)",
        "Ajyad, Demo Corniche · Walking · 4 min",
        "Distance: 4 min walk from Demo Gate (as published by Demo supplier sheet (invented), retrieved 17 Dec 2026)",
        "Nearest gate: Demo Gate",
        "",
        "2) *DEMO economy (not a real hotel)* (Economy)",
        "Aziziyah, Demo Street, East · Shuttle only",
        "Distance: 4.3 km from Masjid al-Haram (as published by Demo supplier sheet (invented), retrieved 17 Dec 2026)",
        "Shuttle: Every 30 minutes, free",
        "",
        "Distances are indicative; please confirm before booking.",
        "",
        "For bookings and assistance:",
        "03111 147 247",
        "infinitejourney.com.pk",
      ].join("\n"),
    );
  });

  test("one hotel has no number; emoji, & and line breaks survive the link; no price or attachment claims", () => {
    const message = hotelsWhatsappMessage("madinah", [{ ...four, name: "Dar & Sons" }], DEFAULT_AGENCY);
    expect(message).toContain("🕌 *INFINITE JOURNEY*\n*HOTEL OPTION – MADINAH*\n\n*Dar & Sons* (4 star)");
    expect(decodeURIComponent(whatsappUrl(message).split("?text=")[1])).toBe(message);
    expect(message).not.toMatch(/attach|price|SAR|PKR|available/i);
    expect(hotelsFileName("madinah", "pdf")).toBe("Hotel_options_Madinah.pdf");
  });
});

describe("shortlist PDF", () => {
  beforeAll(() => registerPdfFonts((f) => path.resolve("public/fonts", f)));
  const LOGO = `data:image/png;base64,${fs.readFileSync("public/brand/infinite-journey-logo-white.png").toString("base64")}`;
  const render = async (hotels: PublicHotel[], photos?: Record<string, string>) => {
    const buf = await renderToBuffer(
      <HotelsPdf
        city="makkah"
        hotels={hotels}
        agency={DEFAULT_AGENCY}
        preparedOn="17 Dec 2026"
        brandLogoSrc={LOGO}
        photos={photos}
      />,
    );
    const doc = await getDocumentProxy(new Uint8Array(buf));
    const { totalPages, text } = await extractText(doc, { mergePages: false });
    const images = await extractImages(await getDocumentProxy(new Uint8Array(buf)), 1);
    return { totalPages, pages: (text as string[]).map((t) => t.replace(/\s+/g, " ")), images: images.length };
  };

  test("8 hotels: several pages, no hotel split, footer and credit on every page", async () => {
    const hotels = Array.from({ length: 8 }, (_, i) => ({ ...five, slug: `h${i}`, name: `Hotel Number ${i}X` }));
    const r = await render(hotels);
    expect(r.totalPages).toBeGreaterThanOrEqual(2);
    r.pages.forEach((p, i) => {
      expect(p).toContain(`Page ${i + 1} of ${r.totalPages}`);
      expect(p).toContain("Distances are indicative; please confirm before booking.");
      expect(p).toContain("Developed by ASIF RANA · masif.tech");
      expect(p).toContain("03111 147 247 · infinitejourney.com.pk");
      const names = p.match(/Hotel Number \dX/g) ?? [];
      // Each hotel's last line is on the same page as its name.
      expect(p.match(/Nearest gate: Demo Gate/g) ?? []).toHaveLength(names.length);
    });
    for (const h of hotels) expect(r.pages.join(" ")).toContain(h.name);
    expect(r.pages[0]).toContain("Distance as published by Demo supplier sheet (invented), retrieved 17 Dec 2026");
    expect(r.pages[0]).toContain("≈ 0.3 km straight-line to the Kaaba (calculated)");
  });

  test("photo with its credit; a photo that could not be loaded becomes the placeholder", async () => {
    const jpeg = await sharp({ create: { width: 480, height: 300, channels: 3, background: "#678" } })
      .jpeg()
      .toBuffer();
    const hotel = { ...five, image: four.image };
    const withPhoto = await render([hotel], { [hotel.slug]: `data:image/jpeg;base64,${jpeg.toString("base64")}` });
    expect(withPhoto.pages[0]).toContain("Photo: Infinite Journey (demo) (Demo licence)");
    const without = await render([hotel]);
    expect(without.pages[0]).toContain("Photo not available");
    expect(without.pages[0]).not.toContain("Photo: Infinite");
    expect(withPhoto.images).toBe(without.images + 1);
  });
});

test("stored shortlists: anything unexpected is dropped", () => {
  expect(parseShortlists(null)).toEqual({ makkah: [], madinah: [] });
  expect(parseShortlists({ makkah: ["a", "a", 3, null, "b"], madinah: "x" })).toEqual({
    makkah: ["a", "b"],
    madinah: [],
  });
  expect(parseShortlists({ makkah: Array.from({ length: 50 }, (_, i) => `h${i}`) }).makkah).toHaveLength(MAX_SHORTLIST);
});

describe("unpublished hotels have no page", () => {
  afterEach(() => vi.unstubAllEnvs());

  test("drafts and, in production, demo hotels are 404s", async () => {
    expect(routeDecision("/hotel/raffles-makkah-palace")).toEqual({ action: "not-found" });
    expect(await findHotel("raffles-makkah-palace")).toBeUndefined();
    expect(routeDecision("/hotel/demo-five-makkah")).toEqual({ action: "next" });
    expect(await findHotel("demo-five-makkah")).toBeDefined();
    vi.stubEnv("NODE_ENV", "production");
    expect(routeDecision("/hotel/demo-five-makkah")).toEqual({ action: "not-found" });
    expect(await findHotel("demo-five-makkah")).toBeUndefined();
  });
});
