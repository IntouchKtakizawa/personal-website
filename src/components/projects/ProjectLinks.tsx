import type { Project } from "../../data/types";
import { ExtLink } from "../ui/ExtLink";

export function ProjectLinks({ p }: { p: Project }) {
  const hasAny = p.live || p.repo || p.links?.length || p.note || p.caseStudy;
  if (!hasAny) return null;
  return (
    <div className="project-links">
      {p.live && (
        <ExtLink className="btn btn--small" href={p.live}>
          Live demo
        </ExtLink>
      )}
      {p.repo && (
        <ExtLink className="btn btn--small btn--ghost" href={p.repo}>
          Source
        </ExtLink>
      )}
      {p.links?.map((l) => (
        <ExtLink key={l.href} className="btn btn--small btn--ghost" href={l.href}>
          {l.label}
        </ExtLink>
      ))}
      {p.caseStudy && (
        <a className="btn btn--small btn--ghost" href={p.caseStudy.href}>
          {p.caseStudy.label}
        </a>
      )}
      {p.note && <span className="project-note">{p.note}</span>}
    </div>
  );
}

export function ProjectFacts({ p }: { p: Project }) {
  if (!p.involvement && !p.learned) return null;
  return (
    <dl className="facts">
      {p.involvement && (
        <div>
          <dt>My role</dt>
          <dd>{p.involvement}</dd>
        </div>
      )}
      {p.learned && (
        <div>
          <dt>What I learned</dt>
          <dd>{p.learned}</dd>
        </div>
      )}
    </dl>
  );
}

export function NotLiveYet({ items }: { items?: string[] }) {
  if (!items?.length) return null;
  return (
    <>
      <p className="mini-label">Not live yet</p>
      <ul className="next-list">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </>
  );
}

export function Stack({ items }: { items: string[] }) {
  return (
    <ul className="stack" aria-label="Built with">
      {items.map((s) => (
        <li key={s}>{s}</li>
      ))}
    </ul>
  );
}
