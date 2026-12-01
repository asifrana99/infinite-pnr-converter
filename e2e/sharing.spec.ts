import fs from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { extractText, getDocumentProxy } from "unpdf";
import { EIGHT_FLIGHTS, EIGHT_SEGMENTS } from "../tests/fixtures/eight-segments";

const shots = process.env.SCREENSHOT_DIR;
const output = (page: Page) => page.locator("section[aria-labelledby='output-title']");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("8-segment, multi-passenger PDF downloads, paginates and has real text", async ({ page }) => {
  const requests: { url: string; method: string }[] = [];
  page.on("request", (r) => requests.push({ url: r.url(), method: r.method() }));
  await page.getByLabel("PNR text").fill(EIGHT_SEGMENTS);
  await expect(output(page).getByText("Pakistan International Airlines PK 744")).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 60_000 }),
    page.getByRole("button", { name: "Download PDF" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("Itinerary_8SEGPX.pdf");
  const buf = fs.readFileSync((await download.path())!);
  expect(buf.subarray(0, 5).toString()).toBe("%PDF-");

  const { totalPages, text } = await extractText(await getDocumentProxy(new Uint8Array(buf)), { mergePages: false });
  const pages = (text as string[]).map((t) => t.replace(/\s+/g, " "));
  expect(totalPages).toBeGreaterThanOrEqual(2);
  pages.forEach((p, i) => expect(p).toContain(`Page ${i + 1} of ${totalPages}`));
  const all = pages.join(" ");
  for (const f of EIGHT_FLIGHTS) expect(all).toContain(f);
  expect(all).toContain("Mrs Fatimazahra Abdulrahmanalhashimi");
  expect(all).toContain("Maryam Abdulrahmanalhashimi (infant)");
  expect(all).toContain("Booking reference 8SEGPX");

  // Building the PDF fetched only our own scripts and fonts: nothing was uploaded.
  for (const r of requests) {
    expect(
      r.url.startsWith("http://localhost:3100/") || r.url.startsWith("blob:") || r.url.startsWith("data:"),
      r.url,
    ).toBe(true);
    expect(r.method, r.url).toBe("GET");
  }
});

test("WhatsApp share link carries the itinerary; client number is normalised", async ({ page }) => {
  await page.getByRole("button", { name: /Galileo Islamabad/ }).click();
  const link = page.getByRole("link", { name: "Share via WhatsApp" });
  await expect(link).toHaveAttribute("target", "_blank");
  let href = (await link.getAttribute("href"))!;
  expect(href.startsWith("https://wa.me/?text=")).toBe(true);
  const msg = decodeURIComponent(href.split("?text=")[1]);
  expect(msg.split("\n").slice(0, 4)).toEqual([
    "✈️ *INFINITE JOURNEY*",
    "*FLIGHT ITINERARY*",
    "",
    "Passenger: Ahmed Raza",
  ]);
  expect(msg).toContain("Islamabad → Doha\nAirline: Qatar Airways\nFlight: QR 633");
  expect(msg).toContain("For bookings and assistance:\n03111 147 247\ninfinitejourney.com.pk");
  expect(msg.toLowerCase()).not.toContain("attach");

  await page.getByLabel("Client WhatsApp number (optional)").fill("0300 1234567");
  href = (await link.getAttribute("href"))!;
  expect(href.startsWith("https://wa.me/923001234567?text=")).toBe(true);
  await page.getByLabel("Client WhatsApp number (optional)").fill("123");
  await expect(link).toHaveAttribute("aria-disabled", "true");
  await expect(page.getByText(/Enter the number with country code/)).toBeVisible();
});

test("Copy WhatsApp message puts the §11 text on the clipboard", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "clipboard permissions are Chromium-only in Playwright");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: /Worldspan Lahore/ }).click();
  await page.getByRole("button", { name: "Copy WhatsApp message" }).click();
  await expect(page.getByText("WhatsApp message copied.")).toBeVisible();
  // Windows returns clipboard text with CRLF line endings.
  const clip = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");
  expect(clip.startsWith("✈️ *INFINITE JOURNEY*\n*FLIGHT ITINERARY*")).toBe(true);
  expect(clip).toContain("Flight: TK 715");
});

test("print shows only the branded itinerary", async ({ page }) => {
  await page.getByRole("button", { name: /Amadeus Lahore/ }).click();
  await expect(output(page).getByText("Emirates EK 623").first()).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByLabel("PNR text")).toBeHidden();
  await expect(page.getByRole("heading", { name: "Send to your client" })).toBeHidden();
  await expect(page.getByRole("heading", { name: "How it works" })).toBeHidden();
  await expect(page.locator("footer").last()).toBeHidden();
  const edits = output(page).getByRole("button", { name: "Edit", includeHidden: true });
  await expect(edits).toHaveCount(4);
  for (const b of await edits.all()) await expect(b).toBeHidden();
  await expect(output(page).getByText("Flight itinerary", { exact: true })).toBeVisible();
  await expect(output(page).getByText("Emirates EK 004").first()).toBeVisible();
  if (shots) await page.screenshot({ path: `${shots}/${test.info().project.name}-print.png`, fullPage: true });
});
