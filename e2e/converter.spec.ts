import { expect, test, type Page } from "@playwright/test";

const shots = process.env.SCREENSHOT_DIR;
const snap = async (page: Page, name: string) => {
  if (shots) await page.screenshot({ path: `${shots}/${test.info().project.name}-${name}.png`, fullPage: true });
};
const output = (page: Page) => page.locator("section[aria-labelledby='output-title']");
const input = (page: Page) => page.getByLabel("PNR text");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

const SAMPLES = [
  { button: /Amadeus Lahore/, badge: "Amadeus · likely", flight: "Emirates EK 623", extra: "Outbound" },
  { button: /Sabre Karachi/, badge: "Sabre · likely", flight: "Saudia SV 705", extra: "Change of airport" },
  {
    button: /Galileo Islamabad/,
    badge: "Galileo / Travelport · likely",
    flight: "Qatar Airways QR 633",
    extra: "Connection in Doha",
  },
  {
    button: /Worldspan Lahore/,
    badge: "Worldspan · likely",
    flight: "Turkish Airlines TK 715",
    extra: "Connection in Istanbul",
  },
];

for (const s of SAMPLES) {
  test(`sample converts: ${s.badge}`, async ({ page }) => {
    await page.getByRole("button", { name: s.button }).click();
    await expect(page.getByText(s.badge)).toBeVisible();
    await expect(output(page).getByText(s.flight).first()).toBeVisible();
    await expect(output(page).getByText(s.extra).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: /Check these/ })).toHaveCount(0);
    await expect(page.locator("#pnr-status")).toContainText("flights");
    await expect(page.locator("#pnr-status")).not.toContainText(/error|warning/);
    await snap(page, s.badge.split(" ")[0].toLowerCase());
  });
}

test("live conversion while typing, no Convert click needed", async ({ page }) => {
  await input(page).fill("1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100");
  await expect(output(page).getByText("Emirates EK 621")).toBeVisible();
  await expect(output(page).getByText(/Lahore \(LHE\) 09:00 → Dubai \(DXB\) 11:00/)).toBeVisible();
  await expect(page.locator("#pnr-status")).toContainText("1 flight");
});

test("layouts, text view, copy and .txt download", async ({ page, context, browserName }) => {
  await page.getByRole("button", { name: /Amadeus Lahore/ }).click();
  await expect(output(page).getByText("Emirates EK 623").first()).toBeVisible();

  await page.getByLabel("Layout").selectOption("three-lines");
  await expect(
    output(page)
      .getByText(/^Depart: Lahore \(LHE\)/)
      .first(),
  ).toBeVisible();
  await page.getByLabel("Layout").selectOption("table");
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    await expect(output(page).getByRole("table")).toBeVisible();
    await expect(output(page).getByRole("columnheader", { name: "Departs" })).toBeVisible();
  } else {
    // Tablets and phones get stacked cards instead of the table.
    await expect(output(page).getByRole("table")).toHaveCount(0);
    await expect(output(page).getByRole("article").first()).toBeVisible();
  }
  await snap(page, "table");

  await page.getByRole("button", { name: "Text", exact: true }).click();
  const pre = page.getByLabel("Itinerary as plain text");
  await expect(pre).toContainText("INFINITE JOURNEY");
  await expect(pre).toContainText("Booking reference: 7XK2QA");

  if (browserName === "chromium") {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByRole("button", { name: /Copy itinerary/ }).click();
    await expect(page.getByRole("button", { name: /Copied/ })).toBeVisible();
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    expect(clip).toContain("Passengers: Mr Muhammad Ali, Mrs Ayesha Ali");
  }

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /Download \.txt/ }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("Itinerary_7XK2QA.txt");
});

test("assumed arrival date can be confirmed and the flag clears", async ({ page }) => {
  await input(page).fill("1  EK 623 K 12OCT 1 LHEDXB HK1  2330 0230");
  const chip = output(page).getByRole("button", { name: /Arrival date assumed/ });
  await expect(chip).toBeVisible();
  await chip.click();
  await page.getByLabel("Arrival date").selectOption("1");
  await page.getByRole("button", { name: "Save and recalculate" }).click();
  await expect(chip).toHaveCount(0);
  await expect(output(page).getByText("Edited by you")).toBeVisible();
});

