// @vitest-environment happy-dom
// AirlineLogo: logo when listed in data/logos.json, navy code badge otherwise or when the file fails to load.
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import type { ReactNode } from "react";

// Only Emirates "has" a logo in these tests; every other airline must fall back to the badge.
vi.mock("@/lib/aviation/logos", () => {
  const logos: Record<string, { file: string; hash: string }> = {
    EK: { file: "/airlines/ek.png", hash: "0123456789abcdef" },
  };
  const airlineLogo = (code?: string) => {
    const e = code ? logos[code.toUpperCase()] : undefined;
    return e ? { ...e, src: `${e.file}?v=${e.hash.slice(0, 10)}` } : undefined;
  };
  return { airlineLogo, hasAirlineLogo: (c: string) => !!airlineLogo(c), logoCodes: () => Object.keys(logos) };
});

const { AirlineLogo } = await import("@/components/airlines/AirlineLogo");
const { ItineraryView } = await import("@/components/itinerary/ItineraryView");
const { AirlineDirectory } = await import("@/components/airlines/AirlineDirectory");
const { convert } = await import("@/lib/pnr/engine");
const { DEFAULT_DISPLAY_OPTIONS, LAYOUTS } = await import("@/lib/display/options");
const { DEFAULT_AGENCY } = await import("@/lib/agency/profile");

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  // happy-dom never fetches images and reports width 0 (which AirlineLogo treats as a failed load); act as a
  // browser where the logo loaded. Failure is tested by firing the error event.
  Object.defineProperty(HTMLImageElement.prototype, "naturalWidth", { configurable: true, get: () => 256 });
});

let root: Root | null = null;
let host: HTMLDivElement;
async function mount(ui: ReactNode) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root!.render(ui));
  return host;
}
afterEach(async () => {
  await act(async () => root?.unmount());
  host?.remove();
  root = null;
});

const MIXED = [
  "1.KHAN/TEST MR",
  "1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100",
  "  OPERATED BY FLYDUBAI",
  "2  QR 633 K 14OCT 3 DXBDOH HK1  1500 1515",
].join("\n");
const itinerary = convert(MIXED, { now: new Date("2026-12-07T00:00:00Z") }).itinerary;
const view = (o: Partial<typeof DEFAULT_DISPLAY_OPTIONS>) => (
  <ItineraryView
    itinerary={itinerary}
    options={{ ...DEFAULT_DISPLAY_OPTIONS, ...o }}
    agency={DEFAULT_AGENCY}
    corrections={{}}
    onCorrect={() => {}}
  />
);

describe("AirlineLogo", () => {
  test("shows the self-hosted logo with alt text, fixed size and the loading mode asked for", async () => {
    const el = await mount(<AirlineLogo code="EK" name="Emirates" size="lg" loading="lazy" />);
    const img = el.querySelector("img")!;
    expect(img.getAttribute("src")).toBe("/airlines/ek.png?v=0123456789");
    expect(img.alt).toBe("Emirates logo");
    expect([img.getAttribute("width"), img.getAttribute("height")]).toEqual(["64", "64"]);
    expect(img.getAttribute("loading")).toBe("lazy");
  });

  test("falls back to the navy code badge when there is no logo", async () => {
    const el = await mount(<AirlineLogo code="QR" name="Qatar Airways" size="sm" />);
    expect(el.querySelector("img")).toBeNull();
    const badge = el.querySelector("[role=img]")!;
    expect(badge.getAttribute("aria-label")).toBe("Qatar Airways (QR)");
    expect(badge.textContent).toBe("QR");
    expect(badge.className).toContain("size-8");
  });

  test("falls back to the badge when the logo file fails to load (no broken image)", async () => {
    const el = await mount(<AirlineLogo code="EK" name="Emirates" />);
    await act(async () => el.querySelector("img")!.dispatchEvent(new Event("error")));
    expect(el.querySelector("img")).toBeNull();
    expect(el.querySelector("[role=img]")!.textContent).toBe("EK");
  });

  test("same box size for logo and badge, so swapping never shifts the layout", async () => {
    for (const size of ["sm", "md", "lg"] as const) {
      const a = await mount(<AirlineLogo code="EK" size={size} />);
      const logoBox = a.querySelector("img")!.className.match(/size-\d+/)![0];
      await act(async () => root!.unmount());
      const b = await mount(<AirlineLogo code="QR" size={size} />);
      expect(b.querySelector("[role=img]")!.className).toContain(logoBox);
    }
  });
});

describe("itinerary", () => {
  for (const layout of LAYOUTS.map((l) => l.id)) {
    test(`${layout}: logo for Emirates, badge for Qatar`, async () => {
      const el = await mount(view({ layout }));
      const logos = [...el.querySelectorAll("img[data-airline-logo]")].map((i) => i.getAttribute("data-airline-logo"));
      expect(logos.length).toBeGreaterThan(0);
      expect(new Set(logos)).toEqual(new Set(["EK"]));
      expect([...el.querySelectorAll("[role=img]")].some((b) => b.textContent === "QR")).toBe(true);
    });
  }

  test("operated by: marketing carrier logo on the flight, operating carrier as text", async () => {
    const el = await mount(view({ layout: "two-lines" }));
    const card = el.querySelector("article[aria-label^='Flight EK']")!;
    expect(card.querySelector("img")!.getAttribute("data-airline-logo")).toBe("EK");
    expect(card.textContent).toMatch(/Operated by FLYDUBAI/i);
  });

  test("the airline logo option off hides logos and badges", async () => {
    const el = await mount(view({ layout: "table", airlineLogo: false }));
    expect(el.querySelector("img[data-airline-logo]")).toBeNull();
    expect([...el.querySelectorAll("[role=img]")].some((b) => /^(EK|QR)$/.test(b.textContent ?? ""))).toBe(false);
  });
});

describe("airline directory", () => {
  test("lazy logos where available, badges elsewhere; Has logo filter", async () => {
    const el = await mount(<AirlineDirectory countries={[]} />);
    expect(el.querySelectorAll("li").length).toBeGreaterThan(10);
    const box = [...el.querySelectorAll("label")].find((l) => l.textContent?.includes("Has logo"))!;
    await act(async () => box.querySelector("input")!.click());
    const items = [...el.querySelectorAll("li")];
    expect(items).toHaveLength(1);
    const img = items[0].querySelector("img")!;
    expect(img.getAttribute("data-airline-logo")).toBe("EK");
    expect(img.getAttribute("loading")).toBe("lazy");
  });
});

test("showLogo={false} always shows the code badge", async () => {
  const el = await mount(<AirlineLogo code="EK" name="Other airline" showLogo={false} />);
  expect(el.querySelector("img")).toBeNull();
  expect(el.querySelector("[role=img]")!.textContent).toBe("EK");
});
