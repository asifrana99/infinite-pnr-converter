// Layout fit, Copy image / Download PNG and the developer credit.
import fs from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const shots = process.env.SCREENSHOT_DIR;
const LONG = fs.readFileSync("tests/fixtures/pnr/amadeus-long-names-8seg.txt", "utf8");
const output = (page: Page) => page.locator("section[aria-labelledby='output-title']");
const ALL_OPTIONS = { aircraft: true, timeZone: true, fare: true, tickets: true, status: true, duration: true };

async function load(page: Page, layout: string) {
  await page.addInitScript((o) => window.localStorage.setItem("ij.displayOptions.v1", JSON.stringify(o)), {
    ...ALL_OPTIONS,
    layout,
  });
  await page.goto("/");
  await page.getByLabel("PNR text").fill(LONG);
  await expect(
    output(page)
      .getByText(/Pakistan International Airlines PK 744/)
      .filter({ visible: true })
      .first(),
  ).toBeVisible();
}

/** Nothing on the page or in the itinerary scrolls sideways. */
async function expectNoSidewaysScroll(page: Page) {
  const r = await page.evaluate(() => {
    const doc = document.documentElement;
    const out = document.querySelector("[data-itinerary-export]") as HTMLElement;
    const wider = [...out.querySelectorAll<HTMLElement>("*")].filter(
      (e) =>
        e.scrollWidth > e.clientWidth + 1 &&
        e.clientWidth > 1 /* skip sr-only */ &&
        getComputedStyle(e).overflowX !== "visible",
    );
    return {
      page: doc.scrollWidth - doc.clientWidth,
      outer: out.scrollWidth - out.clientWidth,
      scrollers: wider.map(
        (e) => `${e.tagName}.${e.className} ${e.scrollWidth}>${e.clientWidth} ${getComputedStyle(e).overflowX}`,
      ),
    };
  });
  expect(r).toEqual({ page: 0, outer: 0, scrollers: [] });
}

const WIDTHS = [
  { name: "phone-390", width: 390, height: 844, table: false },
  { name: "tablet-768", width: 768, height: 1024, table: false },
  { name: "laptop-1366", width: 1366, height: 900, table: true },
  { name: "desktop-1920", width: 1920, height: 1080, table: true },
];

test.describe("fits every width", () => {
  test.beforeEach(() => test.skip(test.info().project.name !== "desktop", "viewport set per test; run once"));
  for (const w of WIDTHS) {
    for (const layout of ["table", "two-lines"]) {
      test(`${w.name}: ${layout} layout, 8 long-name flights, all options, no sideways scroll`, async ({ page }) => {
        await page.setViewportSize({ width: w.width, height: w.height });
        await load(page, layout);
        if (layout === "table") {
          await expect(output(page).getByRole("table")).toBeVisible({ visible: w.table });
          if (w.table)
            for (const h of ["Flight", "Date", "From", "Departs", "To", "Arrives", "Duration", "Cabin", "Status"])
              await expect(output(page).getByRole("columnheader", { name: h })).toBeVisible();
          else await expect(output(page).getByRole("article")).toHaveCount(8);
        }
        await expectNoSidewaysScroll(page);
        if (shots) await page.screenshot({ path: `${shots}/${w.name}-${layout}.png`, fullPage: true });
      });
    }
  }
});

test("Copy image puts a PNG of the itinerary on the clipboard", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await load(page, "table");
  await page.getByRole("button", { name: "Copy image" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Image copied" })).toBeVisible({ timeout: 30_000 });
  const png = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read();
    const blob = await item.getType("image/png");
    const bmp = await createImageBitmap(blob);
    const el = document.querySelector("[data-itinerary-export]") as HTMLElement;
    return { types: item.types, w: bmp.width, h: bmp.height, elW: el.scrollWidth, elH: el.scrollHeight };
  });
  expect(png.types).toContain("image/png");
  // 2x resolution of the whole itinerary plus the white margin: nothing cut.
  expect(png.w).toBe((png.elW + 48) * 2);
  expect(png.h).toBe((png.elH + 48) * 2);
  if (shots) {
    const data = await page.evaluate(async () => {
      const [item] = await navigator.clipboard.read();
      const buf = new Uint8Array(await (await item.getType("image/png")).arrayBuffer());
      let s = "";
      for (const b of buf) s += String.fromCharCode(b);
      return btoa(s);
    });
    fs.writeFileSync(`${shots}/${test.info().project.name}-copied-image.png`, Buffer.from(data, "base64"));
  }
});

test("browsers that cannot copy images get Download PNG", async ({ page }) => {
  await page.addInitScript(() => {
    // @ts-expect-error simulate a browser without image clipboard support
    delete window.ClipboardItem;
  });
  await load(page, "two-lines");
  await expect(page.getByRole("button", { name: "Copy image" })).toHaveCount(0);
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 30_000 }),
    page.getByRole("button", { name: "Download PNG" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^Itinerary_.*\.png$/);
  const buf = fs.readFileSync(await download.path());
  expect(buf.subarray(1, 4).toString()).toBe("PNG");
  await expect(page.getByRole("status").filter({ hasText: "PNG downloaded" })).toBeVisible();
});

test("footer credit links to masif.tech in a new tab", async ({ page }) => {
  for (const path of ["/", "/about"]) {
    await page.goto(path);
    const link = page.locator("footer").getByRole("link", { name: "ASIF RANA" });
    await expect(page.locator("footer")).toContainText("Developed by ASIF RANA");
    await expect(link).toHaveAttribute("href", "https://masif.tech/");
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  }
});

test("home shows the before/after example", async ({ page }) => {
  await page.goto("/");
  const s = page.locator("section[aria-labelledby='difference-title']");
  await expect(s.getByRole("heading", { name: "From cryptic GDS codes to a readable itinerary" })).toBeVisible();
  await expect(s).toContainText("1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100");
  await expect(s).toContainText("Connection in Dubai: 4h 20m");
  if (shots) await s.screenshot({ path: `${shots}/${test.info().project.name}-before-after.png` });
});

test("airline directory: Has logo filter and no broken images", async ({ page }) => {
  await page.goto("/airlines");
  const cards = page.locator("main li");
  await expect(cards.first()).toBeVisible();
  // No image finished loading as broken (lazy ones still pending are fine); airlines without one show the code badge.
  const broken = await page.evaluate(
    () =>
      [...document.querySelectorAll("main img")].filter(
        (i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth === 0,
      ).length,
  );
  expect(broken).toBe(0);
  const withLogo = await page.locator("main img[data-airline-logo]").count();
  await page.getByLabel("Has logo").check();
  if (withLogo === 0) await expect(page.getByText("No airline logos have been added yet.")).toBeVisible();
  else await expect(page.locator("main li [role=img]")).toHaveCount(0);
  await expect(page.locator("footer")).toContainText(
    "Airline names and logos are trademarks of their respective owners and are shown for identification only.",
  );
  if (shots) await page.screenshot({ path: `${shots}/${test.info().project.name}-airlines-has-logo.png` });
});
