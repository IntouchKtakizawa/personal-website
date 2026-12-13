# Asset licences

The site ships no third-party media and makes no third-party requests at
runtime (a Playwright test enforces this).

## Images

| File | What | Source / licence |
| --- | --- | --- |
| `images/projects/*.webp` | Screenshots of Kenta's own apps (StageWrite, Frontlines, Sleeve, FoundyCanvas, Foundy Flashcards, FoundyFit, DevFoundy Academy, Midpoint) | Captured by Kenta from his own projects. © Kenta Takizawa. |
| `images/og.jpg` | Social card | Rendered from this site by `scripts/og-image.mjs`. © Kenta Takizawa. |
| `images/devfoundy-mark.svg`, `favicon.svg`, `apple-touch-icon.png` | DevFoundy and `~/kenta` marks | Made for these projects. © Kenta Takizawa. |

## 3D

No models, HDRIs or textures are downloaded. Everything in the 3D stage is
generated in code: primitives, lathe, extrude and tube geometry, canvas-drawn
labels and custom shaders. The lighting environment is built from drei
`Lightformer` planes rendered locally, not from an HDRI file.

## Type

System fonts only: Iowan Old Style / Palatino for display, the platform UI
sans-serif, and `ui-monospace` / SF Mono for code. There are no web fonts and
none are downloaded. The 3D labels draw with the same system fonts onto a
canvas. drei `Text`, which fetches a font from a CDN, is deliberately not used.

## Audio

The music section uses no recordings and no album art. The optional studio
sounds are synthesised in the browser with the Web Audio API (oscillators and
noise with an envelope). They play only after the visitor turns Sound on and
clicks a pad or drum. Nothing autoplays.

## Lighting cues

The five theatre looks (`src/data/lightingCues.ts`) are original
demonstration looks for the interactive rig. They are not reproductions of
any production's design.

## Code dependencies (bundled)

| Package | Licence |
| --- | --- |
| react, react-dom | MIT |
| three | MIT |
| @react-three/fiber, @react-three/drei | MIT |

Dev-only: vite, typescript, vitest, @playwright/test, jsdom (MIT / Apache-2.0).
