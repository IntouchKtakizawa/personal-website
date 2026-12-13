import { describe, expect, it } from "vitest";
import { initialTier, stepDown, stepUp, TIERS } from "../../src/three/performance/tiers";

const base = { webgl2: true, memory: 8, cores: 8, touch: false, width: 1440, reducedMotion: false, saveData: false, renderer: "Apple M2" };

describe("quality tiers", () => {
  it("never picks static or ultra automatically for a capable desktop", () => {
    expect(initialTier(base)).toBe("high");
  });
  it("falls back to static without WebGL2", () => {
    expect(initialTier({ ...base, webgl2: false })).toBe("static");
  });
  it("starts low on software renderers and Save-Data", () => {
    expect(initialTier({ ...base, renderer: "SwiftShader" })).toBe("low");
    expect(initialTier({ ...base, saveData: true })).toBe("low");
  });
  it("starts modest on small touch devices", () => {
    expect(initialTier({ ...base, touch: true, width: 390, memory: 4, cores: 6, renderer: "Mali-G78" })).toBe("low");
  });
  it("adapts down but never into static, and up only to the ceiling", () => {
    expect(stepDown("low")).toBe("low");
    expect(stepDown("high")).toBe("balanced");
    expect(stepUp("balanced", "high")).toBe("high");
    expect(stepUp("high", "high")).toBe("high");
  });
  it("budgets shrink monotonically", () => {
    const order = ["ultra", "high", "balanced", "low"] as const;
    for (let i = 1; i < order.length; i++) {
      expect(TIERS[order[i]].dpr[1]).toBeLessThanOrEqual(TIERS[order[i - 1]].dpr[1]);
      expect(TIERS[order[i]].detail).toBeLessThanOrEqual(TIERS[order[i - 1]].detail);
    }
  });
});
