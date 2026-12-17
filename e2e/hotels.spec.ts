// Hotel finder. The demo hotels exist only on the development server (port 3101); the production build is checked for
// the opposite: published hotels only, or the empty state.
import fs from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { extractText, getDocumentProxy } from "unpdf";

const DEV = "http://localhost:3101";
const shots = process.env.SCREENSHOT_DIR;
const published = JSON.parse(fs.readFileSync("src/data/hotels.json", "utf8")) as { city: string }[];
const status = (page: Page) => page.getByRole("status").filter({ hasText: /hotel/i });
const chip = (page: Page, name: RegExp | string) => page.getByRole("button", { name, exact: true });
const isPhone = () => test.info().project.name === "mobile";

async function open(page: Page, path: string) {
  await page.goto(DEV + path);
  await expect(status(page)).toBeVisible();
  // The server's HTML is replaced once React starts; wait so that clicks are not lost.
  await page.waitForFunction(() => {
    const el = document.querySelector("[id^='hotel-search']");
    return !!el && Object.keys(el).some((k) => k.startsWith("__reactProps"));
  });
  const filters = page.getByRole("button", { name: /^Filters/ });
  if (await filters.isVisible()) await filters.click();
}

// The development server compiles a page on its first visit, which can outlast a test's own timeouts on a busy machine.
test.beforeAll(async ({ playwright }) => {
  const api = await playwright.request.newContext({ baseURL: DEV, timeout: 60_000 });
  for (const path of ["/hotels", "/hotels/makkah", "/hotels/madinah", "/hotel/demo-five-makkah"])
    expect((await api.get(path)).ok()).toBe(true);
  await api.dispose();
});

test.describe("finder with demo hotels", () => {
  test("Economy + 5 Star shows both, in the address and after a reload", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    await open(page, "/hotels/makkah");
    await expect(status(page)).toHaveText("Showing 3 of 3 hotels");
    await chip(page, /^Economy/).click();
    await expect(status(page)).toHaveText("Showing 1 of 1 hotel");
    await chip(page, /^5 Star/).click();
    await expect(status(page)).toHaveText("Showing 2 of 2 hotels");
    await expect(page).toHaveURL(/\?cat=economy,5-star$/);
    await page.reload();
    await expect(page.getByRole("heading", { level: 3 })).toHaveText([/DEMO five/, /DEMO economy/]);
    await expect(chip(page, /^Economy/)).toHaveAttribute("aria-pressed", "true");
    await expect(chip(page, /^5 Star/)).toHaveAttribute("aria-pressed", "true");
    await expect(chip(page, /^All/)).toHaveAttribute("aria-pressed", "false");
    expect(errors).toEqual([]);
  });

  test("filters, search, sort and clear", async ({ page }) => {
    await open(page, "/hotels/makkah");
    await chip(page, "Walking").click();
    await expect(page).toHaveURL(/access=walking$/);
    await expect(status(page)).toHaveText("Showing 1 of 1 hotel");
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page).toHaveURL(/\/hotels\/makkah$/);

    await page.getByLabel("Search hotels").pressSequentially("demo street", { delay: 40 });
    await expect(status(page)).toHaveText("Showing 1 of 1 hotel");
    await expect(page).toHaveURL(/q=demo%20street$/);
    await expect(page.getByLabel("Search hotels")).toHaveValue("demo street");
    await page.getByLabel("Search hotels").fill("zzz");
    await expect(status(page)).toHaveText("No hotels match these filters.");
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page.getByLabel("Search hotels")).toHaveValue("");

    await page.getByLabel("Sort by").selectOption("name");
    await expect(page).toHaveURL(/\?sort=name$/);
    await expect(page.getByRole("heading", { level: 3 }).first()).toContainText("DEMO economy");
    await page.getByLabel("Area or street").selectOption("Demo Street, East");
    await page.getByLabel("Verified by Demo Verifier (invented)").check();
    await expect(status(page)).toHaveText("No hotels match these filters.");
    await page.getByLabel("Verified by Demo Verifier (invented)").uncheck();
    await expect(status(page)).toHaveText("Showing 1 of 1 hotel");
  });

  test("quick clicks all count; Back keeps the filters, a fresh link starts without them", async ({ page }) => {
    await open(page, "/hotels/makkah");
    await page.evaluate(() => {
      const chips = [...document.querySelectorAll<HTMLButtonElement>("main button[aria-pressed]")];
      for (const label of [/^Economy/, /^5 Star/]) chips.find((b) => label.test(b.textContent!))!.click();
    });
    await expect(status(page)).toHaveText("Showing 2 of 2 hotels");
    await expect(page).toHaveURL(/\?cat=economy,5-star$/);

    await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Hotels" }).click();
    await expect(page).toHaveURL(/\/hotels$/);
    await page.goBack();
    await expect(page).toHaveURL(/\?cat=economy,5-star$/);
    await expect(status(page)).toHaveText("Showing 2 of 2 hotels");

    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" }).filter({ visible: true });
    await crumbs.getByRole("link", { name: "Hotels" }).click();
    const cities = page.locator("main").filter({ visible: true });
    await cities.getByRole("link", { name: /^Makkah/ }).click();
    await expect(status(page)).toHaveText("Showing 3 of 3 hotels");
    await expect(page).toHaveURL(/\/hotels\/makkah$/);
  });

  test("a shared link opens with its filters; the Makkah gate filter works", async ({ page }) => {
    await open(page, "/hotels/makkah?access=walking&gate=Demo%20Gate&q=corniche&view=table");
    await expect(status(page)).toHaveText("Showing 1 of 1 hotel");
    await expect(page.getByLabel("Nearest gate")).toHaveValue("Demo Gate");
    await expect(page.getByLabel("Search hotels")).toHaveValue("corniche");
    await expect(chip(page, "Compact")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("table")).toBeVisible({ visible: !isPhone() });
  });

  test("Madinah distances are labelled straight-line to the mosque centre", async ({ page }) => {
    await open(page, "/hotels/madinah");
    await expect(page.locator("article").first()).toContainText("500 m from Masjid an-Nabawi");
    await expect(page.locator("article").first()).toContainText(
      "Distance as published by Demo supplier sheet (invented), retrieved 17 Dec 2026",
    );
    await expect(page.locator("article").first()).toContainText(
      "≈ 0.5 km straight-line to the mosque centre (calculated)",
    );
    await expect(page.getByLabel("Nearest gate")).toHaveCount(0);
    await expect(page.locator("main")).toContainText("Distances and ratings are indicative");
  });
});

