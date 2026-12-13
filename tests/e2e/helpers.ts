import type { Page } from "@playwright/test";

/** Collect every request that leaves the page's own origin. */
export function trackForeignRequests(page: Page) {
  const foreign: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (!["http:", "https:"].includes(u.protocol)) return; // data:, blob:
    if (u.host !== "localhost:4173") foreign.push(r.url());
  });
  return foreign;
}

/** Collect uncaught errors and console errors. */
export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  return errors;
}

/** Wait for the intro to finish (or never start) and the page to settle. */
export async function settle(page: Page) {
  await page.waitForFunction(() => !document.documentElement.classList.contains("intro-on"), null, { timeout: 20_000 });
  await page.waitForTimeout(400);
}

/** Wait until the 3D stage has rendered frames. */
export async function stageRunning(page: Page) {
  await page.waitForFunction(() => document.documentElement.dataset.stage === "on" && Boolean((window as any).__stage), null, { timeout: 30_000 });
  await page.waitForFunction(() => ((window as any).__stage.info() as { frame: number }).frame > 5, null, { timeout: 30_000 });
}
