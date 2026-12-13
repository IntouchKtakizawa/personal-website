# Accessibility report

Target: **WCAG 2.2 AA**. The approach is structural: all content and every
control exist in semantic HTML. The 3D stage is decoration with extra
interaction paths. It is `aria-hidden`, and nothing in it is the only way to
do anything.

## Automated checks (passing)

`tests/e2e/a11y.spec.ts` runs **axe-core** with the tags `wcag2a`, `wcag2aa`,
`wcag21a`, `wcag21aa` and `wcag22aa` in four configurations: dark and light
themes, each in Immersive and Brief mode. **0 violations** in all four (13 Dec
2026, Chrome).

The run found one real issue, now fixed: after the intro closed it was
`aria-hidden` but still held a focusable "Skip intro" button
(`aria-hidden-focus`). The closing intro is now `inert` as well.

Automated tools catch only part of what matters. The rest is below.

## By principle

### Perceivable

- **Text alternatives:**
  - Project images have descriptive alt text; the content tests require alt
    text on every exhibition screenshot.
  - The 3D canvas wrapper is `aria-hidden="true"`. Everything shown in 3D is
    also in the HTML: the project screens are the project cards, the lighting
    looks are the cue list and status, and the skill constellation is the skill
    buttons and evidence panel.
- **Contrast:** checked by axe in both themes. The palettes keep v2's
  values, which were chosen for AA. axe cannot see canvas pixels, so the
  copy column was checked against the 3D separately. Each station's camera
  frames its subject inside its stage window, and on wide screens the camera
  pulls back to keep that fit. In screenshots of every station in both themes
  at 1440 px, no 3D object sits behind body text. The bounding-box script
  (`scripts/framing.mjs`) still reports up to about 100 px of floor elements
  (rugs, plinths, turntables) past the window edge at 1440 and 1920 px. These
  are low-contrast floor surfaces, not objects behind text, but they were
  judged by eye, not measured for contrast.
- **Adapts:** with CSS off or JavaScript off the page reads in logical order;
  the prerendered HTML is the whole site. The layout reflows to 390 px with no
  horizontal scrolling (see the screenshots in the testing report).
- **Audio:** no autoplay. The studio sounds are off until the visitor turns
  them on, and then play only on a click.

### Operable

- **Keyboard:**
  - A skip link comes first in the tab order (tested).
  - Every control is a native `button`, `a`, `input` or `select`. This
    includes the cue console and its GO button, the fade slider, the
    exhibition, studio, ecosystem and chess chips, the skill buttons, the
    filters, the settings and Snake.
  - The project dialog is a native `<dialog>`: focus moves in, Escape closes it,
    and focus returns to the button that opened it (tested).
- **Focus visible:** a global `:focus-visible` outline from the v2 design
  system, checked in the keyboard test.
- **No traps or timing:**
  - The intro can be skipped after 0.6 s and always ends by itself; failsafes
    release the page after 7 s and 8 s.
  - The intro never runs in Brief or Static mode, under reduced motion, or
    without WebGL2.
  - No content times out.
- **Motion:**
  - `prefers-reduced-motion` turns off the intro, idle animation, camera
    travel easing and decorative CSS motion; the canvas then renders on demand.
  - Theatre fades are capped at 0.3 s.
  - Nothing flashes more than three times a second. The Blackout cue is a
    single fade.
- **Scrolling is native:** no scroll-jacking, no snap points and no momentum
  overrides.
- **Pointer:** dragging the chessboard is optional; the piece buttons give
  the same selection. Controls meet the 24 px target size of WCAG 2.5.8; only
  inline text links are smaller, which the criterion exempts.

### Understandable

- **Language:** `lang="en"` on the page.
- **Predictable controls:** settings change only what they name. Mode and
  quality are radios and a select with visible labels.
- **Feedback:** live regions announce what changes. The filter status ("Showing
  4 projects"), the cue console ("Q3 live · Spotlight") and the intro's
  progress log all use them.

### Robust

- Native elements first. ARIA appears only where HTML has no equivalent:
  `aria-pressed` on toggle chips, `role="group"` labels and live regions.
- The site works without JavaScript (content and links), without WebGL
  (2D fallbacks), and after a WebGL context loss (tested).

## Scripted and manual checks done

| Check | How | Result |
| --- | --- | --- |
| Tab through the whole page (Brief mode, 1440 px) | Scripted: 166 focus stops, recording each element's name, visibility and focus style | All visible and labelled. One gap found and fixed: the terminal input had no focus indicator, so the prompt line now gets an outline when it has focus |
| Small targets | The same pass, flagging anything under 24 px | Only inline text links in sentences, which WCAG 2.5.8 exempts |
| Lighting console by keyboard | Scripted: Enter on a cue, Space on GO | Q3 fired, then GO fired Q4; the live status updated each time |
| Project dialog by keyboard | Playwright test | Opens; Escape closes it; focus returns to the opener |
| Reduced motion | Playwright emulation | Intro skipped; stage renders on demand |
| 390 px layout, both themes | Screenshots (see the testing report) | No horizontal scroll; the stage sits below the copy |
| Visual check of every 3D scene | `scripts/review-shots.mjs`: each station centred and captured, dark and light at 1440, dark at 768, both themes at 390, Static at 1440 and 390 | Found and fixed: the Education labels, the Projects carousel and the chess plinth sat behind the copy, and Static left a blank half-width column beside sections with no 2D fallback. After the fixes, no 3D object sits behind body text in any of those captures |

## Not yet done (gaps)

- **Real screen readers.** No full pass with VoiceOver (macOS or iOS) or NVDA
  has been recorded. The structure is semantic and axe passes, but a human
  screen-reader pass should happen before release.
- **200% zoom and text spacing.** Not formally tested at every width.
- **Third-party links.** Pages linked to (the apps themselves) are outside
  this audit.