test.describe("detail page and sharing with demo hotels", () => {
  test("every distance with source, date and measure; facts; structured data; no prices", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(DEV + "/hotel/demo-five-makkah");
    const main = page.locator("main");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("DEMO five (not a real hotel)");
    for (const text of [
      "4 min walk from Demo Gate",
      "Distance as published by Demo supplier sheet (invented), retrieved 17 Dec 2026",
      "How it was measured: Walking time",
      "300 m from Masjid al-Haram",
      "Distance as published by Demo website (invented), retrieved 17 Dec 2026",
      "How it was measured: Not stated by the source",
      "≈ 0.3 km straight-line to the Kaaba (calculated)",
      "Verified by Demo Verifier (invented) on 12 Dec 2026",
      "5 star, as listed by",
      "Ajyad",
      "Demo Corniche",
      "Walking · 4 min",
      "Photo not available",
      "Distances and ratings are indicative",
    ])
      await expect(main).toContainText(text);
    await expect(main).not.toContainText(/\b(price|SAR|PKR|USD|per night|book now)\b/i);
    const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
    expect(ld.find((d) => d["@type"] === "Hotel")).toMatchObject({
      name: "DEMO five (not a real hotel)",
      address: { streetAddress: "Demo Corniche", addressLocality: "Makkah", addressCountry: "SA" },
      starRating: { ratingValue: 5 },
    });
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/hotel\/demo-five-makkah$/);
    expect(errors).toEqual([]);
  });

  test("photo shows its credit, licence and source; missing facts say Not listed", async ({ page }) => {
    await page.goto(DEV + "/hotel/demo-four-madinah");
    const figure = page.locator("main figure");
    await expect(figure).toContainText("Photo: Infinite Journey (demo) (Demo licence)");
    await expect(figure.getByRole("link")).toHaveAttribute("href", "https://example.com/demo-photo");
    expect(
      await figure.locator("img").evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth > 0)),
    ).toBe(true);
    // No image on the page comes from another site.
    const hosts = await page.evaluate(() => [...document.images].map((i) => new URL(i.currentSrc || i.src).origin));
    expect(new Set(hosts)).toEqual(new Set([DEV]));
    await expect(page.locator("main dl")).toContainText("StreetNot listed");
    await expect(page.locator("main")).toContainText("≈ 0.5 km straight-line to the mosque centre (calculated)");
  });

  test("from the filtered list to a hotel and back, filters and shortlist kept", async ({ page }) => {
    await open(page, "/hotels/makkah?cat=economy,5-star");
    await page.getByLabel("Add to shortlist: DEMO five").check();
    await page.getByRole("link", { name: /^DEMO economy/ }).click();
    await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true })).toHaveText(/DEMO economy/);
    await page.getByLabel("Add to shortlist: DEMO economy").filter({ visible: true }).check();
    await page.getByRole("link", { name: "Back to Makkah hotels" }).click();
    await expect(page).toHaveURL(/\/hotels\/makkah\?cat=economy,5-star$/);
    await expect(page.getByRole("region", { name: "Shortlist" })).toContainText("2 hotels selected");
    await page.reload();
    await expect(page.getByRole("region", { name: "Shortlist" })).toContainText("2 hotels selected");
    await page.getByRole("button", { name: "Clear shortlist" }).click();
    await expect(page.getByRole("region", { name: "Shortlist" })).toHaveCount(0);
  });

  test("shortlist shares as WhatsApp, PDF and image, made in the browser", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: DEV });
    await open(page, "/hotels/madinah");
    for (const box of await page.getByLabel(/^Add to shortlist/).all()) await box.check();
    const bar = page.getByRole("region", { name: "Shortlist" });
    await expect(bar).toBeInViewport();
    const sent: string[] = [];
    page.on("request", (r) => {
      if (r.method() !== "GET" || !/^(http:\/\/localhost:3101\/|blob:|data:)/.test(r.url())) sent.push(r.url());
    });

    const href = (await bar.getByRole("link", { name: "Share via WhatsApp" }).getAttribute("href"))!;
    expect(href.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(href)).toContain("*HOTEL OPTIONS – MADINAH*\n\n1) *DEMO");

    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 25_000 }),
      bar.getByRole("button", { name: "Download PDF" }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("Hotel_options_Madinah.pdf");
    const pdf = fs.readFileSync(await download.path());
    const { text } = await extractText(await getDocumentProxy(new Uint8Array(pdf)), { mergePages: true });
    const flat = text.replace(/\s+/g, " ");
    expect(flat).toContain("DEMO four (not a real hotel)");
    // The photo made it into the PDF, with its credit.
    expect(flat).toContain("Photo: Infinite Journey (demo) (Demo licence)");
    if (shots) fs.writeFileSync(`${shots}/${test.info().project.name}-shortlist.pdf`, pdf);

    await bar.getByRole("button", { name: "Copy image" }).click();
    await expect(page.locator("[data-share-status]").filter({ hasText: "Image copied" })).toBeVisible({
      timeout: 25_000,
    });
    const png = await page.evaluate(async () => {
      const [item] = await navigator.clipboard.read();
      const blob = await item.getType("image/png");
      const bmp = await createImageBitmap(blob);
      let bin = "";
      for (const b of new Uint8Array(await blob.arrayBuffer())) bin += String.fromCharCode(b);
      return { w: bmp.width, h: bmp.height, data: btoa(bin) };
    });
    expect(png.w).toBe((800 + 48) * 2);
    expect(png.h).toBeGreaterThan(600);
    if (shots) fs.writeFileSync(`${shots}/${test.info().project.name}-shortlist.png`, Buffer.from(png.data, "base64"));
    expect(sent).toEqual([]);
  });

  test("a browser that cannot copy images downloads a PNG", async ({ page }) => {
    await page.addInitScript(() => {
      // @ts-expect-error simulate a browser without image clipboard support
      delete window.ClipboardItem;
    });
    await page.goto(DEV + "/hotel/demo-five-makkah");
    await expect(page.getByRole("button", { name: "Copy image" })).toHaveCount(0);
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 25_000 }),
      page.getByRole("button", { name: "Download PNG" }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("Hotel_options_Makkah.png");
  });
});

