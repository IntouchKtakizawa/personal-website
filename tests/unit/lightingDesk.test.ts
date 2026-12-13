import { describe, expect, it } from "vitest";
import { LightingDesk, blendLooks, cueToLook, hexToRgb, mixRgb, rgbToHex } from "../../src/animations/lightingDesk";
import { lightingCues } from "../../src/data/lightingCues";

const look = (i: number) => cueToLook(lightingCues[i]);

describe("lighting desk", () => {
  it("round-trips hex colours", () => {
    expect(rgbToHex(hexToRgb("#f2ad52"))).toBe("#f2ad52");
  });
  it("crossfades colours in linear light (midpoint brighter than sRGB average)", () => {
    const m = mixRgb([1, 0, 0], [0, 1, 0], 0.5);
    expect(m[0]).toBeGreaterThan(0.5);
    expect(m[1]).toBeGreaterThan(0.5);
  });
  it("returns the endpoints at t = 0 and t = 1", () => {
    const a = look(0), b = look(3);
    expect(blendLooks(a, b, 0).wash.level).toBeCloseTo(a.wash.level);
    expect(blendLooks(a, b, 1).cyc.level).toBeCloseTo(b.cyc.level);
  });
  it("moves fixtures in black: a dark fixture takes its new focus immediately", () => {
    const spot = look(2), perf = look(3);
    // Fixture 0 is at zero in the spotlight cue.
    const mid = blendLooks(spot, perf, 0.1);
    expect(mid.fixtures[0].focus).toEqual(perf.fixtures[0].focus);
    expect(mid.fixtures[0].level).toBeLessThan(perf.fixtures[0].level);
    // Fixture 2 is lit in both, so its focus travels.
    expect(mid.fixtures[2].focus[0]).not.toBe(perf.fixtures[2].focus[0]);
  });
  it("fades over the fade time and continues from the live state when re-fired", () => {
    const d = new LightingDesk(0);
    d.go(4, 2, 1000); // blackout over 2 s
    expect(d.progress(2000)).toBeCloseTo(0.5);
    const half = d.sample(2000).wash.level;
    expect(half).toBeGreaterThan(0);
    expect(half).toBeLessThan(look(0).wash.level);
    d.go(0, 2, 2000); // back to warm from wherever we are
    expect(d.sample(2000).wash.level).toBeCloseTo(half);
    expect(d.sample(4000).wash.level).toBeCloseTo(look(0).wash.level);
  });
  it("snaps with a zero fade", () => {
    const d = new LightingDesk(0);
    d.go(4, 0, 0);
    expect(d.sample(0).wash.level).toBe(0);
  });
});
