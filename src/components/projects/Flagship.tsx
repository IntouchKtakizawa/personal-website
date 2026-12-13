import { flagship as p } from "./projectUtils";
import { Status } from "../ui/Status";
import { ProjectFacts, ProjectLinks, Stack } from "./ProjectLinks";
import { store } from "../../state/store";
import { asset } from "../../utils/asset";

export function Flagship({ hidden }: { hidden?: boolean }) {
  return (
    <article
      className="project project--flagship flagship"
      id={`project-${p.id}`}
      data-categories={p.categories.join(" ")}
      aria-labelledby="flagship-title"
      hidden={hidden}
    >
      <figure className="project-media">
        <img src={asset(p.image!.src)} alt={p.image!.alt} width={1280} height={800} loading="lazy" decoding="async" />
      </figure>
      <div className="flagship-body">
        <div className="flagship-main">
          <div className="project-meta">
            <span className="kicker">Flagship project</span>
            <Status tone={p.status.tone} label={p.status.label} />
          </div>
          <h3 id="flagship-title" className="flagship-title">
            {p.title} {p.aka && <span className="aka">{p.aka}</span>}
          </h3>
          <p className="lede">{p.summary}</p>
          <p>{p.description}</p>
          <ul className="check-list">
            {p.highlights?.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </div>
        <div className="flagship-side">
          <p className="honesty">
            <strong>Honest label:</strong> {p.honesty}
          </p>
          <ProjectFacts p={p} />
          <Stack items={p.stack} />
          <div className="project-actions">
            <button
              type="button"
              className="btn btn--small btn--quiet exhibit-btn"
              onClick={() => store.set({ focusedProject: p.id })}
              aria-haspopup="dialog"
            >
              Inspect<span className="sr-only"> {p.title}</span>
            </button>
            <ProjectLinks p={p} />
          </div>
        </div>
      </div>
    </article>
  );
}
