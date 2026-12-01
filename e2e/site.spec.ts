import { expect, test, type Page } from "@playwright/test";

const PAGES = [
  { path: "/about", h1: "About the PNR Converter", footer: "About" },
  { path: "/help", h1: "How to use the PNR Converter", footer: "Help" },
  { path: "/contact", h1: "Contact", footer: "Contact" },
  { path: "/privacy-policy", h1: "Privacy policy", footer: "Privacy" },
  { path: "/terms", h1: "Terms of use", footer: "Terms" },
];

for (const p of PAGES) {
  test(`${p.path} renders with title, canonical and footer link`, async ({ page }) => {
    const res = await page.goto(p.path);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(p.h1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `https://pnr.infinitejourney.com.pk${p.path}`,
    );
    expect((await page.title()).length).toBeGreaterThan(10);
    await expect(page.locator("footer").getByRole("link", { name: p.footer, exact: true })).toHaveAttribute(
      "href",
      p.path,
    );
  });
}

test("help page screenshots load", async ({ page }) => {
  await page.goto("/help");
  for (const img of await page.locator("figure img").all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  }
});

test("security headers on pages", async ({ request }) => {
  for (const path of ["/", "/airport/lhe", "/help"]) {
    const h = (await request.get(path)).headers();
    expect(h["content-security-policy"], path).toContain("default-src 'self'");
    expect(h["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(h["x-content-type-options"], path).toBe("nosniff");
    expect(h["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(h["x-frame-options"], path).toBe("DENY");
    expect(h["x-powered-by"], path).toBeUndefined();
  }
});

/** Collects console errors and CSP violations while running a scenario. */
async function noConsoleErrors(page: Page, scenario: () => Promise<void>) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await scenario();
  expect(errors).toEqual([]);
}

test("no console errors or CSP violations: converter, PDF, directories, pages", async ({ page }) => {
  await noConsoleErrors(page, async () => {
    await page.goto("/");
    await page.getByRole("button", { name: /Sabre Karachi/ }).click();
    await expect(page.getByText("Saudia SV 705").first()).toBeVisible();
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 60_000 }),
      page.getByRole("button", { name: "Download PDF" }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("Itinerary_QB7MNP.pdf");
    for (const path of [
      "/airports",
      "/airlines",
      "/airport/lhe",
      "/airline/pk",
      "/country/pakistan",
      "/help",
      "/contact",
    ]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
    await page.goto("/airports");
    await page.getByLabel("Search airports").fill("jed");
    await expect(page.locator("tbody tr").first()).toContainText("Jeddah");
  });
});

test("home has WebApplication and FAQPage structured data and a share image", async ({ page, request }) => {
  await page.goto("/");
  const types = (await page.locator('script[type="application/ld+json"]').allTextContents()).map(
    (t) => JSON.parse(t)["@type"],
  );
  expect(types).toEqual(expect.arrayContaining(["WebApplication", "FAQPage"]));
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(og).toMatch(/opengraph-image/);
  const img = await request.get(new URL(og!).pathname);
  expect(img.status()).toBe(200);
  expect(img.headers()["content-type"]).toBe("image/png");
});

test("contact: without an endpoint the page offers phone/WhatsApp; the API validates and refuses honestly", async ({
  page,
  request,
}) => {
  await page.goto("/contact");
  await expect(page.getByText("The online form is not available yet")).toBeVisible();
  await expect(page.locator("main").getByRole("link", { name: /WhatsApp/ })).toHaveAttribute(
    "href",
    "https://wa.me/923111147247",
  );
  const bad = await request.post("/api/contact", { data: { name: "A", reply: "x", message: "hi" } });
  expect(bad.status()).toBe(400);
  const good = await request.post("/api/contact", {
    data: { name: "Ali Raza", reply: "0300 1234567", message: "A Worldspan layout did not convert." },
  });
  expect(good.status()).toBe(503);
  expect((await good.json()).message).toMatch(/WhatsApp/);
});

test("sitemap lists the content pages", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const p of PAGES) expect(xml).toContain(`<loc>https://pnr.infinitejourney.com.pk${p.path}</loc>`);
});

test("no Content-Security-Policy issues reported by Chrome (incl. blocked eval probes)", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "DevTools protocol is Chromium-only");
  const cdp = await page.context().newCDPSession(page);
  const issues: string[] = [];
  cdp.on("Audits.issueAdded", (e) => {
    if (e.issue.code === "ContentSecurityPolicyIssue")
      issues.push(JSON.stringify(e.issue.details.contentSecurityPolicyIssueDetails));
  });
  await cdp.send("Audits.enable");
  for (const path of ["/", "/airports", "/contact", "/airport/lhe"]) {
    await page.goto(path, { waitUntil: "networkidle" });
  }
  await page.goto("/");
  await page.getByRole("button", { name: /Galileo Islamabad/ }).click();
  await expect(page.getByText("Qatar Airways QR 633").first()).toBeVisible();
  await page.locator("summary", { hasText: "Agency branding" }).click();
  await page.getByLabel("Agency name").fill("CSP Test Travels");
  expect(issues).toEqual([]);
});
