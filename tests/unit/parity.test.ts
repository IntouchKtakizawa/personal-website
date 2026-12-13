// Content parity: every sentence the static v2 site served must still be in
// the prerendered v3 HTML (what crawlers and no-JS visitors get). Reads the
// v2 page from the `v2-static` git tag and the built dist/index.html, so run
// it after `npm run build` (it skips itself if dist is missing).
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "../..");
const dist = join(root, "dist/index.html");

const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));

/** Visible text blocks of a page body: tags become breaks, scripts/styles dropped. */
function blocks(html: string): string[] {
  const body = html.slice(html.indexOf("<body"));
  return decode(
    body
      .replace(/<(script|style|svg|noscript)[\s\S]*?<\/\1>/gi, "\n")
      .replace(/<!--[\s\S]*?-->/g, "\n")
      // Inline tags join text; block-ish tags split it.
      .replace(/<\/?(a|strong|em|b|i|span|code|kbd|abbr|time|small|br)\b[^>]*>/gi, "")
      .replace(/<[^>]+>/g, "\n"),
  )
    .split("\n")
    .map((t) => t.replace(/\s+/g, " ").trim())
    .filter((t) => t.length >= 24);
}

const norm = (s: string) => s.replace(/\s+/g, " ").replace(/[‘’]/g, "'").replace(/[“”]/g, '"');

let v2 = "";
try {
  v2 = execSync("git show v2-static:index.html", { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
} catch {
  /* tag missing (e.g. a shallow CI clone): skip */
}

describe.skipIf(!existsSync(dist) || !v2)("content parity with v2", () => {
  it("keeps every v2 text block in the prerendered page", () => {
    const html = readFileSync(dist, "utf8");
    const v3text = norm(decode(html.replace(/<\/?(a|strong|em|b|i|span|code|kbd|abbr|time|small|br)\b[^>]*>/gi, "").replace(/<[^>]+>/g, " ")));
    const missing = blocks(v2).filter((b) => !v3text.includes(norm(b)));
    expect(missing).toEqual([]);
  });
});
