import { createContext, useContext } from "react";
import type { LivePalette } from "./palette";
import type { TierBudget } from "./performance/tiers";

export interface StageContextValue {
  palette: LivePalette;
  budget: TierBudget;
  reducedMotion: boolean;
}

export const StageContext = createContext<StageContextValue | null>(null);

/** Live theme palette (mutated every frame; read it inside useFrame). */
export function usePalette() {
  return useContext(StageContext)!.palette;
}

/** The active quality budget. */
export function useBudget() {
  return useContext(StageContext)!.budget;
}

export function useReducedMotion() {
  return useContext(StageContext)!.reducedMotion;
}

export interface SlotState {
  /** Rendered at all (within ~1 station of the camera). */
  visible: boolean;
  /** 1 when the camera is at this station, falling to 0 one station away. */
  weight: number;
  index: number;
}

export const SlotContext = createContext<{ current: SlotState }>({ current: { visible: true, weight: 1, index: 0 } });

/** This scene's activity. Skip per-frame work when `!slot.current.visible`. */
export function useSlot() {
  return useContext(SlotContext);
}

import { useUi } from "../hooks/useStore";
import { PALETTES, type PaletteSpec } from "./palette";

/**
 * The target palette for the current theme as plain hex values. Use this for
 * material colours set in JSX (components re-render on theme change); use
 * usePalette() inside useFrame for values that should ease between themes.
 */
export function useThemeSpec(): PaletteSpec {
  const theme = useUi((s) => s.theme);
  return PALETTES[theme];
}
