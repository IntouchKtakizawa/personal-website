#!/usr/bin/env node
// Renders data/content.mjs into the marked regions of index.html.
//
//   npm run render   rewrite index.html
//   npm run check    exit 1 if index.html is out of date, or if any internal
//                    link, image or id reference is broken
//
// No dependencies. Regions look like:
//   <!-- render:projects -->…<!-- /render:projects -->
// Everything outside the markers is hand-written and left untouched.

import { readFile, writeFile, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import * as content from "../data/content.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const indexPath = path.join(root, "index.html");

const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const ext = (href, label, className = "") =>
  `<a${className ? ` class="${className}"` : ""} href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}<span class="ext" aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a>`;

const list = (items, className) =>
  `<ul class="${className}">${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;

const categoryLabel = Object.fromEntries(
  content.categories.map((c) => [c.id, c.label]),
);

const projectById = Object.fromEntries(content.projects.map((p) => [p.id, p]));

let storyCount = 0;
function story(label, paragraphs, extra = "") {
  storyCount += 1;
  const id = `story-${storyCount}`;
  return `
<button class="story-toggle" type="button" aria-expanded="false" aria-controls="${id}"><span class="story-toggle-icon" aria-hidden="true">&gt;</span> ${esc(label)}</button>
<div class="story-content" id="${id}"><div class="story-inner">${paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}${extra}</div></div>`;
}

function projectLinks(p) {
  const out = [];
  if (p.live) out.push(ext(p.live, "Live demo", "btn btn--small"));
  if (p.repo) out.push(ext(p.repo, "Source", "btn btn--small btn--ghost"));
  for (const l of p.links ?? []) out.push(ext(l.href, l.label, "btn btn--small btn--ghost"));
  const note = p.note ? `<span class="project-note">${esc(p.note)}</span>` : "";
  return out.length || note ? `<div class="project-links">${out.join("")}${note}</div>` : "";
}

const status = (s) => `<span class="status status--${s.tone}">${esc(s.label)}</span>`;
const cats = (p) =>
  `<span class="project-cats">${p.categories.map((c) => esc(categoryLabel[c])).join(" · ")}</span>`;

function facts(p) {
  const rows = [];
  if (p.involvement) rows.push(["My role", p.involvement]);
  if (p.learned) rows.push(["What I learned", p.learned]);
  if (!rows.length) return "";
  return `<dl class="facts">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
}

const nextList = (p) =>
  p.next?.length
    ? `<p class="mini-label">Not live yet</p>${list(p.next, "next-list")}`
    : "";

function image(p, eager = false) {
  if (!p.image) return "";
  return `<figure class="project-media"><img src="${esc(p.image.src)}" alt="${esc(p.image.alt)}" width="1280" height="800" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" /></figure>`;
}

function flagship() {
  const p = content.projects.find((x) => x.size === "flagship");
  return `
<article class="project project--flagship flagship" id="project-${p.id}" data-categories="${p.categories.join(" ")}" aria-labelledby="flagship-title">
  ${image(p)}
  <div class="flagship-body">
    <div class="flagship-main">
      <div class="project-meta"><span class="kicker">Flagship project</span>${status(p.status)}</div>
      <h3 id="flagship-title" class="flagship-title">${esc(p.title)} <span class="aka">${esc(p.aka ?? "")}</span></h3>
      <p class="lede">${esc(p.summary)}</p>
      <p>${esc(p.description)}</p>
      ${list(p.highlights, "check-list")}
    </div>
    <div class="flagship-side">
      <p class="honesty"><strong>Honest label:</strong> ${esc(p.honesty)}</p>
      ${facts(p)}
      ${list(p.stack, "stack")}
      ${projectLinks(p)}
    </div>
  </div>
</article>`;
}

