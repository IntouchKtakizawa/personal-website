# Kenta Takizawa — personal portfolio

The personal site of Intouch Kenta Takizawa: student developer in Bangkok, founder of
DevFoundy, theatre tech director, guitarist and drummer, songwriter and chess player.

[kentalabs.vercel.app](https://kentalabs.vercel.app/)

This site is about me and the things I make. DevFoundy, my student-run software and
learning project, has its own site at
[devfoundy.github.io/DevFoundy](https://devfoundy.github.io/DevFoundy/). Articles and
build notes are published there, not here. **This site has no blog, article feed or
publishing system.**

## What's on the page

| Cue | Section | 3D scene |
| --- | --- | --- |
| — | Hero + terminal | Real project screenshots floating on a stage |
| 01 | About | A studio-clay still life: laptop, guitar, theatre fixture, chess knight, books |
| 02 | Projects | Exhibition carousel; filters, cards / quick list, and a project dialog |
| 03 | DevFoundy | Hub and orbiting products with animated flow paths |
| 04 | Beyond the code | Chessboard you can turn; chess results, Be My Eyes |
| 05 | Theatre | Miniature stage with a working lighting desk (5 cues, real crossfades) |
| 06 | Music | Rose-lit studio; optional synthesised sounds, never autoplayed |
| 07 | Education | Spatial timeline |
| 08 | Skills | Constellation; pick a skill to see the projects that show it (no percentages) |
| 09 | Now & next | Separate boards for active and planned work |
| 10 | Contact | A floating `~/kenta` mark; public channels only |

Kept from earlier versions: expandable "why" stories, the Snake mini-game, the
working terminal and the dark ("stage") and light ("score") themes.

## How it's built (version 3)

React, TypeScript and Vite. The page is **prerendered to static HTML** at build
time, so every word, link and control works without JavaScript. A persistent
React Three Fiber stage then loads behind it. Every section is a scene on one
long stage, and the camera moves between them as you scroll (native scrolling,
no hijacking). There are no web fonts, trackers or third-party requests at
runtime.

| Mode | What you get |
| --- | --- |
| Immersive (default) | The 3D stage, on a quality tier picked for your device and adjusted while you browse |
| Brief (`?mode=brief`) | A fast, dense, recruiter-friendly page with no canvas and no intro |
| Static (`?quality=static`) | The full page with 2D fallbacks for every scene |

Settings (top right) switch the mode, quality (Auto, Ultra, High, Balanced,
Low, Static) and theme (stage / score). The site also respects
`prefers-reduced-motion`.

```
src/data/        ALL editable content: content.ts (projects, theatre, music, chess, skills…), copy.ts (prose)
src/sections/    one component per section
src/components/  header, settings, terminal, lighting console, project dialog, Snake…
src/three/       the 3D stage: scenes/, cameras/, lighting/, shaders/, performance/
scripts/         prerender.mjs (build), og-image.mjs (social card)
tests/           unit/ (Vitest: content honesty, lighting desk, tiers, parity with v2), e2e/ (Playwright)
docs/            architecture, design system, three.js, performance, accessibility, testing…
public/          images, favicon, robots.txt, sitemap.xml
```

## Updating content

1. Edit `src/data/content.ts` or `src/data/copy.ts`.
   - **Add a project:** append to `projects` and set `status` honestly. Add a
     card image to `public/images/projects/` (WebP) with real alt text. To show
     the project in the 3D exhibition, also give it a `screen` with its real
     pixel size. Only add `repo` / `live` URLs that exist.
   - **Add a certificate:** change a `learning` item's `kind` to `"certificate"`
     and add an `evidenceUrl`. Only list it once the certificate exists.
   - **Add a chess result, show or performance:** append to `chess`, `theatre`
     or `music.performances`. Use years, not exact dates.
2. Build and check:

   ```sh
   npm run build     # typecheck, build, prerender (fails on "DevFoundry")
   npm test          # content honesty, links, images, parity with v2, logic
   npm run test:e2e  # browser tests + screenshots (PW_CHANNEL=chrome uses installed Chrome, or run `npx playwright install` once)
   ```

The correct spelling is **DevFoundy**; the build fails on the misspelling.

## Preview

```sh
npm install
npm run dev       # development, http://localhost:5173
npm run preview   # the production build, http://localhost:4173
```

## Deployment

Vercel builds the site (`npm run build`, output `dist/`); see `vercel.json`. Push a
branch to get a preview deployment, and merge into `main` only after review. Rollback,
headers and caching are covered in [docs/deployment-guide.md](docs/deployment-guide.md).

After changing the domain, update `profile.siteUrl` in `src/data/content.ts`,
the canonical and OG URLs in `index.html`, and `public/sitemap.xml` and
`public/robots.txt`.

## Privacy and honesty rules

These apply to any future edit:

- No date of birth, address, phone number, private email, family details, school
  timetable, grades or private records.
- No names or identifiable photos of other students without permission.
- No invented user counts, revenue, partnerships, awards, testimonials or
  qualifications. Planned features are labelled as planned.
- No chess ratings (they change) and no claim of a chess title.
- No copyrighted audio or album art.
- DevFoundy is described as a student-run project, not a registered company or
  nonprofit.
- AI-assisted development is stated openly in the footer and on the projects where
  it applies (including this site: see the build notes section).

## Credits

Designed and built by Kenta Takizawa with AI coding assistance.
