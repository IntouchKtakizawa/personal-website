// A small lighting-desk model: looks, crossfades and GO.
//
// The 3D rig and the static SVG fallback both sample this, so the interactive
// lighting is real logic (levels and colours interpolated over a fade time),
// not a swap between pictures. Pure functions, no three.js: unit-tested.

import { lightingCues, type LightingCue } from "../data/lightingCues";

export type RGB = [number, number, number];

export interface Look {
  wash: { level: number; color: RGB };
  cyc: { level: number; color: RGB };
  haze: number;
  fixtures: { level: number; color: RGB; focus: [number, number]; zoom: number }[];
}

export function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function rgbToHex([r, g, b]: RGB): string {
  const c = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

// Crossfade colours in linear light so a fade through two saturated colours
// doesn't dip muddy-dark in the middle.
const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const toSrgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
export function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return [0, 1, 2].map((i) => toSrgb(toLinear(a[i]) + (toLinear(b[i]) - toLinear(a[i])) * t)) as RGB;
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function cueToLook(c: LightingCue): Look {
  return {
    wash: { level: c.wash.level, color: hexToRgb(c.wash.color) },
    cyc: { level: c.cyc.level, color: hexToRgb(c.cyc.color) },
    haze: c.haze,
    fixtures: c.fixtures.map((x) => ({ level: x.level, color: hexToRgb(x.color), focus: [...x.focus] as [number, number], zoom: x.zoom })),
  };
}

/**
 * Interpolate two looks. Like a real desk, a fixture that is coming up from
 * zero takes its new colour and focus immediately ("move in black"), so you
 * never see a light swing across the stage while it fades in.
 */
export function blendLooks(a: Look, b: Look, t: number): Look {
  const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // ease in-out
  return {
    wash: { level: mix(a.wash.level, b.wash.level, e), color: mixRgb(a.wash.color, b.wash.color, e) },
    cyc: { level: mix(a.cyc.level, b.cyc.level, e), color: mixRgb(a.cyc.color, b.cyc.color, e) },
    haze: mix(a.haze, b.haze, e),
    fixtures: a.fixtures.map((fa, i) => {
      const fb = b.fixtures[i];
      const dark = fa.level < 0.02;
      return {
        level: mix(fa.level, fb.level, e),
        color: dark ? fb.color : mixRgb(fa.color, fb.color, e),
        focus: dark ? fb.focus : [mix(fa.focus[0], fb.focus[0], e), mix(fa.focus[1], fb.focus[1], e)],
        zoom: dark ? fb.zoom : mix(fa.zoom, fb.zoom, e),
      };
    }),
  };
}

export class LightingDesk {
  private from: Look;
  private to: Look;
  private start = 0;
  private duration = 0;
  cue: number;

  constructor(cue = 0) {
    this.cue = cue;
    this.from = cueToLook(lightingCues[cue]);
    this.to = this.from;
  }

  /** Fire a cue. Starting a fade mid-fade continues from what's on stage now. */
  go(cue: number, fadeSeconds: number, now: number) {
    this.from = this.sample(now);
    this.to = cueToLook(lightingCues[cue]);
    this.cue = cue;
    this.start = now;
    this.duration = Math.max(0, fadeSeconds) * 1000;
  }

  progress(now: number) {
    if (this.duration <= 0) return 1;
    return Math.min(1, Math.max(0, (now - this.start) / this.duration));
  }

  sample(now: number): Look {
    const p = this.progress(now);
    return p >= 1 ? this.to : blendLooks(this.from, this.to, p);
  }
}

/** One desk for the whole page, shared by the 3D rig and the HTML fallback. */
export const desk = new LightingDesk(0);
