import { achievements, education, learning } from "../data/content";
import { educationCopy as ec } from "../data/copy";
import { Section, CueLabel } from "../components/layout/Section";
import { TagList } from "../components/ui/TagList";

const kindLabel = { certificate: "Certificate", completed: "Completed", "in-progress": "In progress", study: "Independent study" } as const;

export function Education() {
  const shown = learning.filter((l) => l.show);
  const kinds = [...new Set(shown.map((l) => l.kind))];
  return (
    <Section
      id="education"
      titleId="education-title"
      head={
        <>
          <CueLabel id="education" />
          <h2 id="education-title" className="section-title">
            {ec.title}
          </h2>
          <p className="section-intro">{ec.intro}</p>
        </>
      }
      stage={{ label: "Learning timeline" }}
    >
      <div className="edu-grid">
        <section className="edu-col plate" aria-labelledby="e-now">
          <h3 id="e-now" className="mini-head">
            Now · {education.stage}
          </h3>
          <TagList items={education.subjects} />
          <p className="muted">Hoping to take {education.aLevelHopes.join(", ").replace(/, ([^,]*)$/, " and $1")} at A Level.</p>
        </section>
        <section className="edu-col" aria-labelledby="e-ach">
          <h3 id="e-ach" className="mini-head">
            Recognition
          </h3>
          <ol className="timeline">
            {achievements.map((a) => (
              <li key={a.title + a.when} className="timeline-item plate">
                <span className="timeline-dot" aria-hidden="true" />
                <span className="li-title">{a.title}</span>
                <span className="li-meta">{[a.when, a.note].filter(Boolean).join(" · ")}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <h3 className="subhead" id="learning-title">
        Independent learning
      </h3>
      <ul className="credential-grid">
        {shown.map((l) => (
          <li key={l.title} className={`credential credential--${l.kind} plate`}>
            <span className="credential-kind">{kindLabel[l.kind]}</span>
            <span className="credential-title">{l.title}</span>
            <span className="credential-provider">{l.provider}</span>
          </li>
        ))}
      </ul>
      <p className="legend">
        {kinds.map((k) => (
          <span key={k} className={`legend-item credential--${k}`}>
            {kindLabel[k]}
          </span>
        ))}
        <span className="legend-note">Certificates are linked only where I can show one.</span>
      </p>
    </Section>
  );
}
