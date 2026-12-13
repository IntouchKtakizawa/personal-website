// Headless visual capture (never opens a visible window).
//   node scripts/shots-headless.mjs <outDir> [ids] [viewports]
// Env: IDS=now,theatre,work  VPS=390x844,1440x900  Q=high|balanced|low|static|auto
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { previewServer } from "./preview-server.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = process.argv[2] ?? `${root}test-results/shots`;
mkdirSync(out, { recursive: true });
const ids = (process.env.IDS ?? "top,about,work,devfoundy,beyond,theatre,music,education,skills,now,contact").split(",");
const vps = (process.env.VPS ?? "375x667,390x844,768x1024,1024x768,1280x800,1440x900,1920x1080").split(",").map((v) => v.split("x").map(Number));
const q = process.env.Q ?? "high";
const server = await previewServer(root);
const report = [];
try {
  const browser = await chromium.launch({
    channel: process.env.PW_CHANNEL ?? "chrome",
    headless: true,
    // Headless Chrome still gets the real GPU (Metal on macOS) with no window.
    args: process.env.SOFTWARE_GL ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--ignore-gpu-blocklist"],
  });
  for (const [w, h] of vps) {
    const mobile = w < 800;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, reducedMotion: process.env.RM === "0" ? "no-preference" : "reduce" });
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.addInitScript((t) => localStorage.setItem("theme", t), process.env.THEME ?? "dark");
    await page.goto(`${server.url}/?quality=${q}`);
    await page.waitForFunction(() => !document.documentElement.classList.contains("intro-on"), null, { timeout: 40000 });
    const hs = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    for (const id of ids) {
      // Approach from the neighbouring section, as a visitor scrolling would.
      const prev = ["top", "about", "work", "devfoundy", "beyond", "theatre", "music", "education", "skills", "now", "contact"];
      const pi = prev.indexOf(id) - 1;
      if (pi >= 0) {
        await page.evaluate((pid) => document.getElementById(pid)?.scrollIntoView({ block: "center", behavior: "instant" }), prev[pi]);
        await page.waitForTimeout(1500);
      }
      await page.evaluate(async (id) => {
        window.__wait = 3000;
        const win = document.querySelector(`[data-stage="${id}"]`);
        const el = win && win.offsetHeight > 0 ? win : document.getElementById(id);
        el.scrollIntoView({ block: "center", behavior: "instant" });
        await new Promise((r) => setTimeout(r, Number(window.__wait ?? 3000)));
      }, id);
      await page.screenshot({ path: `${out}/${w}x${h}-${id}.png` });
    }
    report.push({ vp: `${w}x${h}`, hscroll: hs, errors: errors.slice(0, 5) });
    await ctx.close();
  }
  await browser.close();
} finally {
  server.stop();
}
console.log(JSON.stringify(report, null, 1));
