// Renders the social card (public/images/og.jpg, 1200×630) from the site
// itself: the hero of the production build, dark theme, 3D stage running.
//
//   npm run build && npm run og
//
// Uses (or starts) `vite preview`, waits for the stage to render and the
// screenshots to fade in, then captures. PW_CHANNEL=chrome uses installed Chrome.
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { previewServer } from "./preview-server.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

const server = await previewServer(root);
try {
  const channel = process.env.PW_CHANNEL;
  const browser = await chromium.launch(channel ? { channel } : { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.addInitScript(() => {
    localStorage.setItem("theme", "dark");
    localStorage.setItem("quality", "high");
  });
  await page.goto(`${server.url}/`);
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
  server.stop();
}
