#!/usr/bin/env node
// Writes the server-rendered app into dist/index.html so every word of the
// portfolio is in the HTML before any JavaScript runs (SEO, no-JS, speed).
import { readFile, writeFile, rm } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const htmlPath = path.join(root, "dist/index.html");
const { render, structuredData } = await import(pathToFileURL(path.join(root, "dist-ssr/entry-server.js")).href);

const template = await readFile(htmlPath, "utf8");
if (!template.includes("<!--app-->") || !template.includes("<!--jsonld-->")) {
  throw new Error("dist/index.html is missing the <!--app--> or <!--jsonld--> placeholder");
}
const jsonld = structuredData()
  .map((d) => `<script type="application/ld+json">${JSON.stringify(d).replaceAll("<", "\\u003c")}</script>`)
  .join("\n    ");
const html = template.replace("<!--app-->", render()).replace("<!--jsonld-->", jsonld);
if (/DevFoundry/i.test(html)) throw new Error('Misspelling: "DevFoundry" found in the rendered page (it is DevFoundy).');
await writeFile(htmlPath, html);
await rm(path.join(root, "dist-ssr"), { recursive: true, force: true });
console.log(`prerendered dist/index.html (${(html.length / 1024).toFixed(1)} kB)`);
