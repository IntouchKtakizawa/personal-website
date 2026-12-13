import { hero } from "../data/copy";
import { links } from "../data/content";
import { ExtLink } from "../components/ui/ExtLink";
import { Terminal } from "../components/Terminal";
import { exhibited, shotOf } from "../components/projects/projectUtils";
import { asset } from "../utils/asset";

/** Static stand-in for the 3D exhibition: real screenshots in perspective. */
function HeroFallback() {
  const shots = exhibited.slice(0, 5);
  return (
    <div className="hero-fallback" aria-hidden="true">
      {shots.map((p, i) => (
        <img key={p.id} src={asset(shotOf(p)!.src)} alt="" width={1280} height={800} loading={i < 2 ? "eager" : "lazy"} style={{ ["--i" as string]: i }} />
      ))}
    </div>
  );
}

export function Hero() {
  return (
    <section className="hero section--top" id="top" aria-labelledby="hero-title">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">{hero.eyebrow}</p>
          <h1 id="hero-title">
            <span className="hero-hi">Hi, I’m </span>
            <span className="hero-name">Kenta Takizawa.</span>
          </h1>
          <p className="hero-sub">{hero.sub}</p>
          <p className="hero-intro">{hero.intro}</p>
          <div className="hero-actions">
            <a className="btn" href="#work">
              Explore my work
            </a>
            <a className="btn btn--ghost" href="#about">
              About me
            </a>
          </div>
          <p className="hero-links">
            <ExtLink href={links.github}>GitHub</ExtLink>
            <ExtLink href={links.devfoundy}>DevFoundy</ExtLink>
          </p>
        </div>
        <div className="hero-side">
          <div className="stage-window stage-window--hero" data-stage="top">
            <div className="stage-fallback">
              <HeroFallback />
            </div>
          </div>
          <Terminal />
        </div>
      </div>
      <p className="hero-hint js-only" aria-hidden="true">
        <span>scroll</span>
      </p>
    </section>
  );
}