function filters() {
  const used = new Set(content.projects.flatMap((p) => p.categories));
  const buttons = content.categories
    .filter((c) => used.has(c.id))
    .map((c) => `<button type="button" class="filter" data-filter="${c.id}" aria-pressed="false">${esc(c.label)}</button>`)
    .join("");
  return `<div class="filters" role="group" aria-label="Filter projects by category"><button type="button" class="filter" data-filter="all" aria-pressed="true">All</button>${buttons}</div>
<p class="filter-status" id="filter-status" role="status" aria-live="polite"></p>`;
}

function card(p) {
  const detailParas = [p.description].filter(Boolean);
  const detailExtra = `${p.highlights ? list(p.highlights, "check-list") : ""}${nextList(p)}${facts(p)}`;
  const details =
    p.size === "feature" && (detailParas.length || detailExtra)
      ? story("More about this project", detailParas, detailExtra)
      : "";
  const compactExtras =
    p.size === "compact"
      ? `${p.why ? `<p class="why-line">${esc(p.why)}</p>` : ""}${p.learned ? `<p class="why-line"><strong>Learned:</strong> ${esc(p.learned)}</p>` : ""}${p.story ? story(p.storyLabel, p.story) : ""}`
      : "";
  return `
<article class="project project--${p.size}" id="project-${p.id}" data-categories="${p.categories.join(" ")}">
  ${p.size === "feature" ? image(p) : ""}
  <div class="project-body">
    <div class="project-meta">${status(p.status)}${cats(p)}</div>
    <h3 class="project-title">${esc(p.title)}</h3>
    <p class="project-summary">${esc(p.summary)}</p>
    ${compactExtras}
    ${details}
    ${list(p.stack, "stack")}
    ${projectLinks(p)}
  </div>
</article>`;
}

function projectsGrid() {
  const rest = content.projects.filter((p) => p.size !== "flagship");
  const features = rest.filter((p) => p.size === "feature").map(card).join("");
  const compact = rest.filter((p) => p.size === "compact").map(card).join("");
  return `<div class="project-grid" id="project-grid">${features}</div>
<h3 class="subhead" id="more-projects">More projects &amp; experiments</h3>
<div class="project-grid project-grid--compact">${compact}</div>
<p class="empty-state" id="filter-empty" hidden>Nothing in this category yet. <button type="button" class="link-button" data-filter="all">Show all projects</button></p>`;
}

function theatreTimeline() {
  return `<ol class="cue-list">${content.theatre
    .map(
      (t, i) => `
<li class="cue${t.current ? " cue--current" : ""}">
  <span class="cue-number" aria-hidden="true">Q${String(content.theatre.length - i).padStart(2, "0")}</span>
  <div class="cue-body">
    <div class="cue-head"><h4>${esc(t.role)}</h4><span class="cue-when">${esc(t.when)}</span></div>
    <p class="cue-production">${esc(t.production)}</p>
    <p>${esc(t.summary)}</p>
    ${t.story ? story(t.storyLabel, t.story) : ""}
  </div>
</li>`,
    )
    .join("")}</ol>`;
}

function musicBlock() {
  const m = content.music;
  const originals = m.originals
    .map((o) => `<li><span class="track-title">${esc(o.title)}</span><span class="track-status">${esc(o.status)}</span><span class="track-note">${esc(o.note)}</span></li>`)
    .join("");
  const perf = m.performances
    .map((p) => `<li><span class="track-when">${esc(p.when)}</span><span>${esc(p.text)}</span></li>`)
    .join("");
  return `
<div class="liner">
  <section class="liner-col" aria-labelledby="m-originals"><h3 id="m-originals" class="liner-head">Side A · Originals</h3><ol class="tracklist">${originals}</ol></section>
  <section class="liner-col" aria-labelledby="m-live"><h3 id="m-live" class="liner-head">Side B · Live</h3><ol class="tracklist tracklist--live">${perf}</ol></section>
  <section class="liner-col" aria-labelledby="m-kit"><h3 id="m-kit" class="liner-head">Instruments &amp; tools</h3>${list(m.instruments, "tag-list tag-list--strong")}${list(m.tools, "tag-list")}</section>
  <section class="liner-col" aria-labelledby="m-listen"><h3 id="m-listen" class="liner-head">On repeat</h3><p class="listening">${m.listening.map(esc).join(" · ")}</p>${list(m.genres, "tag-list")}</section>
</div>`;
}

