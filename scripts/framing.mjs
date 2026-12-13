// Framing check: for each station, does the 3D subject stay inside its HTML
// stage window, or spill into the text column? Prints the bounding box of
// each scene (all visible non-instanced meshes, so floors and rugs count)
// against the window, in CSS px.  npm run build && node scripts/framing.mjs
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { previewServer } from "./preview-server.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const ids = ["top", "about", "work", "devfoundy", "beyond", "theatre", "music", "education", "skills", "now", "contact"];
const widths = (process.argv[2] ?? "1024,1440,1920").split(",").map(Number);
const server = await previewServer(root);
try {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome", headless: false });
  for (const width of widths) {
    const page = await browser.newPage({ viewport: { width, height: width >= 1920 ? 1080 : width <= 1024 ? 768 : 900 } });
    await page.goto(`${server.url}/?quality=high`);
    await page.waitForFunction(() => window.__stage && window.__stage.info().frame > 10, null, { timeout: 30000 });
    for (const [i, id] of ids.entries()) {
      const win = await page.evaluate(async (id) => {
        const el = document.querySelector(`[data-stage="${id}"]`);
        el.scrollIntoView({ block: "center", behavior: "instant" });
        await new Promise((r) => setTimeout(r, 2600));
        const r = el.getBoundingClientRect();
        return { x0: Math.round(r.left), x1: Math.round(r.right), y0: Math.round(r.top), y1: Math.round(r.bottom) };
      }, id);
      const b = await page.evaluate((i) => window.__stage.bounds(i), i);
      if (!b) { console.log(width, id, "no bounds"); continue; }
      const left = win.x0 - b.x0, right = b.x1 - win.x1;
      console.log(`${width}\t${id.padEnd(10)}\twindow ${win.x0}-${win.x1}\tscene ${b.x0}-${b.x1}\tspill L ${left > 0 ? left : 0}px R ${right > 0 ? right : 0}px`);
    }
    await page.close();
  }
  await browser.close();
} finally {
  server.stop();
}
