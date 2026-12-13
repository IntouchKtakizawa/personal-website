import { categories, projects } from "../../data/content";
import type { Project } from "../../data/types";

export const categoryLabel: Record<string, string> = Object.fromEntries(categories.map((c) => [c.id, c.label]));
export const projectById: Record<string, Project> = Object.fromEntries(projects.map((p) => [p.id, p]));
export const flagship = projects.find((p) => p.size === "flagship")!;
export const featureProjects = projects.filter((p) => p.size === "feature");
export const compactProjects = projects.filter((p) => p.size === "compact");
/** Projects with a real screenshot: these become screens in the 3D exhibition. */
export const exhibited = projects.filter((p) => p.image);

export const matchesFilter = (p: Project, filter: string) => filter === "all" || p.categories.includes(filter);