function educationBlock() {
  const e = content.education;
  return `
<div class="edu-grid">
  <section class="edu-col" aria-labelledby="e-now"><h3 id="e-now" class="mini-head">Now · ${esc(e.stage)}</h3>${list(e.subjects, "tag-list")}<p class="muted">Hoping to take ${e.aLevelHopes.map(esc).join(", ").replace(/, ([^,]*)$/, " and $1")} at A Level.</p></section>
  <section class="edu-col" aria-labelledby="e-ach"><h3 id="e-ach" class="mini-head">Recognition</h3><ul class="plain-list">${content.achievements
    .map((a) => `<li><span class="li-title">${esc(a.title)}</span><span class="li-meta">${esc(a.when)}${a.note ? ` · ${esc(a.note)}` : ""}</span></li>`)
    .join("")}</ul></section>
</div>`;
}

const kindLabel = {
  certificate: "Certificate",
  completed: "Completed",
  "in-progress": "In progress",
  study: "Independent study",
};

function learningBlock() {
  const items = content.learning.filter((l) => l.show !== false);
  const kinds = [...new Set(items.map((l) => l.kind))];
  return `<ul class="credential-grid">${items
    .map((l) => {
      const kind = l.kind === "certificate" && !l.evidenceUrl ? "completed" : l.kind;
      const proof = kind === "certificate" ? ext(l.evidenceUrl, "View certificate", "credential-link") : "";
      return `<li class="credential credential--${kind}"><span class="credential-kind">${kindLabel[kind]}</span><span class="credential-title">${esc(l.title)}</span><span class="credential-provider">${esc(l.provider)}</span>${proof}</li>`;
    })
    .join("")}</ul>
<p class="legend">${kinds.map((k) => `<span class="legend-item credential--${k}">${kindLabel[k]}</span>`).join("")}<span class="legend-note">Certificates are linked only where I can show one.</span></p>`;
}

function skillsBlock() {
  return `<div class="skills-grid">${content.skills
    .map((s) => {
      const evidence = s.evidence
        ? `<p class="skill-evidence">Seen in ${s.evidence
            .map((id) => `<a href="#project-${id}">${esc(projectById[id].title)}</a>`)
            .join(", ")}</p>`
        : `<p class="skill-evidence">${esc(s.evidenceText)}</p>`;
      return `<section class="skill-group" aria-label="${esc(s.group)}"><h3 class="mini-head">${esc(s.group)}</h3>${list(s.items, "tag-list")}${evidence}</section>`;
    })
    .join("")}</div>`;
}

function chessBlock() {
  return `<ol class="chess-log">${content.chess
    .map((c) => `<li><span class="chess-when">${esc(c.when)}</span><span class="chess-event">${esc(c.event)}</span><span class="chess-result">${esc(c.result)}</span><span class="chess-detail">${esc(c.detail)}</span></li>`)
    .join("")}</ol>`;
}

function nowBlock() {
  return `<ul class="now-list">${content.now
    .map((n) => `<li><span class="now-area">${esc(n.area)}</span>${esc(n.text)}</li>`)
    .join("")}</ul>`;
}

const nextBlock = () => `<ol class="next-list next-list--numbered">${content.next.map((n) => `<li>${esc(n)}</li>`).join("")}</ol>`;

