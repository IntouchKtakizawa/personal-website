import { useState } from "react";
import { categories, links } from "../data/content";
import { work } from "../data/copy";
import { Section, CueLabel } from "../components/layout/Section";
import { ExtLink } from "../components/ui/ExtLink";
import { Flagship } from "../components/projects/Flagship";
import { ProjectCard } from "../components/projects/ProjectCard";
import { compactProjects, exhibited, featureProjects, flagship, matchesFilter } from "../components/projects/projectUtils";
import { store } from "../state/store";
import { useUi } from "../hooks/useStore";

function ExhibitionControls() {
  const hovered = useUi((s) => s.hoveredProject);
  return (
    <>
      <p className="stage-caption">
        <span aria-hidden="true">●</span> Exhibition · select a screen
      </p>
      <ul className="exhibit-list">
        {exhibited.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className={`exhibit-chip${hovered === p.id ? " is-hot" : ""}`}
              aria-haspopup="dialog"
              onClick={() => store.set({ focusedProject: p.id })}
              onPointerEnter={() => store.set({ hoveredProject: p.id })}
              onPointerLeave={() => store.set({ hoveredProject: null })}
              onFocus={() => store.set({ hoveredProject: p.id })}
              onBlur={() => store.set({ hoveredProject: null })}
            >
              {p.title}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Projects() {
  const [filter, setFilter] = useState("all");
  const [announce, setAnnounce] = useState("");
  const [view, setView] = useState<"cards" | "list">("cards");

  const all = [flagship, ...featureProjects, ...compactProjects];
  const shown = all.filter((p) => matchesFilter(p, filter)).length;
  const compactShown = compactProjects.some((p) => matchesFilter(p, filter));

  const apply = (f: string) => {
    setFilter(f);
    const n = all.filter((p) => matchesFilter(p, f)).length;
    const label = categories.find((c) => c.id === f)?.label;
    setAnnounce(f === "all" ? `Showing all ${n} projects` : `Showing ${n} ${n === 1 ? "project" : "projects"} in ${label}`);
  };

  return (
    <Section
      id="work"
      titleId="work-title"
      head={
        <>
          <CueLabel id="work" />
          <h2 id="work-title" className="section-title">
            {work.title}
          </h2>
          <p className="section-intro">{work.intro}</p>
        </>
      }
      stage={{ label: "Project exhibition", controls: <ExhibitionControls />, tall: true }}
    >
      <div className="work-toolbar">
        <div className="filters js-only" role="group" aria-label="Filter projects by category">
          {[{ id: "all", label: "All" }, ...categories].map((c) => (
            <button key={c.id} type="button" className="filter" aria-pressed={filter === c.id} onClick={() => apply(c.id)}>
              {c.label}
            </button>
          ))}
        </div>
        <div className="view-toggle js-only" role="group" aria-label="Project layout">
          <button type="button" aria-pressed={view === "cards"} onClick={() => setView("cards")}>
            Cards
          </button>
          <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>
            Quick list
          </button>
        </div>
      </div>
      <p className="filter-status" role="status" aria-live="polite">
        {announce}
      </p>

      <div className={`work-body work-body--${view}`}>
        <Flagship hidden={!matchesFilter(flagship, filter)} />
        <div className="project-grid" id="project-grid">
          {featureProjects.map((p) => (
            <ProjectCard key={p.id} p={p} hidden={!matchesFilter(p, filter)} />
          ))}
        </div>
        <h3 className="subhead" id="more-projects" hidden={!compactShown}>
          More projects &amp; experiments
        </h3>
        <div className="project-grid project-grid--compact">
          {compactProjects.map((p) => (
            <ProjectCard key={p.id} p={p} hidden={!matchesFilter(p, filter)} />
          ))}
        </div>
        <p className="empty-state" hidden={shown > 0}>
          Nothing in this category yet.{" "}
          <button type="button" className="link-button" onClick={() => apply("all")}>
            Show all projects
          </button>
        </p>
      </div>

      <p className="more-link">
        Everything public is on <ExtLink href={links.github}>GitHub</ExtLink>.
      </p>
    </Section>
  );
}
