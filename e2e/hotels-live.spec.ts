// What visitors get: published hotels only, or a clear empty state. Runs against the local production build, and with
// `npm run check:live` against the live website.
import fs from "node:fs";
import { expect, test } from "@playwright/test";

const shots = process.env.SCREENSHOT_DIR;
const published = JSON.parse(fs.readFileSync("src/data/hotels.json", "utf8")) as {
  slug: string;
  name: string;
  city: string;
  published: unknown[];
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

  test("every published hotel: page, distance credit, no price, only our own images", async ({ page, request }) => {
    test.skip(test.info().project.name !== "desktop" || !published.length, "run once");
    for (const h of published) {
      const res = await request.get(`/hotel/${h.slug}`);
      expect(res.status(), h.slug).toBe(200);
      const html = await res.text();
      expect(html, h.slug).toContain(h.published.length ? "Distance as p" : "Distance not listed");
      expect(html, h.slug).not.toMatch(/Verified by|rate sheet|\b(SAR|PKR|USD)\b|undefined,/);
    }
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

  test("no sideways scroll at 390, 768, 1366 and 1920 px", async ({ page }) => {
    test.skip(test.info().project.name !== "desktop", "viewport set per step; run once");
    for (const path of [
      "/hotels",
      "/hotels/makkah",
      "/hotels/madinah",
      "/hotel/no-such-hotel",
      "/terms",
      "/privacy-policy",
      ...published.map((h) => `/hotel/${h.slug}`),
    ]) {
      await page.goto(path);
      for (const width of [390, 768, 1366, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(over, `${path} at ${width}`).toBe(0);
        if (shots && path.startsWith("/hotels/makkah"))
          await page.screenshot({ path: `${shots}/own-${width}.png`, fullPage: true });
      }
    }
  });
});
