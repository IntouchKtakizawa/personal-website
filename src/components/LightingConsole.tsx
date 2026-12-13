import { useEffect, useId, useRef, useState } from "react";
import { lightingCues } from "../data/lightingCues";
import { desk, rgbToHex } from "../animations/lightingDesk";
import { store } from "../state/store";
import { useUi } from "../hooks/useStore";

/**
 * The HTML lighting console: the accessible way to run the stage rig.
 * Cue buttons fire a look; GO steps to the next cue. Both crossfade over
 * the fade time through the shared LightingDesk.
 */
export function LightingConsole() {
  const cue = useUi((s) => s.theatreCue);
  const fade = useUi((s) => s.theatreFade);
  const barRef = useRef<HTMLSpanElement>(null);
  const [fading, setFading] = useState(false);
  const fadeId = useId();

  const fire = (i: number) => {
    const now = performance.now();
    const reduce = store.get().reducedMotion;
    desk.go(i, reduce ? Math.min(fade, 0.3) : fade, now);
    store.set({ theatreCue: i });
    setFading(true);
  };

  // Drive the fade progress bar without re-rendering every frame.
  useEffect(() => {
    if (!fading) return;
    let raf = 0;
    const loop = () => {
      const p = desk.progress(performance.now());
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
      if (p < 1) raf = requestAnimationFrame(loop);
      else setFading(false);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [fading]);

  const current = lightingCues[cue];
  const nextIndex = (cue + 1) % lightingCues.length;

  return (
    <div className="console js-only">
      <div className="console-head">
        <span className="console-title">Cue stack</span>
        <span className="console-status" aria-live="polite">
          {fading ? `Fading to ${current.number}…` : `${current.number} live · ${current.name}`}
        </span>
      </div>
      <ol className="cue-stack">
        {lightingCues.map((c, i) => (
          <li key={c.id}>
            <button type="button" className="cue-btn" aria-pressed={cue === i} onClick={() => fire(i)}>
              <span className="cue-btn-num">{c.number}</span>
              <span className="cue-btn-name">{c.name}</span>
              <span className="cue-swatch" aria-hidden="true" style={{ background: c.cyc.color === "#000000" ? "transparent" : c.cyc.color }} />
            </button>
          </li>
        ))}
      </ol>
      <div className="console-row">
        <div className="fade-control">
          <div className="fade-label">
            <label htmlFor={fadeId}>Crossfade time</label>
            <output htmlFor={fadeId}>{fade.toFixed(1)}s</output>
          </div>
          <input
            id={fadeId}
            type="range"
            min={0}
            max={6}
            step={0.5}
            value={fade}
            onChange={(e) => store.set({ theatreFade: Number(e.target.value) })}
            aria-valuetext={`${fade} seconds`}
          />
        </div>
        <button type="button" className="go-btn" onClick={() => fire(nextIndex)}>
          GO<span className="sr-only">: fire {lightingCues[nextIndex].number}, {lightingCues[nextIndex].name}</span>
          <span className="go-next" aria-hidden="true">
            next {lightingCues[nextIndex].number}
          </span>
        </button>
      </div>
      <div className="fade-bar" aria-hidden="true" title="Crossfade progress">
        <span ref={barRef} />
      </div>
      <p className="console-desc">{current.description}</p>
    </div>
  );
}

/** The no-WebGL stage: same desk, drawn as SVG and updated during fades. */
export function TheatreFallback() {
  const cue = useUi((s) => s.theatreCue);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    let raf = 0;
    const paint = () => {
      const svg = svgRef.current;
      if (!svg) return;
      const look = desk.sample(performance.now());
      const cyc = svg.querySelector<SVGRectElement>(".svg-cyc");
      cyc?.setAttribute("fill", rgbToHex(look.cyc.color));
      cyc?.setAttribute("opacity", String(look.cyc.level));
      const wash = svg.querySelector<SVGRectElement>(".svg-wash");
      wash?.setAttribute("fill", rgbToHex(look.wash.color));
      wash?.setAttribute("opacity", String(look.wash.level * 0.55));
      svg.querySelectorAll<SVGPolygonElement>(".svg-beam").forEach((beam, i) => {
        const f = look.fixtures[i];
        const x = 200 + f.focus[0] * 52;
        const w = 14 + f.zoom * 70;
        const top = 30 + i * 68;
        beam.setAttribute("points", `${top - 4},18 ${top + 4},18 ${x + w},236 ${x - w},236`);
        beam.setAttribute("fill", rgbToHex(f.color));
        beam.setAttribute("opacity", String(f.level * (0.25 + look.haze * 0.35)));
      });
      if (desk.progress(performance.now()) < 1) raf = requestAnimationFrame(paint);
    };
    paint();
    return () => cancelAnimationFrame(raf);
  }, [cue]);

  return (
    <svg ref={svgRef} className="theatre-svg" viewBox="0 0 400 260" aria-hidden="true">
      <rect width="400" height="260" fill="#0b0a09" />
      <rect className="svg-cyc" x="40" y="40" width="320" height="170" />
      <rect className="svg-wash" x="0" y="150" width="400" height="110" />
      {Array.from({ length: 6 }, (_, i) => (
        <polygon key={i} className="svg-beam" style={{ mixBlendMode: "screen" }} />
      ))}
      <rect x="0" y="0" width="400" height="18" fill="#1c1a17" />
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x={24 + i * 68} y="8" width="12" height="12" rx="2" fill="#2d2b27" />
      ))}
      <path d="M0 0h40v236H0zM360 0h40v236h-40z" fill="#3a1516" />
      <rect x="0" y="236" width="400" height="24" fill="#1a1714" />
    </svg>
  );
}