test("editing an airport recalculates", async ({ page }) => {
  await input(page).fill("1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100\n2  EK 003 K 12OCT 1 DXBLHR HK1  1520 1935");
  await expect(output(page).getByText(/London \(LHR\)/)).toBeVisible();
  await output(page).getByRole("button", { name: "Edit" }).nth(1).click();
  await page.getByLabel("To", { exact: true }).fill("MAN");
  await page.getByRole("button", { name: "Save and recalculate" }).click();
  await expect(output(page).getByText(/Manchester \(MAN\)/)).toBeVisible();
});

test("issues panel explains a bad line and jumps to it", async ({ page }) => {
  await input(page).fill("1.ALI/MUHAMMAD MR\n1 EK 621K 12OCT M LHEDXB*HK1");
  await expect(page.getByText("Flight line not recognised")).toBeVisible();
  await page.getByRole("button", { name: "Show line 2 in the input" }).click();
  const selected = await input(page).evaluate((el: HTMLTextAreaElement) =>
    el.value.slice(el.selectionStart, el.selectionEnd),
  );
  expect(selected).toBe("1 EK 621K 12OCT M LHEDXB*HK1");
  await snap(page, "issues");
});

test("agency branding carries into the output and is remembered", async ({ page }) => {
  await page.locator("summary", { hasText: "Agency branding" }).click();
  await page.getByLabel("Agency name").fill("Test Travels");
  await page.getByLabel("Note for the client (optional)").fill("Reach the airport 3 hours early.");
  await page.getByRole("button", { name: /Galileo Islamabad/ }).click();
  await expect(output(page).getByText("Test Travels").first()).toBeVisible();
  await expect(output(page).getByText("Reach the airport 3 hours early.")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /Galileo Islamabad/ }).click();
  await expect(output(page).locator("header").getByText("Test Travels")).toBeVisible();
});

test("display options change the output and reset", async ({ page }) => {
  await page.getByRole("button", { name: /Amadeus Lahore/ }).click();
  await page.locator("summary", { hasText: "Display options" }).click();
  await page.getByLabel("12-hour clock").check();
  await expect(
    output(page)
      .getByText(/4:50 AM/)
      .first(),
  ).toBeVisible();
  await page.getByLabel("Mask passenger names").check();
  await expect(output(page).getByText(/Mr M\*+ A\*+/)).toBeVisible();
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(output(page).getByText(/04:50/).first()).toBeVisible();
});

test("privacy: converting sends nothing to any server", async ({ page }) => {
  const requests: { url: string; method: string; body: string }[] = [];
  page.on("request", (r) => requests.push({ url: r.url(), method: r.method(), body: r.postData() ?? "" }));
  await input(page).fill("1.SECRET/PASSENGER MR\n1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100");
  await expect(output(page).getByText("Emirates EK 621")).toBeVisible();
  // Only same-origin GETs (scripts, Next prefetch); no request carries any PNR text.
  for (const r of requests) {
    expect(r.url.startsWith("http://localhost:3100/") || r.url.startsWith("data:"), r.url).toBe(true);
    expect(r.method, r.url).toBe("GET");
    expect(decodeURIComponent(r.url) + r.body).not.toMatch(/SECRET|LHEDXB/);
  }
  await snap(page, "home");
});

test("real Amadeus PNR layout (hyphen routes, header, FA/SSR lines) converts in the UI", async ({ page }) => {
  const fs = await import("node:fs");
  const pnr = fs.readFileSync("tests/fixtures/amadeus-real-1.txt", "utf8");
  await page.getByLabel("PNR text").fill(pnr);
  await expect(page.getByText("Amadeus · likely")).toBeVisible();
  for (const f of ["Qatar Airways QR 629", "Qatar Airways QR 001", "Qatar Airways QR 004", "Qatar Airways QR 628"])
    await expect(output(page).getByText(f).first()).toBeVisible();
  await expect(output(page).getByText("2 adults, 1 infant")).toBeVisible();
  await expect(output(page).getByText("157-0000000001")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Check these/ })).toHaveCount(0);
  const body = await output(page).innerText();
  expect(body).not.toMatch(/XX0000001|DOCS|285,000/);
  await page.locator("summary", { hasText: "Display options" }).click();
  await page.getByLabel("Show fare").check();
  await expect(output(page).getByText(/Fare PKR 285,000/)).toBeVisible();
  await page.getByLabel("Show fare").uncheck();
  await page.locator("summary", { hasText: "Display options" }).click();
  await snap(page, "real-amadeus");
});
