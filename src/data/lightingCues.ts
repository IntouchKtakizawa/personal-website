// Example lighting states for the interactive rig in the Theatre section.
// These demonstrate the interface; they are not reproductions of real shows.
//
// A cue is a complete look: every fixture's level, colour and focus, plus
// the general wash and haze. GO crossfades from the current look to the
// next over the fade time, the way a lighting console does.

export interface FixtureState {
  /** 0..1 intensity */
  level: number;
  /** hex colour */
  color: string;
  /** focus point on the stage floor, metres from centre (x, z) */
  focus: [number, number];
  /** beam spread 0..1 (narrow to wide) */
  zoom: number;
}

export interface LightingCue {
  id: string;
  number: string;
  name: string;
  description: string;
  wash: { level: number; color: string };
  /** Cyclorama (back wall) colour and level. */
  cyc: { level: number; color: string };
  haze: number;
  fixtures: FixtureState[]; // 6 fixtures, stage left to stage right
}

const f = (level: number, color: string, x: number, z: number, zoom = 0.5): FixtureState => ({ level, color, focus: [x, z], zoom });

export const lightingCues: LightingCue[] = [
  {
    id: "warm",
    number: "Q1",
    name: "Warm stage wash",
    description: "Even amber-white front light across the whole stage: the look for a dialogue scene.",
    wash: { level: 0.85, color: "#ffd9a8" },
    cyc: { level: 0.35, color: "#f2ad52" },
    haze: 0.25,
    fixtures: [f(0.55, "#ffcf8f", -2.6, 0.6, 0.8), f(0.6, "#ffe2b8", -1.4, 0.2, 0.8), f(0.65, "#fff0d6", -0.3, 0.4, 0.8), f(0.65, "#fff0d6", 0.4, 0.4, 0.8), f(0.6, "#ffe2b8", 1.5, 0.2, 0.8), f(0.55, "#ffcf8f", 2.6, 0.6, 0.8)],
  },
  {
    id: "cool",
    number: "Q2",
    name: "Cool atmospheric wash",
    description: "Low blue-green light from above with haze, so the beams read in the air: night, or a scene change.",
    wash: { level: 0.25, color: "#7fb3ff" },
    cyc: { level: 0.7, color: "#2f5fb8" },
    haze: 0.85,
    fixtures: [f(0.7, "#5fa8ff", -2.8, -0.8, 0.35), f(0.5, "#74d9c8", -1.6, -1.2, 0.3), f(0.35, "#3d7bff", -0.5, -1.4, 0.25), f(0.35, "#3d7bff", 0.6, -1.4, 0.25), f(0.5, "#74d9c8", 1.7, -1.2, 0.3), f(0.7, "#5fa8ff", 2.8, -0.8, 0.35)],
  },
  {
    id: "spot",
    number: "Q3",
    name: "Spotlight",
    description: "Everything down except one tight special centre stage: a solo moment.",
    wash: { level: 0.04, color: "#ffffff" },
    cyc: { level: 0.05, color: "#202a40" },
    haze: 0.55,
    fixtures: [f(0, "#ffffff", -2.4, 0, 0.2), f(0, "#ffffff", -1.2, 0, 0.2), f(1, "#fff6e8", 0, 0.5, 0.12), f(0, "#ffffff", 0.2, 0, 0.2), f(0, "#ffffff", 1.2, 0, 0.2), f(0, "#ffffff", 2.4, 0, 0.2)],
  },
  {
    id: "performance",
    number: "Q4",
    name: "Performance lighting",
    description: "Saturated colour, crossing beams and a bright cyc: the big number.",
    wash: { level: 0.4, color: "#ffb6d9" },
    cyc: { level: 0.95, color: "#ec4f8f" },
    haze: 0.7,
    fixtures: [f(1, "#ec9fbd", 1.2, 0.3, 0.3), f(0.95, "#74d9a1", 2.2, -0.6, 0.3), f(1, "#f2ad52", -0.8, 0.8, 0.35), f(1, "#f2ad52", 0.8, 0.8, 0.35), f(0.95, "#74d9a1", -2.2, -0.6, 0.3), f(1, "#ec9fbd", -1.2, 0.3, 0.3)],
  },
  {
    id: "blackout",
    number: "Q5",
    name: "Blackout",
    description: "Everything to zero. On a real desk this is the cue you never want to fire early.",
    wash: { level: 0, color: "#000000" },
    cyc: { level: 0, color: "#000000" },
    haze: 0.2,
    fixtures: [f(0, "#000000", -2.4, 0), f(0, "#000000", -1.2, 0), f(0, "#000000", -0.4, 0), f(0, "#000000", 0.4, 0), f(0, "#000000", 1.2, 0), f(0, "#000000", 2.4, 0)],
  },
];
