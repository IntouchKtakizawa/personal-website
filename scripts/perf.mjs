// Measures the production build in a real browser and prints JSON.
//
//   npm run build && node scripts/perf.mjs [--channel chrome] [--headed]
//
// For each quality tier at 1440×900, and for Low at 390×844 (mobile
// emulation, no CPU throttling): load timings (FCP, LCP, stage ready),
// bytes transferred, then a scripted scroll through every section while
// sampling requestAnimationFrame intervals (mean fps, p95 frame time).
// Numbers depend on the machine; the report records which one.
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { previewServer } from "./preview-server.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const args = process.argv.slice(2);
const channel = args.includes("--channel") ? args[args.indexOf("--channel") + 1] : undefined;
const headless = !args.includes("--headed");

async function run(browser, { tier, width, height, mobile }) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: mobile ? 3 : 2, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__lcp = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
  });
  const t0 = Date.now();
  await page.goto(`${server.url}/?quality=${tier}`, { waitUntil: "load" });
  await page.waitForFunction(() => !document.documentElement.classList.contains("intro-on"), null, { timeout: 30000 });
  const introGone = Date.now() - t0;
  const hasStage = await page.evaluate(() => document.documentElement.dataset.stage === "on");
  if (hasStage) await page.waitForFunction(() => window.__stage && window.__stage.info().frame > 10, null, { timeout: 30000 }).catch(() => {});
  const load = await page.evaluate(() => {
    const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? null;
    const nav = performance.getEntriesByType("navigation")[0];
    let renderer = null;
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    } catch {}
    return { fcp: Math.round(fcp), lcp: Math.round(window.__lcp), domContentLoaded: Math.round(nav.domContentLoadedEventEnd), renderer };
  });

  // Scroll the page section by section, sampling frame intervals.
  const frames = await page.evaluate(async () => {
    const ids = ["top", "about", "work", "devfoundy", "beyond", "theatre", "music", "education", "skills", "now", "contact"];
    const dts = [];
    let last = performance.now(), running = true;
    const loop = (t) => { dts.push(t - last); last = t; if (running) requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    for (const id of ids) {
      const el = document.querySelector(`[data-stage="${id}"]`) ?? document.getElementById(id);
      const target = el.getBoundingClientRect().top + scrollY - innerHeight / 2 + el.getBoundingClientRect().height / 2;
      const start = scrollY, steps = 45;
      for (let i = 1; i <= steps; i++) { scrollTo(0, start + ((target - start) * i) / steps); await new Promise((r) => requestAnimationFrame(r)); }
      await new Promise((r) => setTimeout(r, 900));
    }
    running = false;
    dts.shift();
    const sorted = [...dts].sort((a, b) => a - b);
    const mean = dts.reduce((a, b) => a + b, 0) / dts.length;
    return { samples: dts.length, meanFps: Math.round(10000 / mean) / 10, p95ms: Math.round(sorted[Math.floor(sorted.length * 0.95)] * 10) / 10, worstMs: Math.round(sorted[sorted.length - 1]) };
  });
  const transfer = await page.evaluate(() => {
    const all = [...performance.getEntriesByType("navigation"), ...performance.getEntriesByType("resource")];
    const kb = (f) => Math.round(all.filter(f).reduce((n, e) => n + (e.transferSize || e.encodedBodySize || 0), 0) / 1024);
    return { totalKB: kb(() => true), jsKB: kb((e) => e.name.endsWith(".js")), imageKB: kb((e) => /\.(webp|png|jpg|svg)$/.test(e.name)) };
  });
  const info = hasStage ? await page.evaluate(() => window.__stage.info()) : null;
  const tierNow = await page.evaluate(() => document.querySelector(".settings-panel select")?.selectedOptions?.[0]?.textContent ?? null);
  await ctx.close();
  return { tier, viewport: `${width}×${height}${mobile ? " mobile" : ""}`, hasStage, introGoneMs: introGone, ...load, ...transfer, ...frames, drawCalls: info?.calls ?? 0, triangles: info?.triangles ?? 0, programs: info?.programs ?? 0, tierAfter: tierNow };
}

const server = await previewServer(root);
try {
  const browser = await chromium.launch({ channel, headless });
  const out = [];
  for (const tier of ["ultra", "high", "balanced", "low", "static"]) out.push(await run(browser, { tier, width: 1440, height: 900 }));
  out.push(await run(browser, { tier: "low", width: 390, height: 844, mobile: true }));
  out.push(await run(browser, { tier: "auto", width: 390, height: 844, mobile: true }));
  await browser.close();
  console.log(JSON.stringify({ date: new Date().toISOString(), channel: channel ?? "bundled chromium", headless, results: out }, null, 2));
} finally {
  server.stop();
}
