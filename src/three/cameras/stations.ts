// Camera marks. Each section is a station on one long stage: its scene is
// built around `origin`, and the camera sits at origin + `eye`, looking at
// origin + `look`. Scroll position blends between neighbouring stations.

import { sections, type SectionId } from "../../data/sections";

export interface Station {
  origin: [number, number, number];
  eye: [number, number, number];
  look: [number, number, number];
  fov: number;
  /** 0 = neutral, 1 = theatre (darker house, amber), 2 = music (rose). */
  mood: 0 | 1 | 2;
  /**
   * Stage-window width ÷ viewport height the station was composed at
   * (1440×900). On wider screens the camera pulls back to keep that fit.
   */
  fit?: number;
}

export const STATION_SPACING = 46;

const defs: Record<SectionId, Omit<Station, "origin">> = {
  top: { eye: [0.5, 1.3, 12.4], look: [0, 0.85, -0.6], fov: 34, mood: 0, fit: 0.475 },
  about: { eye: [-2.97, 3.2, 11.07], look: [0, 0.9, 0], fov: 32, mood: 0 },
  work: { eye: [-0.35, 1.75, 15.04], look: [-0.35, 1.35, 0], fov: 34, mood: 0 },
  devfoundy: { eye: [2.42, 3.99, 14.11], look: [0, 0.9, 0], fov: 33, mood: 0 },
  beyond: { eye: [6.36, 7.41, 11.96], look: [0, 0.3, 0], fov: 30, mood: 0 },
  theatre: { eye: [0, 3.09, 21.44], look: [0, 2.05, 0], fov: 33, mood: 1 },
  music: { eye: [-2.88, 3.31, 14.05], look: [0.2, 1.15, 0], fov: 32, mood: 2 },
  education: { eye: [5.2, 2.6, 11.49], look: [-0.55, 1.1, 0], fov: 32, mood: 0 },
  skills: { eye: [0, 1.4, 11.76], look: [0, 1.4, 0], fov: 34, mood: 0 },
  now: { eye: [-2.03, 2.01, 10.26], look: [0, 1.2, 0], fov: 32, mood: 0 },
  contact: { eye: [0, 1.4, 7.2], look: [0, 1.3, 0], fov: 30, mood: 0 },
};

export const stations: Station[] = sections.map((s, i) => ({
  ...defs[s.id],
  origin: [0, 0, -i * STATION_SPACING],
}));

export const stationIndex = (id: SectionId) => sections.findIndex((s) => s.id === id);
