import { next, now, profile } from "../data/content";
import { nowCopy } from "../data/copy";
import { Section, CueLabel } from "../components/layout/Section";

export function NowNext() {
  return (
    <Section
      id="now"
      titleId="now-title"
      head={
        <>
          <CueLabel id="now" />
          <h2 id="now-title" className="section-title">
            Now &amp; next
          </h2>
          <p className="dash-stamp">
            <span className="prompt">$ cat now.txt</span> · updated {profile.updated} · edited by hand, not a live feed
          </p>
          <div className="now-grid">
            <div className="dash plate">
              <h3 className="mini-head">
                <span className="dash-led dash-led--live" aria-hidden="true" /> Right now <span className="dash-tag">active</span>
              </h3>
              <ul className="now-list">
                {now.map((n) => (
                  <li key={n.area}>
                    <span className="now-area">{n.area}</span>
                    {n.text}
                  </li>
                ))}
              </ul>
            </div>
            <div className="dash plate">
              <h3 className="mini-head">
                <span className="dash-led dash-led--planned" aria-hidden="true" /> What I’m aiming for <span className="dash-tag dash-tag--planned">planned</span>
              </h3>
              <ol className="next-list next-list--numbered">
                {next.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ol>
              <p className="muted">{nowCopy.goalsNote}</p>
            </div>
          </div>
        </>
      }
      stage={{ label: "Status board" }}
    />
  );
}
