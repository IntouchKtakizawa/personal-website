import { describe, expect, it } from "vitest";
import { parseRich, plain } from "../../src/utils/rich";
import { evidenceFor } from "../../src/utils/skillEvidence";
import { skills } from "../../src/data/content";

describe("rich text", () => {
  it("parses bold, emphasis and links", () => {
    expect(parseRich("a **b** *c* [d](https://e.f)")).toEqual([
      { t: "text", v: "a " }, { t: "strong", v: "b" }, { t: "text", v: " " }, { t: "em", v: "c" }, { t: "text", v: " " }, { t: "link", v: "d", href: "https://e.f" },
    ]);
    expect(plain("**x** [y](#z)")).toBe("x y");
  });
});

describe("skill evidence", () => {
  it("finds real evidence (or an honest note) for every skill", () => {
    for (const g of skills)
      for (const s of g.items) {
        const e = evidenceFor(s, g.id);
        expect(e.projects.length > 0 || Boolean(e.text), `${g.id}:${s}`).toBe(true);
      }
  });
});
