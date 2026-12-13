// The running order of the show. Cue numbers, nav labels and the 3D station
// for each section all come from this list.

export type SectionId =
  | "top"
  | "about"
  | "work"
  | "devfoundy"
  | "beyond"
  | "theatre"
  | "music"
  | "education"
  | "skills"
  | "now"
  | "contact";

export interface SectionDef {
  id: SectionId;
  cue: string | null;
  label: string;
  /** Shown in the main nav (the rest are reachable from the scene index). */
  nav: boolean;
  accent: "green" | "amber" | "rose";
}

export const sections: SectionDef[] = [
  { id: "top", cue: null, label: "Hero", nav: false, accent: "green" },
  { id: "about", cue: "01", label: "About", nav: true, accent: "green" },
  { id: "work", cue: "02", label: "Projects", nav: true, accent: "green" },
  { id: "devfoundy", cue: "03", label: "DevFoundy", nav: true, accent: "green" },
  { id: "beyond", cue: "04", label: "Beyond the code", nav: false, accent: "green" },
  { id: "theatre", cue: "05", label: "Theatre", nav: true, accent: "amber" },
  { id: "music", cue: "06", label: "Music", nav: true, accent: "rose" },
  { id: "education", cue: "07", label: "Education", nav: true, accent: "green" },
  { id: "skills", cue: "08", label: "Skills", nav: false, accent: "green" },
  { id: "now", cue: "09", label: "Now & next", nav: false, accent: "green" },
  { id: "contact", cue: "10", label: "Contact", nav: true, accent: "green" },
];

export const sectionIndex = Object.fromEntries(sections.map((s, i) => [s.id, i])) as Record<SectionId, number>;
