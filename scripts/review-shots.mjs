// Visual review: centres each section's stage window and screenshots it,
// for a set of modes, then tiles each set into one contact sheet.
//   npm run build && node scripts/review-shots.mjs   → test-results/review/*.png
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { previewServer } from "./preview-server.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = `${root}test-results/review`;
mkdirSync(out, { recursive: true });
const all = ["top", "about", "work", "devfoundy", "beyond", "theatre", "music", "education", "skills", "now", "contact"];
// Optional filters: IDS=work,education SETS=dark-1440
const ids = process.env.IDS ? process.env.IDS.split(",") : all;
const sets = [
  { name: "dark-1440", theme: "dark", w: 1440, h: 900, q: "high" },
  { name: "light-1440", theme: "light", w: 1440, h: 900, q: "high" },
  { name: "dark-768", theme: "dark", w: 768, h: 1024, q: "high" },
  { name: "light-390", theme: "light", w: 390, h: 844, q: "auto", mobile: true },
  { name: "dark-390", theme: "dark", w: 390, h: 844, q: "auto", mobile: true },
  { name: "static-1440", theme: "dark", w: 1440, h: 900, q: "static" },
  { name: "static-390", theme: "light", w: 390, h: 844, q: "static", mobile: true },
];
const server = await previewServer(root);
try {
  const browser = await chromium.launch({ channel: "chrome", headless: false });
  for (const s of sets.filter((x) => !process.env.SETS || process.env.SETS.split(",").includes(x.name))) {
    const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, isMobile: !!s.mobile, hasTouch: !!s.mobile, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.addInitScript((t) => localStorage.setItem("theme", t), s.theme);
    await page.goto(`${server.url}/?quality=${s.q}`);
    await page.waitForFunction(() => !document.documentElement.classList.contains("intro-on"), null, { timeout: 30000 });
    const files = [];
    for (const id of ids) {
      await page.evaluate(async (id) => {
        // A collapsed stage window (Static, nothing to show) can't be scrolled
        // to, so fall back to the section itself.
        const win = document.querySelector(`[data-stage="${id}"]`);
        const el = win && win.offsetHeight > 0 ? win : document.getElementById(id);
        el.scrollIntoView({ block: "center", behavior: "instant" });
        await new Promise((r) => setTimeout(r, 2400));
      }, id);
      const f = `${out}/${s.name}-${id}.png`;
      await page.screenshot({ path: f });
      files.push(f);
    }
    await ctx.close();
    // Contact sheet: an HTML grid of the shots, screenshotted.
    const cols = s.w < 800 ? 6 : 4;
    const html = `<body style="margin:0;background:#888;display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px">${files
      .map((f, i) => `<figure style="margin:0;position:relative"><img style="width:100%;display:block" src="data:image/png;base64,${readFileSync(f).toString("base64")}"><figcaption style="position:absolute;top:0;left:0;background:#000;color:#fff;font:14px monospace;padding:2px 6px">${ids[i]}</figcaption></figure>`)
      .join("")}</body>`;
    const sheet = await browser.newPage({ viewport: { width: 1800, height: 1000 } });
    await sheet.setContent(html);
    await sheet.screenshot({ path: `${out}/sheet-${s.name}.png`, fullPage: true });
    await sheet.close();
    console.log("sheet", s.name);
  }
  await browser.close();
} finally {
  server.stop();
}
