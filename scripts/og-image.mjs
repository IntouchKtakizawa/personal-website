// Renders the social card (public/images/og.jpg, 1200×630) from the site
// itself: the hero of the production build, dark theme, 3D stage running.
//
//   npm run build && npm run og
//
// Starts `vite preview` on a spare port, waits for the stage to render and
// the screenshots to fade in, captures, and stops the server.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = fileURLToPath(new URL("..", import.meta.url));
const port = 4179;
const server = spawn("npx", ["vite", "preview", "--port", String(port), "--strictPort"], { cwd: root, stdio: "ignore" });

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://localhost:${port}/`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("preview server did not start");
}

try {
  await waitForServer();
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.addInitScript(() => {
    localStorage.setItem("theme", "dark");
    localStorage.setItem("quality", "high");
  });
  await page.goto(`http://localhost:${port}/`);
  await page.waitForFunction(() => !document.documentElement.classList.contains("intro-on"), null, { timeout: 30000 });
  await page.waitForFunction(() => window.__stage && window.__stage.info().frame > 30, null, { timeout: 60000 });
  // Hide UI chrome that doesn't belong on a card.
  await page.addStyleTag({ content: ".game-widget,.scene-index,.hero-hint{display:none!important}" });
  await page.mouse.move(600, 315);
  await page.waitForTimeout(5000);
  await page.screenshot({ path: `${root}public/images/og.jpg`, type: "jpeg", quality: 86 });
  await browser.close();
  console.log("wrote public/images/og.jpg");
} finally {
  server.kill();
}
