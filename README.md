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

| Cue | Section | Notes |
| --- | --- | --- |
| — | Hero + terminal | Typed roles, `ls ~/kenta` jump links, `now.txt` |
| 01 | About | Who I am, how I work, quick facts |
| 02 | Projects | Filterable showcase: StageWrite as flagship, feature grid, compact grid |
| 03 | DevFoundy | Mission, honest status, DevFoundy Academy, links out |
| 04 | Beyond the code | Chess results, Be My Eyes, other interests |
| 05 | Theatre | Cue-sheet timeline, responsibilities, theatre ↔ software |
| 06 | Music | Originals, live performances, instruments and tools |
| 07 | Education | Current study, achievements, learning in progress |
| 08 | Skills | Grouped skills, each linked to the projects that show it (no percentage bars) |
| 09 | Now & next | What I'm working on and what's coming |
| 10 | Contact | Public channels only |

Also kept from earlier versions: expandable "why" stories, the Snake mini-game, and
dark ("stage") and light ("score") themes.

## How it's built

Plain HTML, CSS and JavaScript. There are no frameworks, web fonts, trackers or
third-party requests at runtime.

```
index.html          page shell + generated regions
style.css           design tokens, themes, layout, print
script.js           theme, nav, typing, stories, filters, Snake
data/content.mjs    ALL editable content (projects, theatre, music, chess, …)
scripts/render.mjs  writes content into index.html and checks it
images/             favicon, OG image, project screenshots
docs/               overhaul report, QA notes, screenshots (not deployed)
```

The page still works without JavaScript. Every project and story is visible, and the
JS-only controls (filters, theme toggle, game) are hidden.

## Updating content

Content lives in [`data/content.mjs`](data/content.mjs) as plain objects. The rendered
HTML is committed, so the deployed site needs no build step.

1. Edit `data/content.mjs`. Common changes:
   - **Add a project:** append to `projects`, set `status` honestly (`live`,
     `building` or `early`), add an image to `images/projects/` (1280×800 WebP) with
     real alt text, and only add `repo` / `live` URLs that exist.
   - **Add a certificate:** change a `learning` item's `kind` from `"study"` to
     `"certificate"` and add an `evidenceUrl`. Only list it once the certificate exists.
   - **Add a chess result, show or performance:** append to `chess`, `theatre` or
     `music.performances`. Use years, not exact dates.
2. Render, then check:

   ```sh
   npm run render   # writes the <!-- render:NAME --> regions in index.html
   npm run check    # verifies regions are in sync, links, ids, images, spelling
   ```

3. Preview locally (below) and commit `data/content.mjs` together with `index.html`.

Don't hand-edit anything between `<!-- render:NAME -->` and `<!-- /render:NAME -->`,
because the next render overwrites it. Everything outside those markers is hand-written
and safe to edit directly.

`npm run check` also fails if "DevFoundry" (misspelled) appears anywhere. The correct
spelling is **DevFoundy**.

Node 20+ is only needed for `render` / `check`. The site itself has no dependencies.

## Preview

```sh
npm run serve        # or: python3 -m http.server 8000
```

Open http://localhost:8000.

## Deployment

Vercel serves the repository as a static site with no build command. `package.json`
deliberately has no `build` script, so Vercel doesn't try to run one.
`.vercelignore` keeps `docs/`, `scripts/`, `data/` and tooling files out of the
deployment.

After changing the domain, update `profile.siteUrl` in `data/content.mjs`, the
canonical / OG URLs in the `<head>` of `index.html`, `sitemap.xml` and `robots.txt`.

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
  it applies.

## Credits

Designed and built by Kenta Takizawa with AI coding assistance.
