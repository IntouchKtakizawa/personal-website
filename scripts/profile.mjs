// Per-section render cost profile (headless, real GPU, CPU throttled).
//   npm run build && node scripts/profile.mjs [--cpu 4] [--tiers ultra,high,balanced,low] [--vp 1440x900] [--dpr 2] > profile.json
// For each tier and section: park on the section, let the camera settle, then
// sample 3 s of requestAnimationFrame intervals plus the visible-scene census.
// CPU throttling (default 4x) approximates a mid-range phone's main thread;
// the GPU is still the host GPU, so GPU-bound cost is under-reported.
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { previewServer } from "./preview-server.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const cpu = Number(arg("cpu", 4));
const tiers = arg("tiers", "high,balanced,low").split(",");
const [w, h] = arg("vp", "1440x900").split("x").map(Number);
const dpr = Number(arg("dpr", 2));
const ids = ["top", "work", "about", "devfoundy", "beyond", "theatre", "music", "education", "skills", "now", "contact"];
const url = arg("url", "");
const server = url ? { url, stop: () => {} } : await previewServer(root);
const out = [];
try {
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--ignore-gpu-blocklist"] });
  for (const tier of tiers) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await page.goto(`${server.url}/?quality=${tier}`);
    await page.waitForFunction(() => !document.documentElement.classList.contains("intro-on"), null, { timeout: 60000 });
    await page.waitForFunction(() => window.__stage, null, { timeout: 30000 });
    if (cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
    for (const id of ids) {
      await page.evaluate((id) => {
        const el = document.querySelector(`[data-stage="${id}"]`) ?? document.getElementById(id);
        el.scrollIntoView({ block: "center", behavior: "instant" });
      }, id);
      await page.waitForTimeout(3500);
      const r = await page.evaluate(async () => {
        // Keep the stage in its full-rate "active" mode for the whole sample, as
        // during a real scroll; otherwise the new build's 30 fps idle mode
        // would be compared with a baseline that never idles.
        let k = 0;
        const keepActive = setInterval(() => window.dispatchEvent(new PointerEvent("pointermove", { clientX: 700 + (k++ % 9) * 20, clientY: 400 })), 100);
        const f0 = window.__stage.info().frame;
        const dts = [];
        let last = performance.now();
        const t0 = last;
        await new Promise((res) => { const f = (t) => { dts.push(t - last); last = t; t - t0 < 3000 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
        clearInterval(keepActive);
        dts.shift();
        const s = [...dts].sort((a, b) => a - b);
        const st = window.__stage.stats?.() ?? {};
        const inf = window.__stage.info();
        return { renderedPerSec: +((window.__stage.info().frame - f0) / 3).toFixed(1), fps: +(1000 / (dts.reduce((a, b) => a + b, 0) / dts.length)).toFixed(1), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), worst: +s[s.length - 1].toFixed(1), ...st, calls: inf.calls, drawnTris: inf.triangles };
      });
      out.push({ tier, id, ...r });
      console.error(tier, id, JSON.stringify(r));
    }
    const mem = await page.evaluate(() => window.__stage.info());
    out.push({ tier, memory: mem.memory, programs: mem.programs });
    await ctx.close();
  }
  await browser.close();
} finally {
  server.stop();
}
console.log(JSON.stringify({ date: new Date().toISOString(), cpuThrottle: cpu, viewport: `${w}x${h}@${dpr}x`, results: out }, null, 1));
