import { renderToString } from "react-dom/server";
import { App } from "./App";
import { profile, links } from "./data/content";

/** Called at build time by scripts/prerender.mjs. */
export function render() {
  return renderToString(<App />);
}

export function structuredData() {
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    alternateName: profile.fullName,
    url: profile.siteUrl,
    image: `${profile.siteUrl}images/og.jpg`,
    jobTitle: "Student developer",
    homeLocation: { "@type": "Place", name: profile.location },
    sameAs: [links.github, links.devfoundy],
    knowsAbout: [
      "Software engineering",
      "Artificial intelligence",
      "Web development",
      "Game development",
      "Interactive 3D graphics",
      "Theatre technical production",
      "Music composition",
      "Chess",
    ],
  };
  const site = { "@context": "https://schema.org", "@type": "WebSite", name: profile.name, url: profile.siteUrl };
  return [person, site];
}
