// Idle GPU activity: frames rendered per second with no input, and a scroll burst for comparison.
//   node scripts/idle.mjs <baseUrl> [tier]
import { chromium } from "@playwright/test";
const base = process.argv[2] ?? "http://localhost:4173";
const tier = process.argv[3] ?? "high";
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await p.goto(`${base}/?quality=${tier}`);
await p.waitForFunction(() => !document.documentElement.classList.contains("intro-on"), null, { timeout: 60000 });
await p.waitForFunction(() => window.__stage, null, { timeout: 30000 });
await p.evaluate(() => document.getElementById("theatre").scrollIntoView({ block: "center", behavior: "instant" }));
await p.waitForTimeout(5000); // settle past the active window
const frames = () => p.evaluate(() => window.__stage.info().frame);
const f0 = await frames(); await p.waitForTimeout(5000); const f1 = await frames();
console.log(JSON.stringify({ base, tier, idleFramesPerSec: +((f1 - f0) / 5).toFixed(1) }));
await b.close();
