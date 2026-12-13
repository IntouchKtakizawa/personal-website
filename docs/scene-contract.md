# Scene contract

How a section's 3D scene plugs into the persistent stage. Read this before
adding or editing anything in `src/three/scenes/`.

## Where a scene lives

- One folder per section: `src/three/scenes/<section>/`.
- The entry file has a **default export** component (e.g. `TheatreScene.tsx`).
  `src/three/Stage.tsx` lazy-loads it and wraps it in a `<SceneSlot>`.
- Shaders for the scene go in the same folder (e.g. `beamShader.ts`) as
  template-literal GLSL strings. Shared shaders live in `src/three/shaders/`.

## Coordinates and framing

- The scene's local origin is its station on the long stage. The floor is
  `y = 0`. Build the subject within roughly `x ∈ [-3, 3]`, `y ∈ [0, 3.5]`,
  `z ∈ [-3, 2]`.
- The camera mark for each section is in `src/three/cameras/stations.ts`
  (`eye` and `look`, relative to the origin). The camera's projection centre
  is shifted so `look` lands in the middle of the section's HTML stage window
  (right column on desktop, below the heading on mobile). Compose for that
  view; adjust the station's `eye`/`look` only if the brief says so.
- Stations are 46 units apart along -z and fog closes in at ~60 units, so
  neighbours are hidden by distance. Don't build anything taller than ~6 or
  wider than ~±8.

## Hooks (from `src/three/context.ts`)

| Hook | Use |
| --- | --- |
| `useThemeSpec()` | Hex colours for the current theme (`frame`, `clay`, `accent`, `amber`, `rose`, `ink`, …). Use in JSX material props. The component re-renders on theme change. |
| `usePalette()` | Live `THREE.Color`s that ease between themes. Read inside `useFrame` only. |
| `useBudget()` | Quality tier budget: `shadows`, `detail` (0..1 multiplier for instance counts), `segments` (curve detail), `reflections`, `postfx`. |
| `useReducedMotion()` | `true` → no idle animation, no camera-dependent motion; state changes may still animate briefly or snap. |
| `useSlot()` | `slot.current.visible` (skip all per-frame work when false) and `slot.current.weight` (1 at this station, 0 one station away). |

UI state comes from `useUi(selector)` (`src/hooks/useStore.ts`) for React
re-renders, or `store.get()` inside `useFrame` (no re-render). Fields used by
scenes: `theatreCue`, `theatreFade`, `dfProduct`, `skill`, `musicObject`,
`soundOn`, `chessPiece`, `theme`. Scenes may call `store.set({...})` to
select things (e.g. clicking a 3D product sets `dfProduct`).

Continuous values are on `live` (`src/state/store.ts`): `live.pointer` (NDC),
`live.scroll` (continuous section index).

## Interaction

- The canvas sits behind the HTML and listens to the whole page. In every
  pointer handler call `onStage(e)` from `src/three/interaction.ts` first and
  return if it's false; otherwise clicks on text would also hit meshes.
- Use `setCursor(true/false)` on hover.
- **Every 3D interaction must already exist as an HTML control** (the section
  components render buttons that set the same store fields). 3D clicks are an
  extra path, never the only one.
- Non-interactive helper meshes: `raycast={() => null}`.

## Text in 3D

Use `<Label text="…" height={0.2} color={spec.ink} />` from
`src/three/objects/Label.tsx` (canvas texture with system fonts). Do **not**
use drei `<Text>`/`<Text3D>` (they fetch fonts from a CDN).

## Rules

- No network requests: no drei `Environment` presets, no remote models,
  fonts or HDRIs. Geometry is procedural (Lathe, Extrude, Tube, primitives,
  `RoundedBox`), images only from `/images/...` via `useScreenTexture`.
- No allocations inside `useFrame` (create vectors/colours once with
  `useMemo` or at module scope).
- Use `instancedMesh` for repeated things; scale counts by `budget.detail`.
- Custom `ShaderMaterial`s: create in `useMemo`, dispose in a cleanup effect.
  Include `#include <colorspace_fragment>` at the end of fragment shaders (and
  `#include <tonemapping_fragment>` before it if the surface should be
  tone-mapped). Add `fog: true` + `UniformsLib.fog` and the fog chunks if the
  material is large enough to need fog.
- Shadows: `castShadow={budget.shadows}` on a few hero objects only. Extra
  shadow-casting lights only on `budget.shadowMapSize >= 1024`, at most two.
- Materials: matte "studio clay" (`spec.clay`, roughness ~0.7) for sculptural
  objects, `spec.frame` with some metalness for hardware, accent colours only
  for small lit details (LEDs, edges, beams). Stay inside the palette: warm
  charcoal / cream, green accent, amber for theatre, rose for music. No
  blue-purple neon.
- Typecheck with `npx tsc --noEmit` from the repo root.
