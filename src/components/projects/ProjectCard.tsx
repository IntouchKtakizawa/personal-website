import type { Project } from "../../data/types";
import { Status } from "../ui/Status";
import { Story } from "../ui/Story";
import { categoryLabel, shotOf } from "./projectUtils";
import { NotLiveYet, ProjectFacts, ProjectLinks, Stack } from "./ProjectLinks";
import { store } from "../../state/store";
import { asset } from "../../utils/asset";

export function ProjectCard({ p, hidden }: { p: Project; hidden?: boolean }) {
  const isFeature = p.size === "feature";
  const hasStory = Boolean(p.description || p.story?.length);
  return (
    <article
      className={`project project--${p.size}`}
      id={`project-${p.id}`}
      data-categories={p.categories.join(" ")}
      hidden={hidden}
      onPointerEnter={() => shotOf(p) && store.set({ hoveredProject: p.id })}
      onPointerLeave={() => store.set({ hoveredProject: null })}
    >
      {p.image && (
        <figure className="project-media">
          <img src={asset(p.image.src)} alt={p.image.alt} width={1280} height={800} loading="lazy" decoding="async" />
        </figure>
      )}
      <div className="project-body">
        <div className="project-meta">
          <Status tone={p.status.tone} label={p.status.label} />
          <span className="project-cats">{p.categories.map((c) => categoryLabel[c]).join(" · ")}</span>
        </div>
        <h3 className="project-title">{p.title}</h3>
        <p className="project-summary">{p.summary}</p>
        {!isFeature && p.learned && (
          <p className="why-line">
            <strong>Learned:</strong> {p.learned}
          </p>
        )}
        {p.why && <p className="why-line">{p.why}</p>}
        {hasStory && (
          <Story label={p.storyLabel ?? "More about this project"}>
            {p.description && <p>{p.description}</p>}
            {p.story?.map((s) => <p key={s}>{s}</p>)}
            {p.highlights && (
              <ul className="check-list">
                {p.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            )}
            {isFeature && <NotLiveYet items={p.next} />}
            {isFeature && <ProjectFacts p={p} />}
          </Story>
        )}
        <div className="project-foot">
        <Stack items={p.stack} />
        <div className="project-actions">
          {shotOf(p) && (
            <button
              type="button"
              className="btn btn--small btn--quiet exhibit-btn"
              onClick={() => store.set({ focusedProject: p.id })}
              aria-haspopup="dialog"
            >
              Inspect<span className="sr-only"> {p.title}</span>
            </button>
          )}
          <ProjectLinks p={p} />
        </div>
        </div>
      </div>
    </article>
  );
}
