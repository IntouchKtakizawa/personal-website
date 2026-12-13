import { about } from "../data/copy";
import { Section, CueLabel } from "../components/layout/Section";
import { Rich } from "../components/ui/Rich";

const studioObjects = [
  { id: "code", label: "Code", note: "software" },
  { id: "guitar", label: "Guitar", note: "music" },
  { id: "fixture", label: "Fixture", note: "theatre" },
  { id: "knight", label: "Knight", note: "chess" },
  { id: "stack", label: "Notebook stack", note: "learning" },
];

export function About() {
  return (
    <Section
      id="about"
      titleId="about-title"
      head={
        <>
          <CueLabel id="about" />
          <h2 id="about-title" className="section-title">
            {about.title}
          </h2>
          <p className="lede">{about.lede}</p>
        </>
      }
      stage={{
        label: "Studio objects",
        fallback: (
          <ul className="object-legend" aria-hidden="true">
            {studioObjects.map((o) => (
              <li key={o.id}>
                <span>{o.label}</span>
                {o.note}
              </li>
            ))}
          </ul>
        ),
      }}
    >
      <div className="about-grid">
        <div className="about-text plate">
          {about.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <aside className="about-aside plate" aria-label="How I work and quick facts">
          <ol className="principles">
            {about.principles.map((p) => (
              <li key={p.title}>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </li>
            ))}
          </ol>
          <dl className="facts facts--about">
            {about.facts.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>
                  <Rich text={f.value} />
                </dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </Section>
  );
}
