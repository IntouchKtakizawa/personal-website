import { sections } from "../../data/sections";
import { useUi } from "../../hooks/useStore";

/** The spatial progress indicator: one tick per scene, like a cue list. */
export function SceneIndex() {
  const active = useUi((s) => s.activeSection);
  const activeIndex = sections.findIndex((s) => s.id === active);
  return (
    <nav className="scene-index js-only" aria-label="Scenes">
      <ol>
        {sections.map((s, i) => (
          <li key={s.id} className={i < activeIndex ? "is-past" : undefined}>
            <a href={`#${s.id}`} aria-current={active === s.id ? "step" : undefined} data-accent={s.accent}>
              <span className="scene-tick" aria-hidden="true" />
              <span className="scene-label">
                {s.cue ? `${s.cue} ` : ""}
                {s.label}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
