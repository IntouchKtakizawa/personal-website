// When the runtime monitor may change the quality tier. Pure functions, so
// the hysteresis is unit-tested rather than inferred from behaviour.
//
//  - Cooldown: after any change, wait before the next one, so the monitor's
//    averages can settle on the new tier.
//  - Slow to climb: after stepping down, stay down for UPGRADE_HOLD_MS.
//  - Ratchet: two step-downs inside RATCHET_WINDOW_MS mean the device can't
//    sustain the tier above; stop trying to climb back past the current one.
//  - Never drops to "static" automatically (that is the visitor's choice),
//    and never overrides an explicit visitor choice (handled by the caller).

import type { Tier } from "../../state/store";
import { stepDown, stepUp } from "./tiers";

export const COOLDOWN_MS = 6000;
export const FALLBACK_COOLDOWN_MS = 2000;
export const UPGRADE_HOLD_MS = 30000;
export const RATCHET_WINDOW_MS = 120000;

export interface PolicyState {
  lastChangeAt: number;
  lastDownAt: number;
  downs: number[];
  ceiling: Tier;
}

export type MonitorEvent = "decline" | "incline" | "fallback";

export const initialPolicy = (now: number): PolicyState => ({ lastChangeAt: now, lastDownAt: -Infinity, downs: [], ceiling: "ultra" });

export interface Decision {
  tier: Tier;
  state: PolicyState;
}

/** Returns the new tier and state, or null when nothing should change. */
export function decide(event: MonitorEvent, current: Tier, state: PolicyState, now: number): Decision | null {
  if (current === "static") return null;
  const since = now - state.lastChangeAt;

  if (event === "incline") {
    if (since < COOLDOWN_MS) return null;
    if (now - state.lastDownAt < UPGRADE_HOLD_MS) return null;
    const tier = stepUp(current, state.ceiling);
    if (tier === current) return null;
    return { tier, state: { ...state, lastChangeAt: now } };
  }

  const tier = event === "fallback" ? "low" : stepDown(current);
  if (tier === current) return null;
  if (since < (event === "fallback" ? FALLBACK_COOLDOWN_MS : COOLDOWN_MS)) return null;
  const downs = [...state.downs.filter((t) => now - t < RATCHET_WINDOW_MS), now];
  const ceiling = downs.length >= 2 ? current : state.ceiling;
  return { tier, state: { lastChangeAt: now, lastDownAt: now, downs, ceiling } };
}
