// Main-thread CPU profile of one section: top self-time functions.
//   node scripts/cpu-profile.mjs <sectionId> [--tier balanced] [--cpu 6]
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { previewServer } from "./preview-server.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const id = process.argv[2] ?? "theatre";
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const tier = arg("tier", "balanced");
const cpu = Number(arg("cpu", 6));
const server = await previewServer(root);
try {
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--ignore-gpu-blocklist"] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await page.goto(`${server.url}/?quality=${tier}`);
  await page.waitForFunction(() => !document.documentElement.classList.contains("intro-on"), null, { timeout: 60000 });
  await page.waitForFunction(() => window.__stage, null, { timeout: 30000 });
  await page.evaluate((id) => (document.querySelector(`[data-stage="${id}"]`) ?? document.getElementById(id)).scrollIntoView({ block: "center", behavior: "instant" }), id);
  await page.waitForTimeout(3500);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  await cdp.send("Profiler.enable");
  await cdp.send("Profiler.setSamplingInterval", { interval: 500 });
  await cdp.send("Profiler.start");
  await page.waitForTimeout(4000);
  const { profile } = await cdp.send("Profiler.stop");
  const self = new Map();
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const dt = profile.timeDeltas;
  profile.samples.forEach((nid, i) => {
    const n = byId.get(nid);
    const cf = n.callFrame;
    const key = `${cf.functionName || "(anon)"} ${cf.url.split("/").pop()}:${cf.lineNumber}`;
    self.set(key, (self.get(key) ?? 0) + (dt[i] ?? 0));
  });
  const total = [...self.values()].reduce((a, b) => a + b, 0);
  const top = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14);
  console.log(`# ${id} @ ${tier}, ${cpu}x CPU, total ${(total / 1000).toFixed(0)} ms sampled`);
  for (const [k, v] of top) console.log(`${((v / total) * 100).toFixed(1).padStart(5)}%  ${(v / 1000).toFixed(0).padStart(5)} ms  ${k}`);
  await browser.close();
} finally {
  server.stop();
}
