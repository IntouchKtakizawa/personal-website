// A tiny external store shared by the HTML interface and the 3D stage.
//
// Two kinds of state live here:
// - `ui`: discrete choices (theme, mode, quality, selections). Changing these
//   re-renders subscribed React components via useSyncExternalStore.
// - `live`: continuous values (scroll position, pointer) that change every
//   frame. They are mutated in place and read inside useFrame, so scrolling
//   never causes a React render.

import type { SectionId } from "../data/sections";

export type Theme = "dark" | "light";
export type Mode = "immersive" | "brief";
export type Tier = "ultra" | "high" | "balanced" | "low" | "static";
export type StagePhase = "off" | "loading" | "ready" | "failed" | "lost";

export interface UiState {
  theme: Theme;
  mode: Mode;
  /** Tier currently in use (auto-chosen or the visitor's override). */
  tier: Tier;
  /** Visitor's explicit choice, or "auto". */
  tierChoice: Tier | "auto";
  reducedMotion: boolean;
  webgl: boolean;
  stage: StagePhase;
  activeSection: SectionId;
  focusedProject: string | null;
  hoveredProject: string | null;
  theatreCue: number;
  theatreFade: number;
  dfProduct: string | null;
  skill: string | null;
  musicObject: string | null;
  soundOn: boolean;
  chessPiece: string | null;
  snakeOpen: boolean;
  /** Real asset-loading progress for the intro (0..1). */
  loadProgress: number;
  loadPhase: "env" | "assets" | "stage" | "ready";
  introDone: boolean;
}

export const live = {
  /** Continuous section index: 2.5 means halfway from section 2 to 3. */
  scroll: 0,
  /** Pointer in normalised device coordinates (-1..1). */
  pointer: { x: 0, y: 0 },
  /** Last pointer target: true when over a transparent stage window. */
  pointerOnStage: false,
  /** Optical centre for the camera, in CSS pixels (set from stage windows). */
  frame: { x: 0, y: 0, w: 0, ready: false },
  /** Time the intro reveal started (performance.now()), or 0. */
  introAt: 0,
  /** Wall-clock fps sample from the performance monitor. */
  fps: 0,
};

const initial: UiState = {
  theme: "dark",
  mode: "immersive",
  tier: "high",
  tierChoice: "auto",
  reducedMotion: false,
  webgl: true,
  stage: "off",
  activeSection: "top",
  focusedProject: null,
  hoveredProject: null,
  theatreCue: 0,
  theatreFade: 2.5,
  dfProduct: null,
  skill: null,
  musicObject: null,
  soundOn: false,
  chessPiece: null,
  snakeOpen: false,
  loadProgress: 0,
  loadPhase: "env",
  introDone: false,
};

let state: UiState = initial;
const listeners = new Set<() => void>();

export const store = {
  get: () => state,
  set(patch: Partial<UiState>) {
    let changed = false;
    for (const key in patch) {
      const k = key as keyof UiState;
      if (state[k] !== patch[k]) {
        changed = true;
        break;
      }
    }
    if (!changed) return;
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** For server rendering: always the initial state. */
  getServer: () => initial,
};
