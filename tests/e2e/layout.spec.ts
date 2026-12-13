// Responsive layout regression tests (v3.1): the viewport matrix from the brief,
// in immersive and static modes. They check the things a screenshot can't
// assert: no horizontal scroll, nothing wider than the viewport, no clipped
// text inside the cards / console / plates, readable type, and touch targets.
import { expect, test, type Page } from "@playwright/test";
import { settle, trackErrors } from "./helpers";

const VIEWPORTS = [
  { name: "small phone", width: 375, height: 667 },
  { name: "phone", width: 390, height: 844 },
  { name: "large phone", width: 430, height: 932 },
  { name: "phone landscape", width: 844, height: 390 },
  { name: "tablet portrait", width: 768, height: 1024 },
  { name: "tablet landscape", width: 1024, height: 768 },
  { name: "laptop", width: 1280, height: 800 },
  { name: "desktop", width: 1440, height: 900 },
  { name: "large desktop", width: 1920, height: 1080 },
];

/** Elements whose own text/box is clipped (content wider than the box, overflow hidden or not wrapped). */
async function clipped(page: Page, selector: string) {
  return page.evaluate((sel) => {
    const out: string[] = [];
    document.querySelectorAll<HTMLElement>(sel).forEach((el) => {
      if (el.offsetParent === null) return; // hidden
      if (el.scrollWidth > el.clientWidth + 1) out.push(`${el.tagName.toLowerCase()}.${el.className} "${(el.textContent ?? "").trim().slice(0, 40)}" ${el.scrollWidth}>${el.clientWidth}`);
    });
    return out;
  }, selector);
}

for (const quality of ["high", "static"] as const) {
  for (const vp of VIEWPORTS) {
    test(`layout holds at ${vp.name} ${vp.width}×${vp.height} (${quality})`, async ({ page }) => {
      const errors = trackErrors(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`/?quality=${quality}`);
      await settle(page);

      // No unintended horizontal scroll, at the top and after scrolling the whole page.
      for (const id of ["top", "work", "theatre", "now", "contact"]) {
        await page.evaluate((id) => document.getElementById(id)?.scrollIntoView({ block: "start", behavior: "instant" }), id);
        await page.waitForTimeout(150);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `horizontal overflow in #${id}`).toBeLessThanOrEqual(0);
      }

      // Nothing visible pokes out of the viewport on the right.
      const wide = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const bad: string[] = [];
        document.querySelectorAll<HTMLElement>("main *").forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return;
          const cs = getComputedStyle(el);
          if (cs.position === "fixed" || cs.visibility === "hidden") return;
          if (el.closest(".sr-only, [hidden], .stage-canvas, .marquee, pre, .terminal, .project-media")) return;
          if (r.right > vw + 1 && r.left < vw) bad.push(`${el.tagName.toLowerCase()}.${el.className} right=${Math.round(r.right)}`);
        });
        return bad.slice(0, 8);
      });
      expect(wide).toEqual([]);

      // Cards, plates, console: no clipped content.
      await page.evaluate(() => document.getElementById("work")?.scrollIntoView({ behavior: "instant" }));
      expect(await clipped(page, ".project, .project-body, .status, .stack li, .project-actions .btn")).toEqual([]);
      await page.evaluate(() => document.getElementById("theatre")?.scrollIntoView({ behavior: "instant" }));
      expect(await clipped(page, ".console, .cue-btn, .go-btn, .console-status, .fade-label")).toEqual([]);
      await page.evaluate(() => document.getElementById("now")?.scrollIntoView({ behavior: "instant" }));
      expect(await clipped(page, ".dash, .now-list li, .next-list li")).toEqual([]);

      expect(errors.filter((e) => !/THREE\.Clock|WebGL|GPU stall|GL Driver/i.test(e))).toEqual([]);
    });
  }
}

