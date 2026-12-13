import { devfoundy as df } from "../data/copy";
import { links } from "../data/content";
import { Section, CueLabel } from "../components/layout/Section";
import { ExtLink } from "../components/ui/ExtLink";
import { Rich } from "../components/ui/Rich";
import { TagList } from "../components/ui/TagList";
import { store } from "../state/store";
import { useUi } from "../hooks/useStore";
import { asset } from "../utils/asset";

function EcosystemControls() {
  const active = useUi((s) => s.dfProduct);
  return (
    <>
      <p className="stage-caption">
        <span aria-hidden="true">●</span> Ecosystem · highlight a product
      </p>
      <ul className="exhibit-list">
        {df.products.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className="exhibit-chip"
              aria-pressed={active === p.id}
              onClick={() => store.set({ dfProduct: active === p.id ? null : p.id })}
            >
              {p.label}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function DevFoundy() {
  return (
    <Section
      id="devfoundy"
      titleId="devfoundy-title"
      className="section--devfoundy"
      head={
        <>
          <CueLabel id="devfoundy" />
          <div className="df-head">
            <img className="df-mark" src={asset("images/devfoundy-mark.svg")} alt="" width={72} height={72} />
            <div>
              <h2 id="devfoundy-title" className="section-title">
                DevFoundy<span className="df-dot">.</span>
              </h2>
              <p className="df-tagline">{df.tagline}</p>
            </div>
          </div>
          <p className="lede">{df.lede}</p>
          <p>{df.body}</p>
        </>
      }
      stage={{ label: "DevFoundy ecosystem", controls: <EcosystemControls /> }}
    >
      <div className="df-mission plate">
        {df.mission.map((m) => (
          <div key={m.title}>
            <h3 className="mini-head">{m.title}</h3>
            <p>{m.text}</p>
          </div>
        ))}
      </div>

      <div className="academy plate">
        <figure className="academy-media">
          <img src={asset("images/projects/academy.webp")} alt={df.academy.imageAlt} width={1280} height={800} loading="lazy" decoding="async" />
        </figure>
        <div className="academy-body">
          <h3 className="block-title">{df.academy.title}</h3>
          <p>
            <Rich text={df.academy.body} />
          </p>
          <div className="feature-status">
            <div>
              <p className="mini-label mini-label--live">Live now</p>
              <ul className="check-list">
                {df.academy.live.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mini-label">Built, not switched on yet</p>
              <ul className="next-list">
                {df.academy.notYet.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </div>
          </div>
          <p className="muted">{df.academy.process}</p>
          <p>
            <ExtLink className="btn btn--small" href={links.academy}>
              Open the Academy
            </ExtLink>
          </p>
        </div>
      </div>

      <div className="df-columns">
        <div className="plate">
          <h3 className="mini-head">Products</h3>
          <ul className="product-list">
            {df.products.map((p) => (
              <li key={p.id}>
                <a href={`#project-${p.id}`}>{p.label}</a>
                <span>{p.note}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="plate">
          <h3 className="mini-head">What I do</h3>
          <TagList items={df.whatIDo} />
        </div>
        <div className="plate">
          <h3 className="mini-head">Writing</h3>
          <p>{df.writing}</p>
        </div>
      </div>

      <p className="df-links">
        <ExtLink className="btn" href={links.devfoundy}>
          Visit DevFoundy
        </ExtLink>
        <ExtLink className="btn btn--ghost" href={links.journal}>
          Read the journal
        </ExtLink>
      </p>
    </Section>
  );
}
