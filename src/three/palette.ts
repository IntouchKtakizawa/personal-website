// Theme-aware colours for the 3D stage. Scenes never hard-code colours:
// they read the live palette, which eases towards the target palette for
// the current theme (and the current section's mood) every frame.

import { Color } from "three";
import type { Theme } from "../state/store";

export interface PaletteSpec {
  bg: string;
  fog: string;
  floor: string;
  grid: string;
  accent: string;
  amber: string;
  rose: string;
  ink: string; // text drawn into 3D labels
  frame: string; // screen bezels, fixtures, plinths
  frameRough: number;
  clay: string; // matte sculpture material for the studio objects
  key: string; // key light colour
  keyIntensity: number;
  fill: string; // hemisphere sky colour
  ground: string; // hemisphere ground colour
  fillIntensity: number;
  envIntensity: number;
  bloom: number;
  exposure: number;
}

export const PALETTES: Record<Theme, PaletteSpec> = {
  // Stage: warm black, a lit set in a dark house.
  dark: {
    bg: "#12110f",
    fog: "#12110f",
    floor: "#151310",
    grid: "#3a362f",
    accent: "#74d9a1",
    amber: "#f2ad52",
    rose: "#ec9fbd",
    ink: "#ede8dd",
    frame: "#24211d",
    frameRough: 0.42,
    clay: "#2c2924",
    key: "#ffe7c9",
    keyIntensity: 2.4,
    fill: "#6d7a74",
    ground: "#120f0c",
    fillIntensity: 0.5,
    envIntensity: 0.55,
    bloom: 0.55,
    exposure: 1.0,
  },
  // Score: warm paper, soft daylight in a gallery.
  light: {
    bg: "#f3efe6",
    fog: "#efe9dd",
    floor: "#ebe5d8",
    grid: "#cbbfa9",
    accent: "#15704a",
    amber: "#b0690a",
    rose: "#9a3560",
    ink: "#1c1a16",
    frame: "#d9d1c2",
    frameRough: 0.62,
    clay: "#cbbfa9",
    key: "#fff6ea",
    keyIntensity: 1.6,
    fill: "#fffaf1",
    ground: "#b9ab93",
    fillIntensity: 0.85,
    envIntensity: 0.6,
    bloom: 0.12,
    exposure: 1.0,
  },
};

type ColorKeys = { [K in keyof PaletteSpec]: PaletteSpec[K] extends string ? K : never }[keyof PaletteSpec];
type NumberKeys = { [K in keyof PaletteSpec]: PaletteSpec[K] extends number ? K : never }[keyof PaletteSpec];

const colorKeys = Object.keys(PALETTES.dark).filter((k) => typeof PALETTES.dark[k as keyof PaletteSpec] === "string") as ColorKeys[];
const numberKeys = Object.keys(PALETTES.dark).filter((k) => typeof PALETTES.dark[k as keyof PaletteSpec] === "number") as NumberKeys[];

export type LivePalette = Record<ColorKeys, Color> & Record<NumberKeys, number> & { mood: number };

export function createLivePalette(theme: Theme): LivePalette {
  const spec = PALETTES[theme];
  const p = { mood: 0 } as LivePalette;
  for (const k of colorKeys) (p as Record<string, unknown>)[k] = new Color(spec[k]);
  for (const k of numberKeys) (p as Record<string, unknown>)[k] = spec[k];
  return p;
}

const tmp = new Color();
/** Ease the live palette towards a theme. `alpha` is the per-frame blend. */
export function easePalette(p: LivePalette, theme: Theme, alpha: number) {
  const spec = PALETTES[theme];
  for (const k of colorKeys) p[k].lerp(tmp.set(spec[k]), alpha);
  for (const k of numberKeys) p[k] += (spec[k] - p[k]) * alpha;
}
