# Performance report

Measured 13 December 2026 with `scripts/perf.mjs` on the production build
(`npm run build`, served by `vite preview`). The raw output is in
[perf-results.json](perf-results.json).

## Method, and what it does and doesn't tell you

- **Machine:** MacBook Pro, Apple M1 Pro. **Browser:** installed Google
  Chrome, driven by Playwright in **headed** mode. WebGL renderer: "ANGLE
  Metal Renderer: Apple M1 Pro".
- **Load timings** (FCP, LCP, when the intro clears) are measured on
  `localhost`, so there is no network latency. They show the page's own cost,
  not what a visitor on a phone network sees.
- **Transfer sizes** use Resource Timing `transferSize`, which is
  gzip-compressed by the preview server. Vercel serves Brotli, which is
  slightly smaller.
- **Frame rate:** `requestAnimationFrame` intervals sampled while a script
  scrolls through all 11 sections (45 eased steps each, then 0.9 s at each
  station). That is about 15 s and 900 frames per run.
- **Mobile rows** use Chrome's device emulation (390×844, DPR 3, touch).
  **Emulation is not a phone:** the GPU and CPU are still the M1 Pro's, and no
  CPU throttling was applied. Those rows check the mobile layout and tier
  logic, not real-phone frame rates. **No measurement on a physical phone has
  been made yet** (see "Not yet measured").
- **Draw calls and triangles:** on Ultra and High they read 1, because the
  post-processing chain's last pass resets `renderer.info`. The scene's real
  numbers on those tiers are at least the Balanced figures.

## Results

| Tier | Viewport | FCP | LCP | Intro clears | Transfer (JS / images) | Mean fps | p95 frame | Worst frame | Draw calls | Triangles | Shader programs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Ultra | 1440×900 | 168 ms | 168 ms | 1.53 s | 767 KB (396 / 338) | 60.0 | 17.5 ms | 18 ms | n/a¹ | n/a¹ | 62 |
| High | 1440×900 | 128 ms | 128 ms | 1.51 s | 767 KB (396 / 338) | 60.0 | 17.4 ms | 18 ms | n/a¹ | n/a¹ | 62 |
| Balanced | 1440×900 | 132 ms | 132 ms | 1.48 s | 767 KB (396 / 338) | 60.0 | 17.5 ms | 18 ms | 11 | 3,212 | 29 |
| Low | 1440×900 | 136 ms | 136 ms | 1.47 s | 767 KB (396 / 338) | 60.0 | 17.4 ms | 18 ms | 9 | 1,350 | 27 |
| Static | 1440×900 | 132 ms | 132 ms | 0.16 s | 426 KB (99 / 294) | 59.9 | 17.4 ms | 34 ms | 0 | 0 | 0 |
| Low | 390×844 (emulated) | 144 ms | 144 ms | 1.34 s | 767 KB | 59.8 | 17.3 ms | 67 ms | 9 | 1,350 | 27 |
| Auto → Balanced | 390×844 (emulated) | 140 ms | 140 ms | 1.37 s | 769 KB | 58.9 | 17.4 ms | 183 ms | 11 | 3,212 | 12² |

¹ Post-processing resets the counters; see Method.
² Counted before every scene had been prewarmed.

Draw calls and triangles are for the frame at the end of the run (Contact
station), not a page-wide total.

## Bundle

From `npm run build`:

| Chunk | Minified | gzip | When it loads |
| --- | --- | --- | --- |
| `index` (React app, all content) | 325 kB | 102 kB | Always |
| CSS | 60 kB | 12 kB | Always |
| Prerendered HTML | 88 kB | 21 kB | Always |
| `Stage` (three, R3F, drei, stage core) | 1,024 kB | 277 kB | Only in Immersive mode with a 3D tier, after hydration |
| Scenes (9 chunks) | 6–19 kB each | 2–5 kB each | With the stage |

Vite warns that `Stage` is over its chunk-size limit. That chunk is three.js
itself plus R3F and the drei helpers in use; nothing loads it in Brief or
Static, or without WebGL, and the page is fully readable and interactive
before it arrives.

## Findings

- **The HTML comes first.** Content paints in about 130–170 ms locally,
  before any 3D code is fetched. The LCP element is the hero name (`span.hero-name`), not the canvas.
- **The intro clears after about 1.5 s** on a fast machine, once textures
  are uploaded, shaders compiled and the first frame drawn. The Skip button
  appears after 0.6 s, and failsafes release the page after 7 s and 8 s
  whatever happens.
- **Steady 60 fps on every tier** on this machine, with p95 frame times at the
  display's 16.7 ms cadence.
- **Hitches:** the worst single frames (67 ms and 183 ms in the mobile runs, 34
  ms in Static) come from first-time work: texture uploads, and shader
  compiles for scenes the idle-time prewarm hadn't reached yet. Prewarming
  (added after an earlier run showed a 384 ms hitch on Ultra) moved most of
  this off the scroll path.
- **The quality governor works as designed:** on Auto, the emulated phone
  started on Balanced, which `initialTier` chooses for a touch device.

## Not yet measured (honest gaps)

- **Real phones.** No iPhone or Android device has been tested. Run the same
  script against a preview deployment, or profile with Safari or Chrome
  remote debugging, before calling the mobile experience done.
- **Throttled network and CPU.** Lighthouse-style throttled runs have not been
  recorded.
- **Long sessions.** GPU memory over a long session has not been profiled.
  Textures are cached and disposed when the stage unmounts, and the
  context-loss path is tested.
