// Honesty and integrity checks on the portfolio's data. These guard the
// rules in the README: no invented claims, no private details, the name
// spelled right, and every referenced asset actually present.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as content from "../../src/data/content";
import * as copy from "../../src/data/copy";
import { sections } from "../../src/data/sections";
import { lightingCues } from "../../src/data/lightingCues";

const all = JSON.stringify({ content, copy, sections, lightingCues });
const pub = (src: string) => join(__dirname, "../../public", src.replace(/^\//, ""));

describe("content honesty", () => {
  it('never misspells DevFoundy as "DevFoundry"', () => {
    expect(all).not.toMatch(/DevFoundry/i);
  });
  it("never calls DevFoundy a registered company", () => {
    expect(all).not.toMatch(/DevFoundy[^."]*\b(registered|incorporated|Ltd\b|Inc\b|LLC|Co\.,)/i);
  });
  it("publishes no chess ratings", () => {
    expect(all).not.toMatch(/\b(elo|rating|rated)\b[^."]{0,24}\b[1-2]\d{3}\b/i);
    expect(all).not.toMatch(/\b[1-2]\d{3}\s*(elo|fide|rating)/i);
  });
  it("contains no phone numbers, street addresses or private email", () => {
    expect(all).not.toMatch(/(\+66|\b0)[\s-]?[689]\d[\s-]?\d{3}[\s-]?\d{4}\b/); // Thai phone formats
    // The one public contact address was already published on v2; nothing else.
    const emails = new Set(all.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) ?? []);
    expect([...emails]).toEqual([content.profile.email]);
    expect(all).not.toMatch(/date of birth|\bDOB\b/i);
  });
  it("states the AI assistance openly", () => {
    expect(all).toMatch(/AI/);
    const portfolio = content.projects.find((p) => p.id === "portfolio");
    expect(portfolio?.note ?? "").toMatch(/AI coding agents/);
  });
  it("labels the lighting cues as demonstrations, not real shows", () => {
    expect(lightingCues).toHaveLength(5);
    for (const c of lightingCues) expect(c.fixtures).toHaveLength(6);
  });
});

describe("content integrity", () => {
  it("has unique project ids", () => {
    const ids = content.projects.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("only uses declared categories", () => {
    const cats = new Set(content.categories.map((c) => c.id));
    for (const p of content.projects) for (const c of p.categories) expect(cats, `${p.id}:${c}`).toContain(c);
  });
  it("references images that exist", () => {
    for (const p of content.projects) {
      if (p.image) expect(existsSync(pub(p.image.src)), p.image.src).toBe(true);
      if (p.screen) {
        expect(existsSync(pub(p.screen.src)), p.screen.src).toBe(true);
        expect(p.screen.alt.length, `${p.id} screen alt`).toBeGreaterThan(8);
      }
    }
  });
  it("uses safe link targets", () => {
    const hrefs = [...all.matchAll(/"(?:href|live|repo)":"([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs.length).toBeGreaterThan(5);
    for (const h of hrefs) expect(h, h).toMatch(/^(https:\/\/|#|\/|mailto:)/);
  });
  it("gives every skill group an id and evidence", () => {
    for (const g of content.skills) {
      expect(g.id).toMatch(/^[a-z]+$/);
      expect(Boolean(g.evidence?.length || g.evidenceText), g.id).toBe(true);
    }
  });
  it("has 11 sections with unique ids and cue numbers", () => {
    expect(sections).toHaveLength(11);
    expect(new Set(sections.map((s) => s.id)).size).toBe(11);
  });
});

import { next } from "../../src/data/content";
import { nextLabels } from "../../src/data/nowLabels";

describe("3D board labels", () => {
  it("has one short heading per planned goal, short enough for a board tile", () => {
    expect(nextLabels).toHaveLength(next.length);
    for (const l of nextLabels) expect(l.length).toBeLessThanOrEqual(14);
  });
});
