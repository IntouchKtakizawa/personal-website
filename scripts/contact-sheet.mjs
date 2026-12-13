// Tiles <dir>/<viewport>-<id>.png into one sheet (headless).  node scripts/contact-sheet.mjs <dir> <viewport> <cols> <out.png>
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";
const [dir, vp, cols = "4", out = `${dir}/sheet-${vp}.png`] = process.argv.slice(2);
const ids = ["top", "about", "work", "devfoundy", "beyond", "theatre", "music", "education", "skills", "now", "contact"];
const html = `<body style="margin:0;background:#444;display:grid;grid-template-columns:repeat(${cols},1fr);gap:3px">${ids
  .map((id) => `<figure style="margin:0;position:relative"><img style="width:100%;display:block" src="data:image/png;base64,${readFileSync(`${dir}/${vp}-${id}.png`).toString("base64")}"><figcaption style="position:absolute;top:0;left:0;background:#000;color:#fff;font:12px monospace;padding:1px 5px">${id}</figcaption></figure>`)
  .join("")}</body>`;
const b = await chromium.launch({ channel: "chrome", headless: true });
const p = await b.newPage({ viewport: { width: 1800, height: 900 } });
await p.setContent(html);
await p.screenshot({ path: out, fullPage: true });
await b.close();