function jsonLd() {
  const p = content.profile;
  const data = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: p.name,
    alternateName: p.fullName,
    url: p.siteUrl,
    image: new URL("images/og.jpg", p.siteUrl).href,
    jobTitle: "Student developer",
    homeLocation: { "@type": "Place", name: p.location },
    sameAs: [content.links.github, content.links.devfoundy],
    knowsAbout: [
      "Software engineering",
      "Artificial intelligence",
      "Web development",
      "Game development",
      "Theatre technical production",
      "Music composition",
      "Chess",
    ],
  };
  const org = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Kenta Takizawa",
    url: p.siteUrl,
  };
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>
    <script type="application/ld+json">${JSON.stringify(org)}</script>`;
}

const roles = () => `<script type="application/json" id="roles-data">${JSON.stringify(content.profile.roles)}</script>`;

const contactBlock = () => {
  const p = content.profile;
  return `<ul class="contact-list">
  <li><span class="contact-label">Email</span><a href="mailto:${esc(p.email)}">${esc(p.email)}</a></li>
  <li><span class="contact-label">GitHub</span>${ext(content.links.github, "github.com/IntouchKtakizawa")}</li>
  <li><span class="contact-label">DevFoundy</span>${ext(content.links.devfoundy, "devfoundy.github.io/DevFoundy")}</li>
  <li><span class="contact-label">Writing</span>${ext(content.links.journal, "Founder’s journal on DevFoundy")}</li>
</ul>`;
};

const regions = {
  jsonld: jsonLd,
  roles,
  flagship,
  filters,
  projects: projectsGrid,
  "theatre-timeline": theatreTimeline,
  "theatre-responsibilities": () => list(content.theatreResponsibilities, "check-list check-list--columns"),
  music: musicBlock,
  education: educationBlock,
  learning: learningBlock,
  skills: skillsBlock,
  chess: chessBlock,
  now: nowBlock,
  next: nextBlock,
  contact: contactBlock,
  updated: () => esc(content.profile.updated),
};

function render(html) {
  storyCount = 0;
  let out = html;
  for (const [name, fn] of Object.entries(regions)) {
    const re = new RegExp(`(<!-- render:${name} -->)[\\s\\S]*?(<!-- /render:${name} -->)`);
    if (!re.test(out)) throw new Error(`Missing marker region "${name}" in index.html`);
    out = out.replace(re, (_, open, close) => `${open}${fn().trim()}${close}`);
  }
  return out;
}

async function verify(html) {
  const problems = [];
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const [, href] of html.matchAll(/href="#([^"]*)"/g)) {
    if (href && !ids.has(href)) problems.push(`Broken in-page link: #${href}`);
  }
  for (const [, attr, ref] of html.matchAll(/aria-(controls|labelledby|describedby)="([^"]+)"/g)) {
    for (const id of ref.split(/\s+/)) if (!ids.has(id)) problems.push(`aria-${attr} points to missing id: ${id}`);
  }
  const dupes = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]).filter((id, i, all) => all.indexOf(id) !== i);
  for (const d of new Set(dupes)) problems.push(`Duplicate id: ${d}`);
  const local = [...html.matchAll(/(?:src|href)="((?!https?:|mailto:|#|data:)[^"]+)"/g)].map((m) => m[1]);
  for (const file of new Set(local)) {
    try {
      await access(path.join(root, file.split(/[?#]/)[0]));
    } catch {
      problems.push(`Missing local file: ${file}`);
    }
  }
  for (const [, tag] of html.matchAll(/(<img\b[^>]*>)/g)) {
    if (!/\salt="/.test(tag)) problems.push(`Image without alt: ${tag.slice(0, 80)}`);
  }
  if (/DevFoundry/.test(html)) problems.push('Misspelling "DevFoundry" found');
  return problems;
}

const current = await readFile(indexPath, "utf8");
const next = render(current);
const checkOnly = process.argv.includes("--check");
const problems = await verify(next);

if (checkOnly) {
  if (next !== current) problems.unshift("index.html is out of date: run `npm run render`");
} else if (next !== current) {
  await writeFile(indexPath, next);
  console.log("index.html updated");
} else {
  console.log("index.html already up to date");
}

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join("\n"));
  process.exit(1);
}
console.log("✓ links, ids, images and generated regions OK");