test.describe("fits every width", () => {
  test.beforeEach(() => test.skip(test.info().project.name !== "desktop", "viewport set per test; run once"));
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1366, 900],
    [1920, 1080],
  ]) {
    test(`${width} px: no sideways scroll`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      for (const [path, name] of [
        ["/hotels", "landing"],
        ["/hotels/makkah", "cards"],
        ["/hotels/madinah?view=table", "table"],
        ["/hotel/demo-five-makkah", "detail"],
        ["/hotel/demo-four-madinah", "detail-photo"],
      ]) {
        const finder = path.startsWith("/hotels/");
        if (finder) {
          await open(page, path);
          // The shortlist bar is part of the layout being checked.
          const box = page
            .getByLabel(/^Add to shortlist/)
            .filter({ visible: true })
            .first();
          await box.check();
          await expect(page.getByRole("region", { name: "Shortlist" })).toContainText("1 hotel selected");
        } else await page.goto(DEV + path);
        if (shots) await page.screenshot({ path: `${shots}/hotels-${width}-${name}.png`, fullPage: true });
        // Clicking the view that is already on changes nothing, but React must have taken over the page to handle it.
        if (finder) await chip(page, path.includes("view=table") ? "Compact" : "Cards").click();
        // Real hotel names are longer than the demo ones, and one may have no space to wrap at.
        await page.evaluate(() => {
          for (const el of document.querySelectorAll(
            "main h3 a, main tbody th a, main article p, main tbody td p, main dd, main li p",
          ))
            if (!el.children.length)
              el.textContent += " Intercontinental Dar Al Tawhid Towers MakkahMadinahMarkaziyahNorthKingFahdRoad";
        });
        const r = await page.evaluate(() => {
          const doc = document.documentElement;
          const right = doc.clientWidth;
          return {
            page: doc.scrollWidth - doc.clientWidth,
            outside: [...document.querySelectorAll<HTMLElement>("main *, header *")]
              .filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > right + 1)
              .map((e) => `${e.tagName}.${e.className}`),
            cut: [...document.querySelectorAll<HTMLElement>("main *")]
              .filter((e) => e.clientWidth > 1 && e.scrollWidth > e.clientWidth + 1)
              .filter((e) => getComputedStyle(e).overflowX !== "visible" && e.tagName !== "SELECT")
              .map((e) => `${e.tagName}.${e.className}`),
          };
        });
        expect(r, `${path} at ${width}`).toEqual({ page: 0, outside: [], cut: [] });
      }
    });
  }
});

