// Accessibility: axe rules for WCAG 2.2 A and AA on every kind of page, and keyboard use.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const DEV = "http://localhost:3101";

async function scan(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .exclude("nextjs-portal") // the development server's own badge
    .analyze();
  return violations.map((v) => `${v.id}: ${v.help} -> ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`);
}

for (const path of [
  "/",
  "/hotels",
  "/hotels/makkah",
  "/hotels/madinah",
  "/hotel/no-such-hotel",
  "/hotel/novotel-madinah",
  "/airlines",
  "/airports",
  "/airline/ek",
  "/airport/lhe",
  "/country/pakistan",
  "/help",
  "/about",
  "/contact",
  "/privacy-policy",
  "/terms",
])
  test(`${path} has no accessibility problems`, async ({ page }) => {
    await page.goto(path);
    expect(await scan(page)).toEqual([]);
  });

for (const path of [
  "/hotels",
  "/hotels/makkah",
  "/hotels/madinah?view=table",
  "/hotel/demo-five-makkah",
  "/hotel/demo-four-madinah",
])
  test(`${path} with demo hotels has no accessibility problems`, async ({ page }) => {
    await page.goto(DEV + path, { timeout: 60_000 });
    if (path.startsWith("/hotels/")) {
      const filters = page.getByRole("button", { name: /^Filters/ });
      // Repeated until React has taken over the page and the click counts.
      if (await filters.isVisible())
        await expect(async () => {
          if ((await filters.getAttribute("aria-expanded")) !== "true") await filters.click();
          await expect(filters).toHaveAttribute("aria-expanded", "true", { timeout: 500 });
        }).toPass();
      const box = page
        .getByLabel(/^Add to shortlist/)
        .filter({ visible: true })
        .first();
      await box.check();
      await expect(page.getByRole("region", { name: "Shortlist" })).toBeVisible();
    }
    expect(await scan(page)).toEqual([]);
  });

test("keyboard: skip link first, and every stop on a hotel page shows its focus", async ({ page }) => {
  await page.goto(DEV + "/hotel/demo-four-madinah", { timeout: 60_000 });
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  const seen: string[] = [];
  const unmarked: string[] = [];
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    const r = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body || el.tagName === "NEXTJS-PORTAL") return null;
      const s = getComputedStyle(el);
      return {
        name: (el.getAttribute("aria-label") ?? el.textContent ?? "").trim() || el.tagName,
        marked: (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || /[1-9]\d*px/.test(s.boxShadow),
      };
    });
    if (!r) continue;
    seen.push(r.name);
    if (!r.marked) unmarked.push(r.name);
  }
  expect(seen.join("|")).toContain("Back to Madinah hotels");
  expect(seen).toEqual(expect.arrayContaining(["Share via WhatsApp", "Download PDF", "Copy text", "Open in maps"]));
  expect(unmarked).toEqual([]);
});
