# Architecture

Portfolio 3 is a single page built with React, TypeScript and Vite. It is
**prerendered to static HTML** at build time, then hydrated in the browser.
After hydration a persistent React Three Fiber canvas loads behind the HTML.

The HTML page comes first. Every word, link and control exists in the
prerendered HTML, so search engines, screen readers and visitors without
JavaScript or WebGL get the whole site. The 3D stage is a progressive layer
on top: if it is missing, slow or fails, nothing is lost.

## Request to pixels

```
index.html (Vite shell)
  ├─ inline pre-paint script: theme, mode, intro flags (no flash, no trap)
  ├─ <!--app-->     ← prerendered React markup (scripts/prerender.mjs)
  └─ <!--jsonld-->  ← schema.org Person + WebSite + projects
main.tsx
  ├─ hydrateRoot(App)               (createRoot in dev, where there is no prerender)
  ├─ initPreferences()              theme / mode / tier from URL, storage, device
  └─ startScrollTracking()          native scroll → live.scroll, live.frame
App
  ├─ Header (nav with cue numbers, settings, theme), SceneIndex (spatial progress)
  ├─ Intro (real load phases, Skip, failsafes)
  ├─ sections/*  (11 sections, all content from src/data)
  ├─ ProjectDialog, SnakeGame
  └─ StageHost → lazy(Stage)  only when mode = immersive, tier ≠ static, WebGL2
```

## Build

`npm run build` runs these steps in order:

1. `tsc --noEmit` checks the types.
2. `vite build` builds the client bundle. three.js and the scenes are split into lazy chunks.
3. `vite build --ssr src/entry-server.tsx` builds a Node render of the same React tree.
4. `scripts/prerender.mjs` calls `renderToString`, injects the HTML and JSON-LD into
   `dist/index.html`, fails the build if "DevFoundry" appears, then deletes the SSR bundle.

## State

There are two kinds of state, kept apart on purpose:

| Store | What | Read by |
| --- | --- | --- |
| `store` (`src/state/store.ts`) | UI state that changes rarely: theme, mode, tier, active section, focused project, lighting cue, selected skill / product / piece, sound on, intro phase | React via `useUi(selector)` (`useSyncExternalStore`); 3D via `store.get()` |
| `live` (same file) | Values that change every frame: scroll index, frame point, pointer, intro start time, fps | `useFrame` only; never triggers a React render |

This is why scrolling never re-renders React: the scroll tracker writes numbers
into `live`, and the camera rig reads them inside the render loop.

## The stage

- **One canvas for the whole page.** It is fixed behind the HTML and uses R3F
  `eventSource=#root`, so pointer events still reach the HTML. `onStage(e)`
  only lets 3D hits through when the pointer is over a `.stage-window` and not
  over a control.
- **Stations.** Each section is a station 46 units apart along -z
  (`cameras/stations.ts`). Each section's HTML has a transparent
  `.stage-window` that anchors the station on screen.
- **Scroll.** The scroll tracker turns window positions into a continuous index.
  The camera holds on a scene for the first 45% of the gap to the next window,
  then travels in a crane-like arc. `CameraRig` shifts the projection centre
  with `setViewOffset`, so each scene is framed inside its window, not behind
  the text. Scrolling is always native; nothing hijacks it.
- **Slots.** `SceneSlot` mounts a scene lazily and hides it when the camera is
  more than about one station away. Scenes read `useSlot()` to skip their
  per-frame work.
- **Shared lighting.** `StageLighting` provides a Lightformer environment (no
  HDRI download), fog, a hemisphere light and one shadow-casting key light that
  follows the current station. Section moods (the theatre's dark house, the
  music section's rose tint) blend in with scroll.
- **Quality.** `performance/tiers.ts` sets the budgets. `Governor` uses drei's
  `PerformanceMonitor` to step down (never to Static) or back up, within the
  ceiling the visitor chose. Post-processing (bloom and grade) runs only on
  Ultra and High.
- **Resilience.**
  - `LoadTracker` reports real load progress.
  - `ContextGuard` handles WebGL context loss and restore, remounting the
    stage under a new key.
  - An error boundary falls back to the HTML windows.
  - Textures load without suspending, so one failed image leaves one blank
    screen.

## Directory map

```
src/
  data/         content.ts (typed content), copy.ts (prose), sections.ts, lightingCues.ts, types.ts
  state/        store.ts (ui + live), preferences.ts
  animations/   scrollTracker.ts, lightingDesk.ts (pure, unit-tested)
  components/   layout/, navigation/, projects/, ui/, Terminal, LightingConsole, SnakeGame, Intro, StageHost
  sections/     one component per section
  three/        Stage.tsx, context.ts, palette.ts, SceneSlot.tsx, interaction.ts
    cameras/    stations, CameraRig, focus
    lighting/   StageLighting
    objects/    Floor, ProjectScreen, Label (canvas text, no font fetch), textures
    shaders/    floor, screen, grade
    performance/ tiers, Governor, ContextGuard, PostFX
    transitions/ LoadTracker
    scenes/     hero, exhibition, about, devfoundy, beyond, theatre, music, education, skills, now, contact
  styles/       legacy.css (v2 design system, verbatim) + stage.css (v3 layout)
scripts/        prerender.mjs, og-image.mjs
tests/          unit/ (Vitest), e2e/ (Playwright)
```

For how to add a scene, see [scene-contract.md](scene-contract.md). For the
three.js internals, see [threejs-implementation.md](threejs-implementation.md).
