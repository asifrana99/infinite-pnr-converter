import { expect, test, type Page } from "@playwright/test";

const shots = process.env.SCREENSHOT_DIR;
const snap = async (page: Page, name: string) => {
  if (shots) await page.screenshot({ path: `${shots}/${test.info().project.name}-${name}.png`, fullPage: false });
};
const SMALL = { iata: "BDN", city: "Badin" };

test("airports: first 120 rows are in the server HTML; searching LHE finds Lahore first", async ({ page, request }) => {
  const html = await (await request.get("/airports")).text();
  expect((html.match(/aria-label="Copy code [A-Z]{3}"/g) ?? []).length).toBe(120);

  await page.goto("/airports");
  await expect(page.getByRole("status").filter({ hasText: /Showing 120 of 9,054 airports/ })).toBeVisible();
  await page.getByLabel("Search airports").fill("LHE");
  const firstRow = page.locator("tbody tr").first();
  await expect(firstRow).toContainText("Lahore");
  await expect(firstRow).toContainText("Allama Iqbal International Airport");
  await expect(firstRow.getByRole("link")).toHaveAttribute("href", "/airport/lhe");
  await snap(page, "airports-search");
});

test("airports: filters, sort, size tags and show more", async ({ page }) => {
  await page.goto("/airports");
  await page.getByLabel("Country", { exact: true }).selectOption("PK");
  await expect(page.getByRole("status")).toContainText(/of \d+ airports/);
  await page.getByLabel("Search airports").fill(SMALL.iata);
  await expect(page.locator("tbody tr").first()).toContainText(SMALL.city);
  await expect(
    page
      .locator("tbody tr")
      .first()
      .getByText(/Small|Heliport|Seaplane/),
  ).toBeVisible();
  await page.getByLabel("Search airports").fill("");
  await page.getByLabel("Country", { exact: true }).selectOption("");
  await page.getByLabel("Airport size").selectOption("major");
  await expect(page.getByRole("status")).toContainText("of 4,571 airports");
  await page.getByLabel("Sort by").selectOption("code");
  await expect(page.locator("tbody tr").first().locator("button")).toHaveText(/^AA/);
  await page.getByRole("button", { name: /Show 120 more/ }).click();
  await expect(page.locator("tbody tr")).toHaveCount(240);
});

test("airlines: searching EK finds Emirates first; copy code on click", async ({ page, context, browserName }) => {
  await page.goto("/airlines");
  await page.getByLabel("Search airlines").fill("EK");
  const first = page.locator("main ul li").first();
  await expect(first).toContainText("Emirates");
  await expect(first).toContainText("UAE");
  if (browserName === "chromium") {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await first.getByRole("button", { name: "Copy code EK" }).click();
    await expect(first.getByRole("button", { name: "EK copied" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("EK");
  }
  await page.getByLabel("Search airlines").fill("");
  await page.getByLabel("Country", { exact: true }).selectOption("PK");
  await expect(page.locator("main ul li").filter({ hasText: "Airblue" })).toBeVisible();
  await expect(page.locator("main ul li").filter({ hasText: "Fly Jinnah" })).toBeVisible();
  await snap(page, "airlines-pk");
});

test("airline page: facts, structured data, canonical; uppercase URL redirects", async ({ page }) => {
  await page.goto("/airline/ek");
  await expect(page).toHaveURL(/\/airline\/ek$/);
  await expect(page).toHaveTitle("Emirates (EK) – Airline code, ICAO and country");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Emirates");
  await expect(page.locator("dl")).toContainText("UAE");
  await expect(page.locator("dl")).toContainText("United Arab Emirates");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://pnr.infinitejourney.com.pk/airline/ek",
  );
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.map((t) => JSON.parse(t)["@type"])).toEqual(expect.arrayContaining(["Airline", "BreadcrumbList"]));
  await expect(
    page.getByRole("link", { name: /More airlines|All airlines and airports in United Arab Emirates/ }).first(),
  ).toBeVisible();
});

test("airport page: time zone, live local time, map link; small fields 404", async ({ page }) => {
  await page.goto("/airport/lhe");
  await expect(page).toHaveTitle("Lahore (LHE) – Airport code, ICAO and time zone");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lahore (LHE)");
  const facts = page.locator("dl");
  await expect(facts).toContainText("OPLA");
  await expect(facts).toContainText("Asia/Karachi");
  await expect(facts).toContainText("UTC+5, no daylight saving");
  await expect(facts.getByText(/\(UTC\+5\)/)).toBeVisible();
  await expect(page.getByRole("link", { name: "View on OpenStreetMap" })).toHaveAttribute("href", /openstreetmap\.org/);
  const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
  expect(ld.find((d) => d["@type"] === "Airport")).toMatchObject({ iataCode: "LHE", icaoCode: "OPLA" });
  await snap(page, "airport-lhe");

  const res = await page.goto(`/airport/${SMALL.iata.toLowerCase()}`);
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "We could not find that page" })).toBeVisible();
});

test("London (LHR) shows its daylight-saving offsets", async ({ page }) => {
  await page.goto("/airport/lhr");
  await expect(page.locator("dl")).toContainText("UTC+0 in January, UTC+1 in July");
});

test("country page lists airlines and airports", async ({ page }) => {
  await page.goto("/country/pakistan");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pakistan");
  await expect(page.getByRole("link", { name: /Pakistan International Airlines/ })).toHaveAttribute(
    "href",
    "/airline/pk",
  );
  await expect(page.getByRole("link", { name: "Allama Iqbal International Airport" })).toHaveAttribute(
    "href",
    "/airport/lhe",
  );
  await snap(page, "country-pk");
});

test("sitemap and robots are served", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect((xml.match(/<url>/g) ?? []).length).toBeGreaterThan(5000);
  expect(xml).toContain("<loc>https://pnr.infinitejourney.com.pk/airport/lhe</loc>");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Sitemap: https://pnr.infinitejourney.com.pk/sitemap.xml");
});

/** Clicks a main-nav link; on phones the links sit behind the menu button. */
async function navTo(page: Page, label: string) {
  const nav = page.getByRole("navigation", { name: "Main" });
  const menu = nav.getByRole("button", { name: "Open menu" });
  if (await menu.isVisible()) await menu.click();
  await nav.getByRole("link", { name: label, exact: true }).click();
}

test("header: logo, and navigation to directories, About and Contact (menu on phones)", async ({ page }) => {
  await page.goto("/");
  const logo = page.locator("header").getByRole("img", { name: "Infinite Journey" });
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  await navTo(page, "Airports");
  await expect(page).toHaveURL(/\/airports$/);
  await navTo(page, "Airlines");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Airline codes directory");
  await navTo(page, "About");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("About the PNR Converter");
  await navTo(page, "Contact");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contact");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "Close menu" })).toHaveCount(
    0,
  );
});

test("footer shows the white logo", async ({ page }) => {
  await page.goto("/about");
  const logo = page.locator("footer").getByRole("img", { name: "Infinite Journey" });
  await logo.scrollIntoViewIfNeeded();
  await expect.poll(() => logo.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
});

test("uppercase codes redirect (308); unknown codes are real 404s", async ({ request }) => {
  const r = await request.get("/airline/EK", { maxRedirects: 0 });
  expect(r.status()).toBe(308);
  expect(r.headers()["location"]).toMatch(/\/airline\/ek$/);
  for (const path of ["/airport/zzz", "/airline/q0", "/country/atlantis"]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(404);
    expect(await res.text(), path).toContain("Page not found");
  }
});
