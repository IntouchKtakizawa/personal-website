# three.js implementation

A tour of the 3D layer: what renders, why it is built this way, and where to
change it. See [architecture.md](architecture.md) for how it fits into the
page and [scene-contract.md](scene-contract.md) for the rules every scene follows.

## Renderer

| Setting | Value | Why |
| --- | --- | --- |
| Canvas | One, `position: fixed` behind the DOM | One WebGL context for the whole page; no per-section contexts to exhaust |
| Events | `eventSource=#root`, `eventPrefix="client"` | HTML stays fully interactive; `onStage(e)` decides when a pointer counts as a 3D hit |
| DPR | From the tier (`[1, 2]` Ultra … `[0.75, 1]` Low) | Fill rate is the main cost on high-DPI phones |
| Tone mapping | `NeutralToneMapping` | Keeps the palette's hues (ACES shifts warm tones and desaturates the green accent) |
| Shadows | `PCFShadowMap` (`shadows="percentage"`), one key light, map size from the tier | One shadow-casting light, so the cost doesn't grow with scenes |
| Frame loop | `always`; `demand` with reduced motion | On demand, `DemandInvalidator` redraws on scroll, resize and store changes |

## Scenes

Each section is a station on one long stage. Stations are 46 units apart
along -z, and fog hides the neighbours. `SceneSlot` mounts each scene at its
station, toggles its visibility, and gives it a `weight` (0..1) and a `visible`
flag so it can skip per-frame work. After the stage is ready, each hidden slot
is **prewarmed**: it is made visible for one `compileAsync` call, so its
shaders compile during idle time and not on the first frame the visitor
reaches it.

| Station | Scene | Techniques |
| --- | --- | --- |
| Hero (`top`) | Real project screenshots on floating screens, plinths, a slatted backdrop, motes | `ProjectScreen` (RoundedBox bezel, screen shader with cover-fit, dissolve reveal, hover scan line), instanced slats and motes, camera focus on the opened project |
| About | A still life in studio clay: laptop, guitar, theatre fixture, chess knight, books | Lathe and extrude geometry, one material family, hover lift |
| Work | Exhibition carousel: the focused or hovered screen turns to the front | Damped carousel angle and turntable |
| DevFoundy | Hub with five orbiting product screens and flow paths | `TubeGeometry` along Catmull-Rom curves, pulse shader travelling outward, selection from the store `dfProduct` |
| Beyond | Chessboard, middlegame position, drag to turn (±25°) | Instanced squares, lathe pieces, extruded knight head, eased return |
| Theatre | Proscenium, drapes, cyclorama, six-fixture lighting bar, beams in haze, performer | See below |
| Music | Rose-accented studio: guitar, drum kit, MIDI pads, turntable, waveform | Instanced pads and bars, Web Audio synth (opt-in) |
| Education | Spatial timeline on a curved rail | Real entries only, travelling light pulse |
| Skills | Constellation: 7 groups, 44 skills | One `instancedMesh` for every node, one `LineSegments` for every edge, edge shader that brightens the selected group |
| Now | Two boards, ACTIVE and PLANNED, clearly separate | Real items only; no fake live indicators |
| Contact | A floating `~/kenta` mark | Canvas label, slow motes |

## The theatre: a working lighting rig

The showpiece. It is driven by the same `LightingDesk` (pure TypeScript,
unit-tested) as the HTML cue console and the SVG fallback:

- A **cue** is a complete look: the wash, the cyclorama, the haze, and every
  fixture's level, colour, focus point and zoom.
- **GO** crossfades from the current look to the next over the fade time. Colours
  blend in **linear light**, so a fade between two saturated colours doesn't
  dip muddy in the middle. A fixture fading up from zero takes its new colour
  and focus at once (**"move in black"**), the way a real desk does, so you
  never see a beam swing across the stage. Firing mid-fade continues from what
  is on stage at that moment.
- Each frame the scene samples `desk.sample(now)` and pushes the result into
  three shaders:
  - **Deck:** the floor's pools of light are computed analytically, one
    soft-edged disc per fixture at its focus point, with the radius taken from
    its zoom, plus the wash. Six real `SpotLight`s would recompile every
    material in the shared scene and cost six shadow maps. The analytic pools
    are one shader.
  - **Beams:** an open cone per fixture from the lens to the focus point, drawn
    additively. They are brightest near the lens, soft at the silhouette (a
    view-angle falloff) and textured with drifting value noise, and scaled by
    the cue's haze.
  - **Cyclorama:** lit from a groundrow, so it glows most low down.
