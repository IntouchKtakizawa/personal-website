import { links, profile } from "../data/content";
import { contactCopy as cc } from "../data/copy";
import { Section, CueLabel } from "../components/layout/Section";
import { ExtLink } from "../components/ui/ExtLink";

export function Contact() {
  return (
    <Section
      id="contact"
      titleId="contact-title"
      className="section--contact"
      head={
        <>
          <CueLabel id="contact" />
          <h2 id="contact-title" className="section-title">
            {cc.title}
          </h2>
          <p className="lede">{cc.lede}</p>
          <p>{cc.body}</p>
          <ul className="contact-list">
            <li>
              <span className="contact-label">Email</span>
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </li>
            <li>
              <span className="contact-label">GitHub</span>
              <ExtLink href={links.github}>github.com/IntouchKtakizawa</ExtLink>
            </li>
            <li>
              <span className="contact-label">DevFoundy</span>
              <ExtLink href={links.devfoundy}>devfoundy.github.io/DevFoundy</ExtLink>
            </li>
            <li>
              <span className="contact-label">Writing</span>
              <ExtLink href={links.journal}>Founder’s journal on DevFoundy</ExtLink>
            </li>
          </ul>
        </>
      }
      stage={{ label: "Curtain call" }}
    />
  );
}
