import { beyond } from "../data/copy";
import { chess } from "../data/content";
import { Section, CueLabel } from "../components/layout/Section";
import { Story } from "../components/ui/Story";
import { store } from "../state/store";
import { useUi } from "../hooks/useStore";

const pieces = [
  { id: "king", label: "King" },
  { id: "queen", label: "Queen" },
  { id: "knight", label: "Knight" },
  { id: "rook", label: "Rook" },
];

function ChessControls() {
  const active = useUi((s) => s.chessPiece);
  return (
    <>
      <p className="stage-caption">
        <span aria-hidden="true">●</span> Board · drag to turn, or pick a piece
      </p>
      <ul className="exhibit-list">
        {pieces.map((p) => (
          <li key={p.id}>
            <button type="button" className="exhibit-chip" aria-pressed={active === p.id} onClick={() => store.set({ chessPiece: active === p.id ? null : p.id })}>
              {p.label}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Beyond() {
  return (
    <Section
      id="beyond"
      titleId="beyond-title"
      head={
        <>
          <CueLabel id="beyond" />
          <h2 id="beyond-title" className="section-title">
            Beyond the code
          </h2>
          <h3 id="chess-title" className="block-title">
            Chess
          </h3>
          <p>{beyond.chess.body}</p>
        </>
      }
      stage={{ label: "Chess composition", controls: <ChessControls />, fallback: <div className="chess-board" aria-hidden="true" /> }}
    >
      <div className="beyond-grid">
        <article className="panel panel--chess plate" aria-labelledby="chess-title">
          <p className="muted">{beyond.chess.note}</p>
          <ol className="chess-log">
            {chess.map((c) => (
              <li key={c.event + c.when}>
                <span className="chess-when">{c.when}</span>
                <span className="chess-event">{c.event}</span>
                <span className="chess-result">{c.result}</span>
                <span className="chess-detail">{c.detail}</span>
              </li>
            ))}
          </ol>
        </article>

        <article className="panel plate" aria-labelledby="bme-title">
          <p className="mini-label mini-label--live">{beyond.bme.label}</p>
          <h3 id="bme-title" className="block-title">
            {beyond.bme.title}
          </h3>
          <p>{beyond.bme.body}</p>
          <Story label={beyond.bme.storyLabel}>
            {beyond.bme.story.map((s) => (
              <p key={s}>{s}</p>
            ))}
          </Story>
        </article>

        <article className="panel panel--interests plate" aria-labelledby="interests-title">
          <h3 id="interests-title" className="block-title">
            Also on my mind
          </h3>
          <dl className="interest-list">
            {beyond.interests.map((i) => (
              <div key={i.title}>
                <dt>{i.title}</dt>
                <dd>{i.text}</dd>
              </div>
            ))}
          </dl>
        </article>
      </div>
    </Section>
  );
}
