// Runs in Chromium and WebKit: the page works, reads, and stays on its own origin.
import { expect, test } from "@playwright/test";
import { settle, trackErrors, trackForeignRequests } from "./helpers";

test("loads, hydrates and makes no third-party requests", async ({ page }) => {
  const foreign = trackForeignRequests(page);
  const errors = trackErrors(page);
  await page.goto("/");
  await settle(page);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Kenta");
  expect(await page.locator("main section[id]").count()).toBeGreaterThanOrEqual(11);
  // Scroll the whole page so every lazy scene and image is requested.
  for (let y = 0; y < 30; y++) {
    await page.mouse.wheel(0, 1200);
    await page.waitForTimeout(80);
  }
  await page.waitForTimeout(1500);
  expect(foreign).toEqual([]);
  expect(errors.filter((e) => !/THREE\.Clock|WebGL|GPU stall|GL Driver/i.test(e))).toEqual([]);
});

test("ships JSON-LD and real content without JavaScript", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/");
  const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(JSON.parse(ld ?? "{}")["@context"]).toBe("https://schema.org");
  await expect(page.locator("#work")).toContainText("StageWrite");
  await expect(page.locator("#contact")).toBeVisible();
  await expect(page.locator(".intro")).toBeHidden(); // never shown without JS
  await ctx.close();
});
