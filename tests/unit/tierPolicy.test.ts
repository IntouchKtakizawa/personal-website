import { describe, expect, it } from "vitest";
import { COOLDOWN_MS, decide, initialPolicy, UPGRADE_HOLD_MS } from "../../src/three/performance/tierPolicy";

describe("tier policy (hysteresis)", () => {
  it("ignores a second change inside the cooldown", () => {
    const s0 = initialPolicy(0);
    const a = decide("decline", "high", s0, COOLDOWN_MS + 1)!;
    expect(a.tier).toBe("balanced");
    expect(decide("decline", "balanced", a.state, COOLDOWN_MS + 2000)).toBeNull();
    expect(decide("decline", "balanced", a.state, COOLDOWN_MS * 2 + 2)?.tier).toBe("low");
  });
  it("does not climb back until the hold has passed", () => {
    const s0 = initialPolicy(0);
    const down = decide("decline", "high", s0, 10_000)!;
    expect(decide("incline", "balanced", down.state, 10_000 + COOLDOWN_MS + 1)).toBeNull();
    expect(decide("incline", "balanced", down.state, 10_000 + UPGRADE_HOLD_MS + 1)?.tier).toBe("high");
  });
  it("ratchets: two drops in two minutes cap the ceiling at the tier it fell from", () => {
    const s0 = initialPolicy(0);
    const d1 = decide("decline", "ultra", s0, 10_000)!; // ultra -> high
    const d2 = decide("decline", "high", d1.state, 20_000)!; // high -> balanced, ceiling = high
    expect(d2.state.ceiling).toBe("high");
    // Much later, a climb may go back to high but never to ultra.
    const up = decide("incline", "balanced", d2.state, 100_000)!;
    expect(up.tier).toBe("high");
    expect(decide("incline", "high", up.state, 200_000)).toBeNull();
  });
  it("never leaves or enters static on its own", () => {
    const s0 = initialPolicy(0);
    expect(decide("decline", "static", s0, 99_999)).toBeNull();
    expect(decide("decline", "low", s0, 99_999)).toBeNull();
    expect(decide("fallback", "ultra", s0, 99_999)?.tier).toBe("low");
  });
});
