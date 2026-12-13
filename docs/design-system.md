# Design system: "The Digital Stage"

Version 3 keeps the identity of v2: warm charcoal and paper, a green terminal
accent, editorial serif type and theatre cue numbers. It adds depth. The page is
the script, the 3D layer is the stage, and each section is a scene with a cue
number.

## Themes

| Token | Stage (dark) | Score (light) | Use |
| --- | --- | --- | --- |
| `--bg` | `#12110f` | `#f3efe6` | Page and 3D background, fog |
| `--text` | `#ede8dd` | `#1c1a16` | Body text, 3D labels |
| `--accent` | `#74d9a1` | `#15704a` | Links, focus, live status, terminal, the `~/kenta` mark |
| `--amber` | `#f2ad52` | (darker amber) | Theatre: cue labels, console, arch trim |
| `--rose` | `#ec9fbd` | (darker rose) | Music: studio highlight, music mood |

Both themes change the 3D scene as well as the HTML. `src/three/palette.ts`
holds a matching palette for each theme (background, fog, floor, grid, frame,
clay, key and fill light, bloom, exposure), and the live palette eases between
them. In the light theme the stage becomes a daylit gallery of paper-toned clay
objects. In the dark theme it is a lit set in a dark house. There is no
blue-purple neon: blue appears only inside the theatre's "cool wash" cue,
where it is a lighting colour.

## Type

System fonts, no downloads:

- **Display:** Iowan Old Style → Palatino → Georgia. Used for headings and
  the hero name.
- **Body:** the platform UI sans-serif.
- **Mono:** `ui-monospace` / SF Mono. Used for cue numbers, the terminal,
  status labels and the console.

Sizes follow a fluid scale (`--step--1` … `--step-4`, `clamp()`), and spacing
uses `--space-1` … `--space-8`.

## Signature elements

- **Cue labels:** `CUE 05 · THEATRE`. Every section opens with one. The nav
  shows the same numbers (`05 Theatre`).
- **Stage windows:** each section has a transparent window where its scene is
  framed. Corner crop marks show the frame without boxing it in.
- **Scene index:** a vertical tick rail on the right edge, a spatial progress
  indicator naming the current scene.
- **The terminal:** a working shell in the hero, with commands like `help`,
  `ls`, `cd`, `open` and `cat now.txt`.
- **Studio clay:** every 3D object shares one matte material family (`clay`,
  `frame`). Accent colour appears only on small lit details: LEDs, lenses, rims
  and beams. This keeps the scenes consistent and calm.

## Motion

- Durations are `--dur-1` 160 ms, `--dur-2` 320 ms and `--dur-3` 700 ms, with
  the `--ease-out` curve.
- The camera holds on each scene, then moves like a crane, rising slightly
  between marks.
- Nothing moves fast or flashes. Idle motion is slow: drift, bob and a turning
  turntable.
- `prefers-reduced-motion`:
  - No intro animation and no idle motion.
  - The canvas renders on demand, and camera moves snap.
  - Theatre fades are capped at 0.3 s.

## Modes and settings

| Control | Options |
| --- | --- |
| Mode | **Immersive** (3D stage) or **Brief** (recruiter-friendly: no canvas, no intro, dense layout). `?mode=brief` deep-links it. |
| Quality | Auto (default), Ultra, High, Balanced, Low or Static. `?quality=static` gives the 2D fallbacks. |
| Theme | Stage (dark) or Score (light). Defaults to the system preference and is remembered. |

## Components

These are kept from v2 (`legacy.css`): buttons, chips, status badges, cards,
stories (expandable "why"), the cue-sheet timeline, the terminal and Snake.

New in v3 (`stage.css`):

- scene bands and stage windows
- the settings menu
- the scene index
- the project dialog
- the exhibition chips
- the lighting console
- the studio chips
- the skill evidence panel
- the Now / Next boards
