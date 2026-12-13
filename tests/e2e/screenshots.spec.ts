// Screenshots of both themes at the six required widths: the top of the
// immersive page (stage running) and the full page in Brief mode.
import { test } from "@playwright/test";
import { settle } from "./helpers";

const widths = [390, 430, 768, 1024, 1440, 1920];
const themes = ["dark", "light"] as const;

for (const theme of themes) {
  for (const width of widths) {
    test(`${theme} @ ${width}`, async ({ page }) => {
      test.setTimeout(90_000);
      const height = width < 768 ? 844 : width < 1100 ? 1024 : width >= 1920 ? 1080 : 900;
      await page.setViewportSize({ width, height });
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.goto("/");
      await settle(page);
      await page.waitForTimeout(3500); // let screenshots fade in on the stage
      await page.screenshot({ path: `test-results/screens/${theme}-${width}-top.png` });
      await page.goto("/?mode=brief");
      await settle(page);
      await page.screenshot({ path: `test-results/screens/${theme}-${width}-brief-full.png`, fullPage: true });
    });
  }
}
