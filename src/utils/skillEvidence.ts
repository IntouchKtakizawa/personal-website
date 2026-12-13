// Which projects demonstrate a skill. Derived from data only: a project's
// own stack list, then the group's hand-picked evidence. Nothing invented.

import { projects, skills } from "../data/content";
import type { Project } from "../data/types";

const aliases: Record<string, string[]> = {
  "Three.js": ["Three.js", "React Three Fiber"],
  "WebGL shaders (AI-assisted)": ["GLSL"],
  "Git & GitHub": [],
  "Web Audio": ["Web Audio"],
  "Computer vision": ["Computer vision"],
  Firebase: ["Firebase"],
  Supabase: ["Supabase"],
  "Automated testing": ["Vitest", "Playwright", "Node test runner"],
  "Offline sync": ["PWA", "Dexie"],
};

export function evidenceFor(skill: string, groupId: string): { projects: Project[]; source: "stack" | "group" | "text"; text?: string } {
  const names = (aliases[skill] ?? [skill]).map((n) => n.toLowerCase());
  const direct = names.length ? projects.filter((p) => p.stack.some((s) => names.includes(s.toLowerCase()))) : [];
  if (direct.length) return { projects: direct, source: "stack" };
  const g = skills.find((s) => s.id === groupId)!;
  if (g.evidence?.length) return { projects: g.evidence.map((id) => projects.find((p) => p.id === id)!).filter(Boolean), source: "group" };
  return { projects: [], source: "text", text: g.evidenceText };
}

export const skillKey = (groupId: string, skill: string) => `${groupId}:${skill}`;
