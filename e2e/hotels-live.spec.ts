// What visitors get: published hotels only, or a clear empty state. Runs against the local production build, and with
// `npm run check:live` against the live website.
import fs from "node:fs";
import { expect, test } from "@playwright/test";

const shots = process.env.SCREENSHOT_DIR;
const published = JSON.parse(fs.readFileSync("src/data/hotels.json", "utf8")) as {
  slug: string;
  name: string;
  city: string;
  category: string;
  starsDiffer?: boolean;
  published: { sourceName: string }[];
}[];

test.describe("hotel pages as visitors get them", () => {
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
    for (const slug of ["kiswah-tower-5-makkah", "demo-five-makkah", "no-such-hotel", "unavailable"]) {
      const res = await request.get(`/hotel/${slug}`);
      expect(res.status(), slug).toBe(404);
      const html = await res.text();
      expect(html, slug).toContain("This hotel is not available");
      expect(html, slug).not.toMatch(/Kiswah|not a real hotel/);
    }
    await page.goto("/hotel/kiswah-tower-5-makkah");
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

  test("every published hotel: page, distance credit, no price, only our own images", async ({ page, request }) => {
    test.skip(test.info().project.name !== "desktop" || !published.length, "run once");
    test.slow();
    const check = async (h: (typeof published)[number]) => {
      const res = await request.get(`/hotel/${h.slug}`);
      expect(res.status(), h.slug).toBe(200);
      const html = await res.text();
      if (!h.published.length) expect(html, h.slug).toContain("Distance: ask Infinite Journey");
      for (const { sourceName } of h.published)
        expect(html, h.slug).toContain(
          sourceName === "Infinite Journey"
            ? "Distance as provided by Infinite Journey"
            : `As listed by ${sourceName.replace("&", "&amp;")}`,
        );
      if (h.starsDiffer) expect(html, h.slug).toContain("Star rating differs between sources");
      expect(html, h.slug).not.toMatch(/Verified by|rate sheet|\b(SAR|PKR|USD)\b|undefined,/);
    };
    // A few at a time: quick enough for the live site without flooding it.
    for (let i = 0; i < published.length; i += 8) await Promise.all(published.slice(i, i + 8).map(check));
    for (const path of ["/hotels", "/hotels/makkah", "/hotels/madinah", `/hotel/${published[0].slug}`]) {
      await page.goto(path);
      const images = await page.evaluate(() => [...document.images].map((i) => new URL(i.currentSrc || i.src).origin));
      expect(new Set(images)).toEqual(new Set([new URL(page.url()).origin]));
    }
    await page.goto("/hotels");
    await expect(page.locator("main figcaption").first()).toContainText(
      /Photo: .+ \((CC|Public|Unsplash|Pexels).*\), cropped/,
    );
    for (const img of await page.locator("main figure img").all())
      expect(await img.evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth > 0))).toBe(true);
  });

  for (const city of ["makkah", "madinah"])
    test(`/hotels/${city}: categories, search and sort with the full list`, async ({ page }) => {
      const here = published.filter((h) => h.city === city);
      const status = page.getByRole("status").filter({ hasText: /^Showing/ });
      await page.goto(`/hotels/${city}`);
      await page.waitForFunction(() => {
        const el = document.querySelector("[id^='hotel-search']");
        return !!el && Object.keys(el).some((k) => k.startsWith("__reactProps"));
      });
      await expect(status).toContainText(`of ${here.length} hotels`);
      const labels = {
        economy: "Economy",
        "3-star": "3 Star",
        "4-star": "4 Star",
        "5-star": "5 Star",
        unconfirmed: "Category to be confirmed",
      };
      const count = (...cats: string[]) => here.filter((h) => cats.includes(h.category)).length;
      for (const [id, label] of Object.entries(labels)) {
        expect(count(id), label).toBeGreaterThan(0);
        const chip = page.getByRole("button", { name: `${label} (${count(id)})`, exact: true });
        await chip.click();
        await expect(status).toContainText(`of ${count(id)} hotels`);
        await chip.click();
      }
      await page.getByRole("button", { name: /^Economy/ }).click();
      await page.getByRole("button", { name: /^5 Star/ }).click();
      await expect(status).toContainText(`of ${count("economy", "5-star")} hotels`);
      await page.getByRole("button", { name: "Clear filters" }).click();

      await page.getByLabel("Sort by").selectOption("distance");
      while (await page.getByRole("button", { name: /^Show \d+ more$/ }).isVisible())
        await page.getByRole("button", { name: /^Show \d+ more$/ }).click();
      const cards = await page.locator("article").allInnerTexts();
      const ask = cards.map((t) => t.includes("Distance: ask Infinite Journey"));
      expect(cards).toHaveLength(here.length);
      expect(ask.indexOf(true)).toBe(here.filter((h) => h.published.length).length);
      expect(ask.lastIndexOf(false)).toBe(ask.indexOf(true) - 1);

      await page.getByLabel("Search hotels").fill("pullman");
      await expect(page.locator("article")).toHaveCount(1);
      const note = page.getByText("Please confirm with Infinite Journey before booking.").filter({ visible: true });
      await expect(note).toBeVisible();
      const box = note.locator("..");
      await expect(box.getByRole("link", { name: "Call 03111 147 247" })).toHaveAttribute("href", "tel:+923111147247");
      await expect(box.getByRole("link", { name: /^WhatsApp/ })).toHaveAttribute("href", "https://wa.me/923111147247");
    });

  test("share and search tags", async ({ page, request, baseURL }) => {
    for (const path of ["/hotels", "/hotels/makkah", "/hotels/madinah"]) {
      await page.goto(path);
      const meta = (name: string) => page.locator(`meta[property="${name}"], meta[name="${name}"]`);
      const title = await page.title();
      const description = (await meta("description").getAttribute("content"))!;
      expect(title).toMatch(/Infinite Journey$/);
      expect(description.length, path).toBeGreaterThan(70);
      expect(description.length, path).toBeLessThanOrEqual(160);
      await expect(meta("og:title")).toHaveAttribute("content", title);
      await expect(meta("og:description")).toHaveAttribute("content", description);
      await expect(meta("twitter:card")).toHaveAttribute("content", "summary_large_image");
      const canonical = (await page.locator('link[rel="canonical"]').getAttribute("href"))!;
      expect(new URL(canonical).pathname).toBe(path);
      await expect(meta("og:url")).toHaveAttribute("content", canonical);
      if (baseURL!.startsWith("https://")) expect(new URL(canonical).origin).toBe(new URL(baseURL!).origin);
      const image = new URL((await meta("og:image").getAttribute("content"))!);
      expect(image.pathname).toBe("/hotels/opengraph-image");
      const res = await request.get(image.pathname + image.search);
      expect(res.headers()["content-type"]).toBe("image/png");
      await expect(page.locator("h1")).toHaveCount(1);
    }
  });

  test("photo and data terms are linked from the hotel pages", async ({ page }) => {
    await page.goto("/hotels/makkah");
    await page.getByRole("link", { name: "Hotel information and photo terms" }).click();
    await expect(page).toHaveURL(/\/terms#hotels$/);
    await expect(page.getByRole("heading", { name: "Hotel information and photos" })).toBeInViewport();
    await page.goto("/privacy-policy");
    await expect(page.getByRole("heading", { name: "Hotel pages and photos" })).toBeVisible();
    await expect(page.locator("main")).toContainText("ij.hotelShortlist.v1");
  });

  // Split so that the long list of hotel pages is shared between workers.
  const hotelPages = published.map((h) => `/hotel/${h.slug}`);
  const groups = [
    ["/hotels", "/hotels/makkah", "/hotels/madinah", "/hotel/no-such-hotel", "/terms", "/privacy-policy"],
    ...Array.from({ length: Math.ceil(hotelPages.length / 16) }, (_, i) => hotelPages.slice(i * 16, i * 16 + 16)),
  ];
  test.describe("widths", () => {
    test.describe.configure({ mode: "parallel" });
    for (const [i, paths] of groups.entries())
      test(`no sideways scroll at 390, 768, 1366 and 1920 px, part ${i + 1}`, async ({ page }) => {
        test.skip(test.info().project.name !== "desktop", "viewport set per step; run once");
        test.slow();
        for (const path of paths) {
          await page.goto(path);
          for (const width of [390, 768, 1366, 1920]) {
            await page.setViewportSize({ width, height: 900 });
            const over = await page.evaluate(
              () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
            );
            expect(over, `${path} at ${width}`).toBe(0);
            if (shots && (i === 0 || path.endsWith("raffles-makkah-palace")))
              await page.screenshot({ path: `${shots}/own${path.replaceAll("/", "_")}-${width}.png`, fullPage: true });
          }
        }
      });
  });
});
