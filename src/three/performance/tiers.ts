// Quality tiers. Each tier is a budget the 3D stage reads; nothing in a scene
// should hard-code shadow sizes, pixel ratios or instance counts.

import type { Tier } from "../../state/store";

export interface TierBudget {
  label: string;
  /** Device pixel ratio range [min, max]. */
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: number;
  reflections: boolean;
  postfx: boolean;
  bloom: boolean;
  antialias: boolean;
  /** 0..1 multiplier for instanced detail (particles, bars, nodes). */
  detail: number;
  /** Curve segments for procedural geometry. */
  segments: number;
}

export const TIERS: Record<Exclude<Tier, "static">, TierBudget> = {
  ultra: { label: "Ultra", dpr: [1, 2], shadows: true, shadowMapSize: 2048, reflections: true, postfx: true, bloom: true, antialias: false, detail: 1, segments: 48 },
  high: { label: "High", dpr: [1, 1.6], shadows: true, shadowMapSize: 1024, reflections: true, postfx: true, bloom: true, antialias: false, detail: 0.8, segments: 36 },
  balanced: { label: "Balanced", dpr: [0.9, 1.25], shadows: true, shadowMapSize: 512, reflections: false, postfx: false, bloom: false, antialias: true, detail: 0.55, segments: 24 },
  low: { label: "Low", dpr: [0.75, 1], shadows: false, shadowMapSize: 256, reflections: false, postfx: false, bloom: false, antialias: false, detail: 0.3, segments: 16 },
};

export const TIER_ORDER: Tier[] = ["ultra", "high", "balanced", "low", "static"];
export const TIER_LABEL: Record<Tier, string> = {
  ultra: "Ultra",
  high: "High",
  balanced: "Balanced",
  low: "Low",
  static: "Static (no 3D)",
};

export function stepDown(t: Tier): Tier {
  const i = TIER_ORDER.indexOf(t);
  // Automatic adaptation never drops to "static": that is the visitor's call.
  return TIER_ORDER[Math.min(i + 1, TIER_ORDER.length - 2)];
}

export function stepUp(t: Tier, ceiling: Tier): Tier {
  const i = TIER_ORDER.indexOf(t);
  const c = TIER_ORDER.indexOf(ceiling);
  return TIER_ORDER[Math.max(i - 1, c)];
}

export interface DeviceHints {
  webgl2: boolean;
  memory?: number;
  cores?: number;
  touch: boolean;
  width: number;
  reducedMotion: boolean;
  saveData: boolean;
  renderer?: string;
}

/**
 * First guess from what the browser tells us. It is only a starting point:
 * the runtime monitor moves the tier up or down from measured frame times.
 */
export function initialTier(h: DeviceHints): Tier {
  if (!h.webgl2) return "static";
  if (h.saveData) return "low";
  const r = (h.renderer ?? "").toLowerCase();
  const software = /swiftshader|llvmpipe|software|basic render/.test(r);
  if (software) return "low";
  let score = 0;
  if ((h.memory ?? 4) >= 8) score += 1;
  if ((h.cores ?? 4) >= 8) score += 1;
  if (h.width >= 1100) score += 1;
  if (h.touch) score -= 1;
  if (/apple m\d|apple gpu|nvidia|radeon|rtx|geforce/.test(r)) score += 1;
  if (/mali|adreno [1-5]|powervr|intel(r)? hd/.test(r)) score -= 1;
  if (h.reducedMotion) score -= 1;
  if (score >= 3) return "high"; // ultra is opt-in or reached by sustained headroom
  if (score >= 1) return "balanced";
  return "low";
}
