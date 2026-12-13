import { buildNotes as bn } from "../data/copy";
import { ExtLink } from "../components/ui/ExtLink";
import { useUi } from "../hooks/useStore";
import { TIER_LABEL } from "../three/performance/tiers";

function LiveReadout() {
  const tier = useUi((s) => s.tier);
  const stage = useUi((s) => s.stage);
  const mode = useUi((s) => s.mode);
  const webgl = useUi((s) => s.webgl);
  const state =
    mode === "brief" ? "off (Brief mode)" : !webgl ? "off (WebGL unavailable)" : tier === "static" ? "off (Static tier)" : stage === "ready" ? "running" : stage === "lost" ? "recovering" : stage === "failed" ? "failed, showing fallbacks" : "starting";
  return (
    <dl className="readout js-only">
      <div>
        <dt>3D stage</dt>
        <dd>{state}</dd>
      </div>
      <div>
        <dt>Quality tier</dt>
        <dd>{TIER_LABEL[tier]}</dd>
      </div>
    </dl>
  );
}

export function BuildNotes() {
  return (
    <section className="section section--notes" id="build-notes" aria-labelledby="notes-title">
      <div className="wrap">
        <p className="cue-label">
          <span>Appendix</span> Build notes
        </p>
        <div className="notes-head">
          <h2 id="notes-title" className="section-title section-title--small">
            {bn.title}
          </h2>
          <p className="section-intro">{bn.intro}</p>
          <LiveReadout />
        </div>
        <ul className="notes-grid">
          {bn.points.map((p) => (
            <li key={p.title} className="plate">
              <h3 className="mini-head">{p.title}</h3>
              <p>{p.text}</p>
            </li>
          ))}
        </ul>
        <p className="more-link">
          Source and the full engineering write-up: <ExtLink href={bn.repo}>personal-website on GitHub</ExtLink>.
        </p>
      </div>
    </section>
  );
}