test.describe("theatre console", () => {
  for (const vp of [VIEWPORTS[0], VIEWPORTS[1], VIEWPORTS[4], VIEWPORTS[7]]) {
    test(`controls are usable at ${vp.width}×${vp.height}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/?quality=high");
      await settle(page);
      await page.evaluate(() => document.querySelector(".console")?.scrollIntoView({ block: "center", behavior: "instant" }));
      const go = page.getByRole("button", { name: /^GO/ });
      await expect(go).toBeVisible();
      // Touch targets: every cue key, the GO key and the slider are at least 44 px tall.
      for (const loc of [go, ...(await page.locator(".cue-btn").all())]) {
        const box = await loc.boundingBox();
        expect(box!.height).toBeGreaterThanOrEqual(43.5);
      }
      const slider = await page.locator(".fade-control input").boundingBox();
      expect(slider!.height).toBeGreaterThanOrEqual(24);
      // The console never overlaps the stage window on narrow screens: stage first, console beneath.
      if (vp.width <= 1020) {
        const stage = await page.locator('[data-stage="theatre"]').boundingBox();
        const desk = await page.locator(".console").boundingBox();
        expect(desk!.y).toBeGreaterThanOrEqual(stage!.y + stage!.height - 1);
      }
      // All five cues fire and update the live status.
      for (let i = 0; i < 5; i++) {
        await page.locator(".cue-btn").nth(i).click();
        await expect(page.locator(".cue-btn").nth(i)).toHaveAttribute("aria-pressed", "true");
      }
      await go.click();
      await expect(page.locator(".cue-btn").nth(0)).toHaveAttribute("aria-pressed", "true"); // wraps Q5 → Q1
    });
  }
});

test("now & next: boards carry short labels, the full text is HTML, mobile stacks", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?quality=high");
  await settle(page);
  // The 3D window collapses on narrow screens; both plates are stacked and readable.
  await expect(page.locator('[data-stage="now"]')).toBeHidden();
  const plates = await page.locator(".section--now .dash").all();
  expect(plates).toHaveLength(2);
  const [a, b] = await Promise.all(plates.map((p) => p.boundingBox()));
  expect(b!.y).toBeGreaterThan(a!.y + a!.height - 1);
  const fs = await page.locator(".section--now .now-list li").first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(fs).toBeGreaterThanOrEqual(15);
});

test("project cards: consistent footer alignment per row and responsive grid", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?quality=low");
  await settle(page);
  const rows = await page.evaluate(() => {
    const cards = [...document.querySelectorAll<HTMLElement>("#project-grid .project")].filter((c) => c.offsetParent);
    const byTop = new Map<number, number[]>();
    cards.forEach((c) => {
      const r = c.getBoundingClientRect();
      const key = Math.round(r.top + scrollY);
      byTop.set(key, [...(byTop.get(key) ?? []), Math.round(r.bottom + scrollY)]);
    });
    return [...byTop.values()];
  });
  // Cards in the same row share a bottom edge (grid stretch), so actions line up.
  for (const bottoms of rows) expect(new Set(bottoms).size).toBe(1);
  await page.setViewportSize({ width: 390, height: 844 });
  const cols = await page.evaluate(() => getComputedStyle(document.getElementById("project-grid")!).gridTemplateColumns.split(" ").length);
  expect(cols).toBe(1);
});

test("quick list keeps its row layout (summary readable, titles unbroken)", async ({ page }) => {
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(vp);
    await page.goto("/?quality=low");
    await settle(page);
    await page.getByRole("button", { name: "Quick list" }).click();
    const r = await page.evaluate(() => {
      const rows = [...document.querySelectorAll<HTMLElement>(".work-body--list .project-grid .project")].filter((e) => e.offsetParent);
      return rows.map((row) => {
        const t = row.querySelector<HTMLElement>(".project-title")!;
        const s = row.querySelector<HTMLElement>(".project-summary")!;
        const lineH = parseFloat(getComputedStyle(t).lineHeight) || 24;
        return { summaryW: s.getBoundingClientRect().width, titleLines: Math.round(t.getBoundingClientRect().height / lineH), titleClip: t.scrollWidth > t.clientWidth + 1 };
      });
    });
    expect(r.length).toBeGreaterThan(5);
    for (const row of r) {
      expect(row.summaryW).toBeGreaterThanOrEqual(vp.width > 760 ? 300 : 280);
      expect(row.titleClip).toBe(false);
      expect(row.titleLines).toBeLessThanOrEqual(2);
    }
  }
});

test("phone camera stays on the right station near Skills, Now and Contact", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?quality=high");
  await settle(page);
  await page.waitForFunction(() => (window as any).__stage, null, { timeout: 30_000 });
  const expected: Record<string, number> = { work: 2, skills: 8, now: 9, contact: 10 };
  for (const [id, idx] of Object.entries(expected)) {
    await page.evaluate((id) => {
      const win = document.querySelector<HTMLElement>(`[data-stage="${id}"]`);
      const el = win && win.offsetHeight > 0 ? win : document.getElementById(id)!;
      el.scrollIntoView({ block: id === "now" ? "start" : "center", behavior: "instant" });
    }, id);
    await page.waitForTimeout(700);
    const scroll = await page.evaluate(() => ((window as any).__stage.info() as { scroll: number }).scroll);
    expect(Math.abs(scroll - idx), `${id}: live.scroll=${scroll}`).toBeLessThan(0.35);
  }
});

test("Auto quality does not step down just because the stage is idling", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/"); // no ?quality: the runtime governor is in charge
  await settle(page);
  await page.waitForFunction(() => (window as any).__stage, null, { timeout: 30_000 });
  await page.evaluate(() => document.getElementById("theatre")?.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(3000); // past the 2.5 s active window: now idling at 30 fps
  const before = await page.evaluate(() => document.documentElement.dataset.tier);
  await page.waitForTimeout(20_000); // enough for two decline-cooldown cycles
  const after = await page.evaluate(() => document.documentElement.dataset.tier);
  expect(after).toBe(before);
  // And the idle rate really is lower than the active one (GPU saved while reading).
  const rate = async () => {
    const f0 = await page.evaluate(() => ((window as any).__stage.info() as { frame: number }).frame);
    await page.waitForTimeout(2000);
    const f1 = await page.evaluate(() => ((window as any).__stage.info() as { frame: number }).frame);
    return (f1 - f0) / 2;
  };
  const idle = await rate();
  await page.mouse.move(100, 100);
  const jitter = setInterval(() => page.mouse.move(100 + Math.random() * 300, 100 + Math.random() * 300).catch(() => {}), 100);
  const active = await rate();
  clearInterval(jitter);
  expect(idle, `idle ${idle}/s vs active ${active}/s`).toBeLessThan(active * 0.75);
});
