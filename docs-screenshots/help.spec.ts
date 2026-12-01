// Regenerates the screenshots used on /help: npm run build && npm run docs:screenshots
import { test } from "@playwright/test";

test.use({ viewport: { width: 1200, height: 750 }, deviceScaleFactor: 1 });

test("help screenshots", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Amadeus Lahore/ }).click();
  await page.getByText("Emirates EK 623").first().waitFor();
  await page.locator("#main > div").first().scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, 260));
  await page.screenshot({ path: "public/help/converter.png" });

  const share = page.locator("section[aria-labelledby='share-title']");
  await share.scrollIntoViewIfNeeded();
  await share.screenshot({ path: "public/help/share.png" });

  await page.getByLabel("PNR text").fill("1.ALI/MUHAMMAD MR\n1  EK 623 K 12OCT 1 LHEDXB HK1  2330 0230");
  await page.getByRole("button", { name: /Arrival date assumed/ }).click();
  const card = page.locator("section[aria-labelledby='output-title'] article").first();
  await card.scrollIntoViewIfNeeded();
  await card.screenshot({ path: "public/help/edit.png" });
});
