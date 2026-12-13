# Testing report

Run on 13 December 2026, branch `feat/portfolio-3-immersive`, against the
production build.

## Summary

| Suite | Command | Result |
| --- | --- | --- |
| Types | `npx tsc --noEmit` (also the first step of `npm run build`) | Pass |
| Build and prerender | `npm run build` | Pass (fails on "DevFoundry"; see below) |
| Unit and content | `npm test` (Vitest, 7 files) | **36 / 36 pass** |
| End-to-end, Chromium | `PW_CHANNEL=chrome npm run test:e2e -- --project=chromium` | **30 / 30 pass** |
| End-to-end, WebKit | `npm run test:e2e -- --project=webkit` | **Not run**: Playwright's WebKit build isn't installed on this machine (`npx playwright install webkit` downloads it) |
| Accessibility (axe) | part of the e2e run | 0 violations; see [accessibility-report.md](accessibility-report.md) |
| Performance | `node scripts/perf.mjs --channel chrome --headed` | See [performance-report.md](performance-report.md) |

The Chromium tests used the installed Google Chrome (`PW_CHANNEL=chrome`),
so WebGL ran on the real GPU. Without that variable the config uses
Playwright's bundled headless Chromium with SwiftShader software WebGL.

## Unit tests (`tests/unit/`)

| File | What it guards |
| --- | --- |
| `content.test.ts` | Honesty rules: no "DevFoundry"; DevFoundy is never called a registered company; no chess ratings (a number near "rating", "Elo" or "FIDE"); no phone numbers; the published contact email is the only email; AI assistance stated. Integrity: unique ids, declared categories, every image and screenshot exists in `public/`, screenshots have real alt text, links are https, `#`, `/` or `mailto:` only, every skill group has evidence, 11 sections |
| `parity.test.ts` | **Content parity with v2:** every visible text block of 24 characters or more in the v2 page (`git show v2-static:index.html`) appears in the prerendered `dist/index.html`. It caught one regression during development: a "Seen in …" evidence line had changed. |
| `lightingDesk.test.ts` | Hex round-trip, linear-light colour mixing, crossfade endpoints, "move in black", mid-fade re-fire continuing from the live state, zero-time snap |
| `snake.test.ts` | Movement, no reversing, growth and score, wall collision |
| `tiers.test.ts` | Starting tier for capable desktops, no WebGL2, software renderers, Save-Data and small touch devices; adaptation never drops to Static and never exceeds the ceiling; budgets shrink monotonically |
| `rich-evidence.test.ts` | Inline markup parser; every skill has real evidence or an honest note |
| `terminal.test.ts` | Terminal commands: help, open (focuses a project), theme, mode, unknown commands, snake |

## End-to-end tests (`tests/e2e/`)

| Spec | Tests |
| --- | --- |
| `smoke.spec.ts` | Loads and hydrates, all sections present, scrolls the whole page with **zero requests to any other origin** and no console errors; without JavaScript, JSON-LD and the full content are present and the intro stays hidden |
| `features.spec.ts` | Nav jumps and updates the URL; filters narrow the list and announce it; Inspect opens the dialog, and Escape closes it with focus returned; the cue console fires cues and GO; the theme toggle switches and persists; Brief mode has no canvas and no intro; Static keeps the 2D fallbacks; **no WebGL** keeps the page working with no trap; reduced motion skips the intro; **WebGL context loss and restore**; **a missing screenshot (404)** leaves the stage running |
| `a11y.spec.ts` | axe in dark and light, Immersive and Brief; keyboard skip link and visible focus |
| `screenshots.spec.ts` | Both themes at **390, 430, 768, 1024, 1440 and 1920 px**: the top of the immersive page with the stage running, and the full page in Brief mode. That is 24 images, written to `test-results/screens/` (not committed) |

## Visual review tooling

| Script | What it does |
| --- | --- |
| `scripts/review-shots.mjs` | Centres each station's stage window and captures it, for dark and light at 1440, dark at 768, both themes at 390, and Static at 1440 and 390. Writes contact sheets to `test-results/review/` |
| `scripts/framing.mjs` | Projects each scene's bounding box to screen pixels and reports how far it extends past its stage window, at 1024, 1440 and 1920 px. Uses `window.__stage.bounds(i)` |

## Bugs found by testing, and fixed

1. The intro kept a focusable button while `aria-hidden` (axe
   `aria-hidden-focus`). It is now `inert` while closing.
2. The terminal input had no keyboard focus indicator (scripted tab-through).
   The prompt line now gets an outline.
3. A v2 skills evidence line had changed (parity test). The original
   evidence was restored, with the new project added alongside it.
4. Scenes stalled on the first visit while their shaders compiled
   (performance run). Hidden scenes are now prewarmed in idle time.
5. Several scenes extended behind the copy column (visual review and
   framing script): the Education labels, the Projects carousel and the
   chess plinth. The stations were reframed, the carousel and plinth
   shrunk, and the camera now pulls back on wide screens.
6. In Static, sections with no 2D fallback kept an empty half-width column.
   They now drop to one column.
7. The OG card was captured with the hero terminal mid-word. The capture
   script now waits for the typing to pause.
8. `vercel.json` had a `Permissions-Policy` directive (`interest-cohort`)
   that current Chrome logs as unrecognised. It is removed.
   `vite preview` doesn't apply `vercel.json`, so the e2e console check
   could not have caught this.

## Not covered

- **WebKit and Safari:** not run (see Summary), so Safari-specific WebGL and
  `<dialog>` behaviour is unverified.
- **Real phones:** layouts were checked by emulation only.
- **Screen readers:** no recorded VoiceOver or NVDA pass.
- **Visual regression:** the screenshots are for review, not pixel-diffed
  against baselines.
