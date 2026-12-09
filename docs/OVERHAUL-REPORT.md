# Portfolio overhaul — report

Branch: `feature/personal-portfolio-overhaul`, based on `main` @ `ffc68e6`.
Not pushed, not deployed, not merged.

1. [What changed](#1-what-changed)
2. [Restored and preserved features](#2-restored-and-preserved-features)
3. [Testing and QA](#3-testing-and-qa)
4. [Claims, links and assets to confirm](#4-claims-links-and-assets-to-confirm)
5. [Deliberately left out](#5-deliberately-left-out)
6. [Proposed GitHub repository description](#6-proposed-github-repository-description)
7. [Screenshots](#7-screenshots)

---

## 1. What changed

**Identity.** The site had been reduced to a narrow software-only portfolio. It now
presents the full picture: software, AI, DevFoundy, theatre tech, music, education,
chess and other interests. The title and meta description match the brief.

**Structure.** Content moved into `data/content.mjs`, and `scripts/render.mjs` writes
it into marked regions of `index.html`. The generated HTML is committed, so Vercel
still serves a static site with no build step. `npm run check` validates sync,
anchors, aria references, duplicate ids, local files, image alt text and the
"DevFoundry" misspelling.

**Design.** A "lighting desk meets terminal" system:

- Sections are numbered cues (Cue 01–10).
- Fonts: a serif display face over system sans, with monospace labels. No web fonts.
- Colour accents: green for code, amber for theatre, rose for music, sky for
  early-stage work.
- Themes: dark "stage" and light "score". The terminal stays dark in both.

**New sections and content:**

- **DevFoundy:** an honest status, plus DevFoundy Academy with separate "live" and
  "not yet" lists.
- **Projects:** 15 projects with filters. StageWrite is the flagship; FoundyCanvas,
  Foundy Flashcards, FoundyFit, Sleeve, Frontlines, StageTrack, Academy and others
  follow. Each has a status, its stack, what I did, what I learned, what's next and
  an honesty note where it applies.
- **Theatre:** a cue-sheet timeline, responsibilities, skills, and a table mapping
  theatre to software.
- **Music:** originals, live performances, instruments and tools, listening.
- **Education:** current study, achievements, and a learning area that keeps
  "studying" separate from "certified".
- **Skills:** grouped, with each group linked to the projects that show it. No
  percentage bars.
- **Chess:** tournament results. No rating and no title.
- **Now & next.**

**SEO and metadata:**

- Canonical URL, Open Graph and Twitter tags.
- New 1200×630 OG image, SVG favicon and apple-touch-icon.
- Person + WebSite JSON-LD.
- `sitemap.xml` and `robots.txt`.

**Images:**

- Real screenshots of each live product, 1280×800 WebP.
- Sleeve was captured with album art hidden.
- FoundyCanvas uses the repo's own screenshot.
- Frontlines uses the game's own key art.
- Removed the unused `stagewrite-ai.*` and `midpoint-demo.jpg`.

**Housekeeping:** `README.md` rewritten. `.vercelignore` added so docs, scripts, data
and tooling aren't deployed.

## 2. Restored and preserved features

| Feature | State |
| --- | --- |
| Terminal hero with typing animation | Restored. Roles come from data; typing is skipped under reduced motion |
| Expandable "why" stories | Restored: 11 stories, `aria-expanded` / `aria-controls`, open by default without JS |
| Snake game | Restored: themed colours, Space pauses, Esc closes and returns focus, best score saved locally |
| Theatre timeline (Clique, Aladdin, open house, Hakuna Matata) | Restored, with years only |
| Achievements (Interhouse Japanese, Top of Year ×3) | Restored |
| Chess tournaments (4) | Restored, without ratings |
| Be My Eyes volunteering + story | Restored, with reworded career line (see §4) |
| Student council 2023–2024 | Restored under interests |
| Midpoint, AlgosTheComic, ZOMBIE Invader | Kept in the compact project grid |
| Dark/light theme | Rebuilt: system preference by default, choice saved |
| Mobile menu | Rebuilt: Esc and outside-click close it |

## 3. Testing and QA

Local static server (`python3 -m http.server`) with Chrome DevTools automation.

### Automated

| Check | Result |
| --- | --- |
| `npm run check` | Pass: regions in sync, anchors, ids, aria refs, images, alt text, spelling |
| Lighthouse, mobile, light theme | Accessibility 100 · Best Practices 100 · SEO 100 |
| Lighthouse, desktop, dark theme | Accessibility 100 · Best Practices 100 · SEO 100 |
| Console | 0 errors |
| Network on load | 9 requests, 0 third-party; LCP ≈ 112 ms locally |
| External links (29) | All return HTTP 200 |

The first mobile Lighthouse run scored 92 on Accessibility. Two issues caused it: the
Snake toggle had no accessible name on mobile, and the terminal `ls` links were below
the 24 px touch-target size. Both are fixed.

### Manual / scripted interaction

- Theme toggle: switches and persists, and the aria-label updates.
- Typing animation runs and stops under `prefers-reduced-motion`.
- All 11 story toggles open and close with the correct `aria-expanded`.
- Filters:
  - Each category shows the right cards, including StageWrite under Music and AI.
  - The "More projects" heading hides when no compact card matches.
  - The empty state works.
  - The live region announces changes but stays silent on load.
- Snake: start, steer, pause, Esc to close, focus returns to the toggle.
- Skip link moves focus to `<main>`.
- Nav highlights the current section (`aria-current`).
- Mobile menu: opens, closes on link click, Esc and outside click.

### Responsive

- No horizontal overflow at 390 px, 768 px or 1440 px.
- At 768 px the filters wrap to two rows, and the flagship stacks cleanly.
- Layout bugs found and fixed:
  - The sticky header was see-through.
  - The flagship card left empty space beside its image.
  - The Academy image overflowed on mobile.
  - The chess board decoration overlapped the heading.
  - Live track rows were misaligned.

### Without JavaScript

Tested by serving a copy with scripts stripped:

- All 15 projects and all story text are visible.
- The filters, theme toggle and game are hidden.
- The page reads top to bottom.

### Not tested

- **Real Vercel deployment.** Nothing was pushed. Check the preview URL after you
  push, especially that `.vercelignore` behaves as expected.
- **Safari and Firefox.** Only Chromium was tested. The CSS uses
  `color-mix()` and `aspect-ratio`, both supported by current Safari and Firefox, but it hasn't been checked by eye.
- **Screen readers.** VoiceOver and NVDA weren't run. The structure was checked
  through the accessibility tree and Lighthouse only.
- **Social card previews.** The OG image renders locally, but the Facebook, X and
  LinkedIn validators need the public URL.

## 4. Claims, links and assets to confirm

Each item below is on the page, or was deliberately changed. Please confirm or
correct it before merging.

### Content claims

| # | Claim | Where | Why it needs you |
| --- | --- | --- | --- |
| 1 | "Year 10 · IGCSE" plus the subject list | Hero, About facts, Education | Commit `80ee624` removed education labels. The brief asks for an education section, so they're back. Confirm you're happy publishing the year group and subjects (no grades or school name are shown). |
| 2 | "Half Thai and half Japanese" | About | From earlier site copy. Confirm you want it public. |
| 3 | Top of Year — Japanese (×2), Top of Year — Financial Literacy, Interhouse Japanese 1st | Education | From the earlier site; no certificate was seen. |
| 4 | Chess results (Kings College 2025/2026, GBAC 2026, Pattana 2025) | Beyond | From the earlier site, including "national champion of Thailand" as an opponent and the player counts. |
| 5 | OpenAI Academy "AI Foundations" and "AI Design & API" | Education › Learning | Shown as **studying**, not certified, because no certificate was found. Add `evidenceUrl` if you have one. |
| 6 | OUT OF REACH: "original song · recording in progress · not released yet" | Music | No release was found. |
| 7 | Three 2026 Green Shecktors performances (band formerly BadiohLeg) | Music | From the earlier site. |
| 8 | AlgosTheComic: about 10K YouTube and 4,421 Instagram views | Projects | From the earlier site. These figures change, so update or remove them. |
| 9 | StageWrite: "hundreds of hours across several versions" | Projects | Your description of effort; confirm. |
| 10 | DevFoundy Academy: "54 courses published" | Projects, DevFoundy | Correct per the live catalog on 2026-12-09 (54 published, 19 in development). It will drift. |
| 11 | FoundyFit "Version 1.1 live" | Projects | Confirm the current version number. |
| 12 | Foundy Flashcards: Google sign-in, sync and sharing "built but not yet switched on" | Projects | Accurate while Firebase is unconfigured; update when it goes live. |
| 13 | Theatre roles and years (Clique tech director, current; Aladdin 2026; open house 2026; Hakuna Matata 2025) | Theatre | From earlier site and history; exact dates were removed on purpose. |

### Wording I changed

| # | Change | Reason |
| --- | --- | --- |
| 14 | Be My Eyes story: "biomedical / aerospace" became "medicine and assistive technology", and the career goal now points to software engineering | It now matches the rest of the site. Revert if the old wording is what you meant. |
| 15 | "SPIP Hack" became "a student hackathon" | The name identifies the school, which earlier commits deliberately removed. |
| 16 | "DNA Maker" dropped | It's mentioned in the brief, but no repo, page or file was found. Add it if it exists. |
| 17 | StageTrack shown as "Early experiment · private prototype, no public link yet" | No repo or page called StageTrack was found. The closest is a private motion-tracking prototype, whose repo name is not shown. Confirm the name and status. |

### Links

| # | Link | Note |
| --- | --- | --- |
| 18 | Midpoint, `https://midpoint-two.vercel.app` | Changed from `midpointopensource.netlify.app`. The Vercel URL is the one the Midpoint repo lists, but the Netlify one still responds too. Confirm which is canonical. |
| 19 | Sleeve, `https://intouchktakizawa.github.io/sleeve/` | The URL listed on the repo returns 401, so the GitHub Pages URL is used. |
| 20 | Frontlines | Live link only; the repo is private, so the page says "Source code is private." |
| 21 | DevFoundy, `https://devfoundy.github.io/DevFoundy/`; articles at `/journal.html` | No custom domain was found. |
| 22 | Academy, `https://devfoundyacadamy.is-cool.dev/` | Works over HTTPS. Note the domain's own spelling, "acadamy". |
| 23 | Contact email, the existing public Gmail from the old site | Confirm it's still the address you want public. |

### Assets

| # | Asset | Note |
| --- | --- | --- |
| 24 | Project screenshots in `images/projects/` | Captured from the live apps on 2026-12-09 and checked by eye: no accounts, usernames or other people visible. Sleeve was captured with album art hidden, which leaves its second hero button as a blank dark box. Recapture it if that bothers you. |
| 25 | Frontlines image | The game's own key art (`fortresses.png`), not a gameplay screenshot. |
| 26 | `images/devfoundy-mark.svg` | Copied from the DevFoundy repo (`assets/prints/mark.svg`). |
| 27 | No theatre or music photos | Earlier production photos were removed in git history and not restored, since they may show other students. Add approved photos if you have them. |

## 5. Deliberately left out

- **No blog, article feed, recent posts or Blog nav item.** Articles link to the
  DevFoundy journal.
- **Not shown in the showcase:**
  - The birthday-gift sites: family.
  - `openbridge`: it names other students.
  - The taxi-company and Miyako repos: possible family business.
- **Not restored from git history:** the school name, exact dates, Aladdin
  production photos and the CV.
- **Not shown:** chess ratings, chess titles, grades, timetables, and any user counts,
  revenue, partnerships or testimonials.

## 6. Proposed GitHub repository description

Not applied. Set it after merging if you like it:

> Personal site of Kenta Takizawa — student developer, DevFoundy founder, theatre
> tech director and musician. Static HTML/CSS/JS, content in one data file.

Suggested topics: `portfolio`, `personal-website`, `static-site`, `vanilla-js`,
`accessibility`.

## 7. Screenshots

`docs/screenshots/before/`, from the live site before the overhaul:

- `desktop.png`, `mobile.png`

`docs/screenshots/after/`, from the local build on this branch:

| File | View |
| --- | --- |
| `desktop-dark-hero.jpeg` | Hero + terminal, 1440 px, dark |
| `desktop-dark-about.jpeg` | About |
| `desktop-dark-work.jpeg` | Filters + StageWrite flagship |
| `desktop-dark-grid.jpeg` | Feature project grid |
| `desktop-dark-devfoundy.jpeg`, `desktop-dark-devfoundy2.jpeg` | DevFoundy + Academy |
| `desktop-dark-beyond.jpeg` | Chess, Be My Eyes, interests |
| `desktop-dark-theatre.jpeg` | Theatre cue sheet |
| `desktop-dark-music.jpeg` | Music liner notes |
| `desktop-dark-education.jpeg` | Education + learning |
| `desktop-dark-skills.jpeg` | Skills |
| `desktop-dark-contact.jpeg` | Contact + footer |
| `tablet-dark-projects.jpeg` | Projects at 768 px |
| `mobile-light-hero.jpeg` | Hero at 390 px, light |
| `mobile-light-menu.jpeg` | Mobile menu open, light |
