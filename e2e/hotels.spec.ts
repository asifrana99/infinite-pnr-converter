// Hotel finder. The demo hotels exist only on the development server (port 3101); the production build is checked for
// the opposite: published hotels only, or the empty state.
import fs from "node:fs";
import { expect, test, type Page } from "@playwright/test";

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
  for (const path of ["/hotels", "/hotels/makkah", "/hotels/madinah"]) expect((await api.get(path)).ok()).toBe(true);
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
    await page.getByLabel("Verified by Infinite Journey").check();
    await expect(status(page)).toHaveText("No hotels match these filters.");
    await page.getByLabel("Verified by Infinite Journey").uncheck();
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
    await expect(page.locator("article").first()).toContainText("Source: Demo supplier sheet (invented), Dec 2026");
    await expect(page.locator("article").first()).toContainText(
      "≈ 0.5 km straight-line to the mosque centre (calculated)",
    );
    await expect(page.getByLabel("Nearest gate")).toHaveCount(0);
    await expect(page.locator("main")).toContainText("Distances and ratings are indicative");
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
      ]) {
        if (path === "/hotels") await page.goto(DEV + path);
        else await open(page, path);
        if (shots) await page.screenshot({ path: `${shots}/hotels-${width}-${name}.png`, fullPage: true });
        // Clicking the view that is already on changes nothing, but React must have taken over the page to handle it.
        if (path !== "/hotels") await chip(page, path.includes("view=table") ? "Compact" : "Cards").click();
        // Real hotel names are longer than the demo ones, and one may have no space to wrap at.
        await page.evaluate(() => {
          for (const el of document.querySelectorAll("main h3, main tbody th span, main article p, main tbody td p"))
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
