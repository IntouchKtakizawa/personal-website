export type Tone = "live" | "building" | "early" | "archived";

export interface Profile {
  name: string;
  fullName: string;
  location: string;
  siteUrl: string;
  email: string;
  updated: string;
  roles: string[];
}

export interface Category {
  id: string;
  label: string;
}

export interface ProjectLink {
  label: string;
  href: string;
}

export interface Project {
  id: string;
  title: string;
  aka?: string;
  size: "flagship" | "feature" | "compact";
  categories: string[];
  status: { label: string; tone: Tone };
  year: string;
  summary: string;
  description?: string;
  highlights?: string[];
  next?: string[];
  involvement?: string;
  honesty?: string;
  learned?: string;
  why?: string;
  story?: string[];
  storyLabel?: string;
  stack: string[];
  image?: { src: string; alt: string };
  /** Screenshot for the 3D exhibition and the detail panel only (not the card). */
  screen?: { src: string; alt: string; width: number; height: number };
  repo?: string;
  live?: string;
  links?: ProjectLink[];
  note?: string;
  featured?: boolean;
  /** Internal link (same page) shown as an extra action, e.g. the case study. */
  caseStudy?: { label: string; href: string };
}

export interface TheatreCue {
  role: string;
  production: string;
  when: string;
  current?: boolean;
  summary: string;
  storyLabel?: string;
  story?: string[];
}

export interface Music {
  instruments: string[];
  tools: string[];
  originals: { title: string; status: string; note: string }[];
  performances: { when: string; text: string }[];
  listening: string[];
  genres: string[];
}

export interface Education {
  stage: string;
  subjects: string[];
  aLevelHopes: string[];
}

export interface Achievement {
  title: string;
  when: string;
  note?: string;
}

export interface LearningItem {
  title: string;
  provider: string;
  kind: "certificate" | "completed" | "in-progress" | "study";
  show: boolean;
  evidenceUrl?: string;
}

export interface SkillGroup {
  id: string;
  group: string;
  items: string[];
  evidence?: string[];
  evidenceText?: string;
}

export interface ChessResult {
  event: string;
  when: string;
  result: string;
  detail: string;
}

export interface NowItem {
  area: string;
  text: string;
}
