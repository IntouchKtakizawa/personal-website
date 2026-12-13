import { music } from "../data/content";
import { musicCopy as mc } from "../data/copy";
import { Section, CueLabel } from "../components/layout/Section";
import { Rich } from "../components/ui/Rich";
import { TagList } from "../components/ui/TagList";
import { store } from "../state/store";
import { useUi } from "../hooks/useStore";

export const studioItems = [
  { id: "guitar", label: "Guitar" },
  { id: "drums", label: "Drums" },
  { id: "pads", label: "MIDI pads" },
  { id: "vinyl", label: "Record" },
];

function StudioControls() {
  const active = useUi((s) => s.musicObject);
  const sound = useUi((s) => s.soundOn);
  return (
    <>
      <p className="stage-caption">
        <span aria-hidden="true">●</span> Studio · pick an instrument
      </p>
      <ul className="exhibit-list">
        {studioItems.map((o) => (
          <li key={o.id}>
            <button type="button" className="exhibit-chip" aria-pressed={active === o.id} onClick={() => store.set({ musicObject: active === o.id ? null : o.id })}>
              {o.label}
            </button>
          </li>
        ))}
        <li>
          <button type="button" className="exhibit-chip exhibit-chip--sound" aria-pressed={sound} onClick={() => store.set({ soundOn: !sound })}>
            {sound ? "Sound on" : "Sound off"}
          </button>
        </li>
      </ul>
      <p className="stage-note">Sound is off until you turn it on. Pads play short synthesised notes, generated in your browser.</p>
    </>
  );
}

export function Music() {
  return (
    <Section
      id="music"
      titleId="music-title"
      className="section--music"
      head={
        <>
          <CueLabel id="music" />
          <div className="music-head">
            <h2 id="music-title" className="section-title">
              Music
            </h2>
            <div className="eq" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => (
                <span key={i} />
              ))}
            </div>
          </div>
          <p className="lede music-lede">{mc.lede}</p>
        </>
      }
      stage={{ label: "Music studio", controls: <StudioControls /> }}
    >
      <div className="liner plate">
        <section className="liner-col" aria-labelledby="m-originals">
          <h3 id="m-originals" className="liner-head">
            Side A · Originals
          </h3>
          <ol className="tracklist">
            {music.originals.map((o) => (
              <li key={o.title}>
                <span className="track-title">{o.title}</span>
                <span className="track-status">{o.status}</span>
                <span className="track-note">{o.note}</span>
              </li>
            ))}
          </ol>
        </section>
        <section className="liner-col" aria-labelledby="m-live">
          <h3 id="m-live" className="liner-head">
            Side B · Live
          </h3>
          <ol className="tracklist tracklist--live">
            {music.performances.map((p) => (
              <li key={p.text}>
                <span className="track-when">{p.when}</span>
                <span>{p.text}</span>
              </li>
            ))}
          </ol>
        </section>
        <section className="liner-col" aria-labelledby="m-kit">
          <h3 id="m-kit" className="liner-head">
            Instruments &amp; tools
          </h3>
          <TagList items={music.instruments} strong />
          <TagList items={music.tools} />
        </section>
        <section className="liner-col" aria-labelledby="m-listen">
          <h3 id="m-listen" className="liner-head">
            On repeat
          </h3>
          <p className="listening">{music.listening.join(" · ")}</p>
          <TagList items={music.genres} />
        </section>
      </div>

      <div className="workflow plate">
        <h3 className="mini-head">How a song gets made</h3>
        <ol className="workflow-steps">
          {mc.workflow.map((w) => (
            <li key={w.step}>
              <span>{w.step}</span>
              <Rich text={w.text} />
            </li>
          ))}
        </ol>
        <p className="muted">
          <Rich text={mc.workflowNote} />
        </p>
      </div>
    </Section>
  );
}
