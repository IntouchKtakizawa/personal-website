import { theatre, theatreResponsibilities } from "../data/content";
import { theatreCopy as tc } from "../data/copy";
import { Section, CueLabel } from "../components/layout/Section";
import { Rich } from "../components/ui/Rich";
import { Story } from "../components/ui/Story";
import { TagList } from "../components/ui/TagList";
import { LightingConsole, TheatreFallback } from "../components/LightingConsole";

export function Theatre() {
  return (
    <Section
      id="theatre"
      titleId="theatre-title"
      className="section--theatre"
      head={
        <>
          <div className="theatre-intro">
          <CueLabel id="theatre" />
          <h2 id="theatre-title" className="section-title">
            {tc.title}
          </h2>
          <p className="section-intro">
            <Rich text={tc.intro} />
          </p>
          </div>
          <div className="theatre-desk">
            <LightingConsole />
            <p className="console-note muted">
              A working model of a lighting desk: each cue sets every fixture’s level, colour and focus, and GO crossfades
              between them. The looks are examples, not recreations of a real show.
            </p>
          </div>
        </>
      }
      stage={{ label: "Miniature stage", fallback: <TheatreFallback />, tall: true }}
    >
      <div className="theatre-grid">
        <div className="plate">
          <h3 className="mini-head">Cue sheet</h3>
          <ol className="cue-list">
            {theatre.map((t, i) => (
              <li key={t.role} className={`cue${t.current ? " cue--current" : ""}`}>
                <span className="cue-number" aria-hidden="true">
                  Q{String(theatre.length - i).padStart(2, "0")}
                </span>
                <div className="cue-body">
                  <div className="cue-head">
                    <h4>{t.role}</h4>
                    <span className="cue-when">{t.when}</span>
                  </div>
                  <p className="cue-production">{t.production}</p>
                  <p>{t.summary}</p>
                  {t.story && t.storyLabel && (
                    <Story label={t.storyLabel}>
                      {t.story.map((s) => (
                        <p key={s}>{s}</p>
                      ))}
                    </Story>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="theatre-side">
          <div className="panel panel--flat plate">
            <h3 className="mini-head">What I handle</h3>
            <ul className="check-list check-list--columns">
              {theatreResponsibilities.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
          <div className="panel panel--flat plate">
            <h3 className="mini-head">What it’s taught me</h3>
            <TagList items={tc.taught} />
            <p className="muted">
              <Rich text={tc.offStage} />
            </p>
          </div>
        </div>
      </div>

      <div className="bridge plate">
        <h3 className="block-title">{tc.bridge.title}</h3>
        <p>{tc.bridge.body}</p>
        <table className="bridge-table">
          <caption className="sr-only">How theatre practices map to software practices</caption>
          <thead>
            <tr>
              <th scope="col">In the theatre</th>
              <th scope="col">In software</th>
            </tr>
          </thead>
          <tbody>
            {tc.bridge.rows.map(([a, b]) => (
              <tr key={a}>
                <td>{a}</td>
                <td>{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
