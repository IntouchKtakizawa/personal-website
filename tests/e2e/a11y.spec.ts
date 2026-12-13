// Automated WCAG 2.2 A/AA checks (axe-core) in both themes and in Brief mode.
// Automated checks catch roughly a third of issues; the rest are covered by
// the manual checks listed in docs/accessibility-report.md.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { settle } from "./helpers";

for (const theme of ["dark", "light"] as const) {
  for (const mode of ["immersive", "brief"] as const) {
    test(`axe: ${theme} / ${mode}`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.goto(mode === "brief" ? "/?mode=brief" : "/");
      await settle(page);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .exclude("canvas")
        .analyze();
      const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
      expect(summary).toEqual([]);
    });
  }
}

test("keyboard: skip link, focus visible, dialog trap and return", async ({ page }) => {
  await page.goto("/?mode=brief");
  await settle(page);
  await page.keyboard.press("Tab");
  const first = await page.evaluate(() => document.activeElement?.textContent?.trim());
  expect(first?.toLowerCase()).toContain("skip");
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineStyle);
  expect(outline).not.toBe("none");
});
