import { skills } from "../data/content";
import { skillsCopy as sc } from "../data/copy";
import { Section, CueLabel } from "../components/layout/Section";
import { projectById } from "../components/projects/projectUtils";
import { evidenceFor, skillKey } from "../utils/skillEvidence";
import { store } from "../state/store";
import { useUi } from "../hooks/useStore";

function SkillDetail() {
  const key = useUi((s) => s.skill);
  if (!key) {
    return <p className="skill-detail-empty">Select a skill to see the projects that use it.</p>;
  }
  const [groupId, ...rest] = key.split(":");
  const skill = rest.join(":");
  const ev = evidenceFor(skill, groupId);
  return (
    <div className="skill-detail">
      <p className="skill-detail-title">
        <span className="prompt">grep</span> {skill}
      </p>
      {ev.projects.length > 0 ? (
        <>
          <p className="skill-detail-meta">{ev.source === "stack" ? "Listed in the stack of:" : "Shown in this group’s projects:"}</p>
          <ul className="skill-detail-list">
            {ev.projects.map((p) => (
              <li key={p.id}>
                <a href={`#project-${p.id}`}>{p.title}</a>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="skill-detail-meta">{ev.text}</p>
      )}
    </div>
  );
}

export function Skills() {
  const active = useUi((s) => s.skill);
  return (
    <Section
      id="skills"
      titleId="skills-title"
      head={
        <>
          <CueLabel id="skills" />
          <h2 id="skills-title" className="section-title">
            {sc.title}
          </h2>
          <p className="section-intro">{sc.intro}</p>
          <div className="js-only" aria-live="polite">
            <SkillDetail />
          </div>
        </>
      }
      stage={{ label: "Skill constellation" }}
    >
      <div className="skills-grid">
        {skills.map((g) => (
          <section key={g.id} className="skill-group plate" aria-label={g.group} data-group={g.id}>
            <h3 className="mini-head">{g.group}</h3>
            <ul className="tag-list tag-list--buttons">
              {g.items.map((item) => {
                const k = skillKey(g.id, item);
                return (
                  <li key={item}>
                    <button type="button" className="skill-btn" aria-pressed={active === k} onClick={() => store.set({ skill: active === k ? null : k })}>
                      {item}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="skill-evidence">
              {g.evidence ? (
                <>
                  Seen in{" "}
                  {g.evidence.map((id, i) => (
                    <span key={id}>
                      <a href={`#project-${id}`}>{projectById[id].title}</a>
                      {i < g.evidence!.length - 1 ? ", " : ""}
                    </span>
                  ))}
                </>
              ) : (
                g.evidenceText
              )}
            </p>
          </section>
        ))}
      </div>
    </Section>
  );
}