- Fixture heads are aimed with a quaternion from straight down to the focus
  direction. Lens colours are pushed above 1.0, so on Ultra and High they bloom.
- The performer's emissive colour approximates the light reaching centre
  stage, so the spotlight cue really does pick them out.
- Under reduced motion the canvas renders on demand. The scene keeps
  requesting frames while a fade is in progress, and fades are capped at 0.3 s.

## Shaders

| File | Purpose |
| --- | --- |
| `shaders/floor.ts` | Anti-aliased grid (`fwidth`), tape-mark crosses, a light pool under the subject, a slow scan line, fog |
| `shaders/screen.ts` | Cover-fit of any screenshot aspect (`uCover`), dissolve reveal on load, hover scan, dim when not focused |
| `shaders/grade.ts` | Final grade: vignette, light film grain and a warm lift in the shadows (Ultra and High only) |
| `scenes/theatre/theatreShaders.ts` | Deck pools, beams, cyclorama |
| `scenes/devfoundy/flowShader.ts` | Pulses along the flow tubes |
| `scenes/skills/edgeShader.ts` | Per-group edge emphasis |

Custom materials include `<tonemapping_fragment>` and `<colorspace_fragment>`,
so they match the standard materials, and include the fog chunks wherever they
are large enough to need fog.

## Palette and themes

`palette.ts` defines a full palette for each theme. A `LivePalette` of
`THREE.Color`s eases towards the current theme every frame. JSX materials use
`useThemeSpec()` hex values and re-render on theme change; per-frame code
reads `usePalette()`. Section moods are blended by scroll position in
`StageLighting`: the theatre darkens the house (85% in dark, 35% in light) and
the music section adds rose.

## Performance

- **Tiers:** budgets in `performance/tiers.ts` cover DPR, shadows, shadow map
  size, reflections, post-FX, bloom, detail (instance counts) and curve
  segments. `initialTier(probeDevice())` picks the start tier, and the
  `Governor` (drei `PerformanceMonitor`) steps down on sustained low frame
  rates and back up on headroom, never above the visitor's choice and never
  down to Static.
- **No per-frame allocation:** vectors and colours are created once.
- **Instancing:** used for slats, motes, chess squares, MIDI pads, skill nodes
  and waveform bars.
- **Textures:** screenshots are WebP, uploaded once, and cached by URL in
  `objects/textures.ts`, a non-suspending loader. A failed image keeps a blank
  screen; it never throws.
- **Hidden scenes:** a hidden slot is not drawn and skips its `useFrame` work.
- **Post-processing:** three's `EffectComposer` with `RenderPass`, half-res
  `UnrealBloomPass`, a grade `ShaderPass` and `OutputPass`. It runs only on
  Ultra and High.

## Failure handling

| Failure | Handling |
| --- | --- |
| No WebGL2 | The stage never mounts; the HTML stage windows show 2D fallbacks |
| Context lost | `ContextGuard` sets the stage to "lost" and shows the fallbacks; on restore the stage remounts under a new React key |
| Scene throws | An error boundary around the stage falls back to the HTML |
| Image 404 | That screen stays blank; the loader's progress still completes |
| Slow load | The intro's 7 s failsafe and the pre-paint 8 s failsafe always release the page |

`window.__stage` exposes `loseContext`, `restoreContext`, `info()` (draw
calls, triangles, programs, camera position) and `bounds(i)` (station i's
screen-space bounding box, used by `scripts/framing.mjs`) for the Playwright
suite and for debugging.

### Framing on wide screens

Stations were composed at 1440×900. Each stage window's width is capped by
the page wrapper, but the scene scales with the viewport height. Without a
correction, a 1920×1080 screen draws the subject larger than its window.
CameraRig compares the window's width-to-height ratio with the one the
station was composed at (`fit`: 0.62 by default, 0.475 for the hero). It
pulls the camera back by up to 1.6× to keep the subject's proportion.

## Known noise

R3F 9 logs a one-time "THREE.Clock: This module has been deprecated" warning
from its own internals with three r187. It is harmless and outside this code.
