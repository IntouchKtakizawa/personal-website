# Migration notes: v2 (static) → v3 (immersive)

## What changed

| v2 | v3 |
| --- | --- |
| Hand-written `index.html`, `style.css`, `script.js` | React and TypeScript components, built by Vite |
| `data/content.mjs` + `scripts/render.mjs` writing marked regions | `src/data/content.ts` (typed) and `src/data/copy.ts` (prose), prerendered by `scripts/prerender.mjs` |
| No build step on Vercel | `npm run build` on Vercel (typecheck → client → SSR → prerender) |
| `npm run check` (links, ids, images, spelling) | `npm test`: Vitest content checks (spelling, privacy, links, images) plus the v2 → v3 parity test |
| Static screenshots in cards | The same cards, plus a 3D exhibition of screenshots and a project dialog |
| No 3D | A persistent 3D stage with 11 scenes, quality tiers and fallbacks |

## What was kept

- **Content:**
  - Every section, word for word. `tests/unit/parity.test.ts` checks every v2
    text block against the prerendered v3 HTML.
  - The `#ids`, so old deep links still work.
  - The JSON-LD, the meta and OG tags, `robots.txt` and `sitemap.xml`.
- **Behaviour:** the Snake game, the expandable stories, the project filters,
  and the theme names (stage and score) with their persisted choice.
- **Rules:** the privacy rules, the AI disclosure, the honest project statuses,
  and "DevFoundy" (the build fails on "DevFoundry").
- **Runtime:** no web fonts, trackers or third-party requests.

## Moved

- `images/`, `favicon.svg`, `robots.txt` and `sitemap.xml` moved to `public/`
  and are served from the same URLs.
- `style.css` lives on, verbatim, as `src/styles/legacy.css`.
- `script.js` behaviour is now spread across React components (theme, nav,
  terminal typing, stories, filters, Snake).

## Removed

`script.js`, `style.css` (now `legacy.css`), `scripts/render.mjs` and
`.vercelignore`. All of them are still in git history and at the `v2-static`
tag.

## Editing content now

1. Edit `src/data/content.ts` (projects, theatre, music, chess, skills, now)
   or `src/data/copy.ts` (prose).
2. Run `npm run build && npm test`. Both fail on broken images, unsafe links,
   the misspelling and any lost v2 text.
3. Run `npm run preview`.

To show a project in the 3D exhibition, give it a `screen`: a screenshot in
`public/images/projects/`, with its real pixel width and height and real alt
text.