test.describe("production build", () => {
  for (const [city, name] of [
    ["makkah", "Makkah"],
    ["madinah", "Madinah"],
  ])
    test(`/hotels/${city}: published hotels only, or a clear empty state`, async ({ page, request }) => {
      const html = await (await request.get(`/hotels/${city}`)).text();
      expect(html).not.toMatch(/demo-|DEMO|not a real hotel|Local demo data/);
      const count = published.filter((h) => h.city === city).length;
      await page.goto(`/hotels/${city}`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${name} hotels`);
      if (count) await expect(page.locator("article").first()).toBeVisible();
      else {
        await expect(page.getByRole("heading", { name: "No published hotels yet" })).toBeVisible();
        await expect(page.getByLabel("Search hotels")).toHaveCount(0);
      }
      if (shots) await page.screenshot({ path: `${shots}/${test.info().project.name}-live-${city}.png` });
    });

  test("unpublished, demo and unknown hotels: a clean 404 page", async ({ page, request }) => {
    for (const slug of ["raffles-makkah-palace", "demo-five-makkah", "no-such-hotel", "unavailable"]) {
      const res = await request.get(`/hotel/${slug}`);
      expect(res.status(), slug).toBe(404);
      const html = await res.text();
      expect(html, slug).toContain("This hotel is not available");
      expect(html, slug).not.toMatch(/Raffles|not a real hotel/);
    }
    await page.goto("/hotel/raffles-makkah-palace");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This hotel is not available");
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    const xml = await (await request.get("/sitemap.xml")).text();
    expect(xml).toContain("/hotels</loc>");
    expect((xml.match(/\/hotel\//g) ?? []).length).toBe(published.length);
    if (shots) await page.screenshot({ path: `${shots}/${test.info().project.name}-unavailable.png` });
  });

  test("Hotels is in the header and the footer, and leads to both cities", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    const menu = nav.getByRole("button", { name: "Open menu" });
    if (await menu.isVisible()) await menu.click();
    await nav.getByRole("link", { name: "Hotels", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Makkah and Madinah hotels");
    await expect(page.locator("footer").getByRole("link", { name: "Hotels", exact: true })).toHaveAttribute(
      "href",
      "/hotels",
    );
    await expect(page.locator("main").filter({ visible: true })).toContainText(
      "1 and 2 star hotels, plus unrated budget hotels",
    );
    await page
      .locator("main")
      .filter({ visible: true })
      .getByRole("link", { name: /^Madinah/ })
      .click();
    await expect(page).toHaveURL(/\/hotels\/madinah$/);
    expect((await page.request.get("/hotels/jeddah")).status()).toBe(404);
  });
});
