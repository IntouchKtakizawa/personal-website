import { expect, test } from "@playwright/test";
import { settle, stageRunning, trackErrors } from "./helpers";

// The 3D stage canvas (the Snake game has its own canvas).
const STAGE_CANVAS = "canvas:not([aria-label='Snake game board'])";

test.describe("interface", () => {
  test("nav jumps to sections and marks the active one", async ({ page }) => {
    await page.goto("/");
    await settle(page);
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /Theatre/ }).click();
    await expect(page).toHaveURL(/#theatre$/);
    await expect(page.locator("#theatre")).toBeInViewport({ ratio: 0.2 });
  });

  test("project filters narrow the list and announce it", async ({ page }) => {
    await page.goto("/#work");
    await settle(page);
    const cards = page.locator("#work article:visible");
    const all = await cards.count();
    await page.getByRole("group", { name: "Filter projects by category" }).getByRole("button", { name: "Game dev" }).click();
    await expect.poll(async () => cards.count()).toBeLessThan(all);
    await expect(page.locator(".filter-status")).not.toBeEmpty();
  });

  test("inspecting a project opens a dialog that returns focus on close", async ({ page }) => {
    await page.goto("/#work");
    await settle(page);
    const inspect = page.getByRole("button", { name: /Inspect StageWrite/ }).first();
    await inspect.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("StageWrite");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(inspect).toBeFocused();
  });

  test("lighting console fires cues", async ({ page }) => {
    await page.goto("/#theatre");
    await settle(page);
    await page.getByRole("button", { name: /Spotlight/ }).click();
    await expect(page.locator(".console-status")).toContainText("Q3");
    await page.getByRole("button", { name: /^GO/ }).click();
    await expect(page.locator(".console-status")).toContainText("Q4");
  });

  test("theme toggle switches and persists", async ({ page }) => {
    await page.goto("/");
    await settle(page);
    const before = await page.evaluate(() => document.documentElement.dataset.theme);
    await page.getByRole("button", { name: /Switch to (light|dark) theme/ }).click();
    const after = await page.evaluate(() => document.documentElement.dataset.theme);
    expect(after).not.toBe(before);
    await page.reload();
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(after);
  });
});

test.describe("fallbacks", () => {
  test("Brief mode has no canvas and no intro", async ({ page }) => {
    await page.goto("/?mode=brief");
    await expect(page.locator(".intro")).toHaveCount(0);
    await page.waitForTimeout(1500);
    await expect(page.locator(STAGE_CANVAS)).toHaveCount(0);
    await expect(page.locator("#work")).toContainText("StageWrite");
  });

  test("Static quality keeps the 2D fallbacks", async ({ page }) => {
    await page.goto("/?quality=static");
    await settle(page);
    await expect(page.locator(STAGE_CANVAS)).toHaveCount(0);
    await expect(page.locator(".theatre-svg")).toBeVisible();
  });

  test("no WebGL: the page still works and never traps the visitor", async ({ page }) => {
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      (HTMLCanvasElement.prototype as any).getContext = function (this: HTMLCanvasElement, type: string, ...a: unknown[]) {
        if (/webgl/.test(type)) return null;
        return (orig as any).call(this, type, ...a);
      };
    });
    const errors = trackErrors(page);
    await page.goto("/");
    await settle(page);
    await expect(page.locator(STAGE_CANVAS)).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.dataset.stage)).not.toBe("on");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(errors.filter((e) => !/WebGL/i.test(e))).toEqual([]);
  });

  test("reduced motion skips the intro animation", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto("/");
    await page.waitForFunction(() => !document.documentElement.classList.contains("intro-on"), null, { timeout: 3000 });
    await ctx.close();
  });

  test("survives a lost WebGL context and restores it", async ({ page }) => {
    await page.goto("/");
    await settle(page);
    await stageRunning(page);
    await page.evaluate(() => (window as any).__stage.loseContext());
    await page.waitForFunction(() => document.documentElement.dataset.stage === "off");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.evaluate(() => (window as any).__stage.restoreContext());
    await page.waitForFunction(() => document.documentElement.dataset.stage === "on", null, { timeout: 20_000 });
  });

  test("a missing screenshot leaves a blank screen, not a broken page", async ({ page }) => {
    await page.route("**/images/projects/stagewrite*", (r) => r.fulfill({ status: 404, body: "" }));
    const errors = trackErrors(page);
    await page.goto("/");
    await settle(page);
    await stageRunning(page);
    expect(errors.filter((e) => !/404|Failed to load resource|THREE\.Clock|GPU stall/i.test(e))).toEqual([]);
  });
});
