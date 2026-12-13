# Redesign summary: Portfolio 3.0, "The Digital Stage"

## In one paragraph

Version 3 turns the portfolio into a stage. Each section is a scene on one
long set, and the camera moves between scenes as you scroll. It keeps the
native scroll bar, every word of v2, and the v2 look: warm charcoal and paper,
a green terminal accent and theatre cue numbers. Underneath, it is a
prerendered React site, so the content is plain HTML before any 3D code loads.
There are two easy ways out: **Brief** mode for a fast recruiter read, and
**Static** quality for no 3D at all.

## What a visitor gets

- **Loader:** shows real load phases (initializing the environment, loading project
  assets, preparing the stage, ready). Skip appears after 0.6 s; returning
  visitors get a shorter version; it never runs under reduced motion, in Brief
  mode or without WebGL; and it always ends.
- **Hero:** Kenta's real project screenshots float as an exhibition behind the
  introduction, next to the working terminal from v2.
- **Projects:** a 3D carousel with the same filters, cards and quick list as
  v2. "Inspect" opens a dialog with the full project and previous/next.
- **Section scenes:**
  - About: a still life (laptop, guitar, theatre fixture, chess knight, books)
  - DevFoundy: an ecosystem of the hub and its products, with animated flows
  - Beyond the code: a chessboard you can turn
  - Theatre: a miniature stage with a working lighting desk; five cues
    crossfade levels, colours and focus, the way a real console does
  - Music: a rose-lit studio with optional synthesised sounds
  - Education: a spatial timeline
  - Skills: a constellation; pick a skill to see the projects that show it,
    with no percentages
  - Now & next: separate boards for active and planned work
  - Contact: a floating `~/kenta` mark
- **Interface:**
  - nav with cue numbers
  - a scene index rail
  - settings for mode, quality (Auto, Ultra, High, Balanced, Low, Static) and
    theme
  - a build-notes appendix that explains, honestly, how the site was made
    (including the AI assistance)

## Engineering highlights

- **One persistent canvas** behind the HTML, and native scroll: the camera
  reads the scroll position, it never drives it. Each scene is framed inside
  its section's stage window with `setViewOffset`, not hidden behind text.
- **Real load progress, quality tiers and a frame-rate governor**, plus
  handling for context loss, error boundaries and failed images.
- **Original GLSL** for the screens, floor grid, theatre beams and pools,
  cyclorama, flow paths and constellation edges. Every model is procedural:
  no downloaded models, HDRIs or fonts, and no third-party requests (enforced
  by a test).
- **The theatre desk is real logic:** pure TypeScript, unit-tested, shared by
  the 3D rig, the HTML console and the SVG fallback.

## Results

- **Tests:** 36 unit tests and 30 end-to-end tests pass, including content
  parity with v2, no third-party requests, no-WebGL, context loss and axe in
  both themes. Screenshots cover both themes at all six required widths.
- **Performance:**
  - Load: content paints in about 130–170 ms locally. The immersive page is
    767 KB compressed and the static page 426 KB.
  - Frame rate: 60 fps on every tier on an M1 Pro.
  - [performance-report.md](performance-report.md) has the method and its
    limits.

## Honest limits

- No real-phone, Safari/WebKit or screen-reader pass has been recorded yet.
  These are listed in the testing and accessibility reports and should happen
  on the Vercel preview before merging.
- The three.js chunk is large (277 kB gzip). It loads only for the immersive
  stage, after the content.
- The lighting looks are demonstrations, not reproductions of real shows. The
  site says so.

## Docs

[architecture](architecture.md) · [design system](design-system.md) ·
[three.js implementation](threejs-implementation.md) ·
[scene contract](scene-contract.md) ·
[performance](performance-report.md) ·
[accessibility](accessibility-report.md) · [testing](testing-report.md) ·
[asset licences](asset-licenses.md) · [migration notes](migration-notes.md) ·
[deployment](deployment-guide.md)
