import { useEffect, useRef, useState } from "react";
import { useUi } from "../hooks/useStore";
import { store } from "../state/store";
import { storage } from "../utils/storage";

const phases = [
  { id: "env", text: "Initializing environment..." },
  { id: "assets", text: "Loading project assets..." },
  { id: "stage", text: "Preparing the digital stage..." },
  { id: "ready", text: "Ready." },
] as const;

/**
 * The opening sequence. The prerendered page is already underneath it, so
 * it only stays up while real work happens (fetching the 3D chunk, loading
 * screenshots, compiling shaders), offers Skip after a moment, and gives up
 * on its own after a few seconds. An inline script in <head> decides whether
 * it shows at all (not for Brief mode, Static tier, no WebGL or reduced motion).
 */
export function Intro() {
  const progress = useUi((s) => s.loadProgress);
  const phase = useUi((s) => s.loadPhase);
  const stage = useUi((s) => s.stage);
  const threeOff = useUi((s) => s.mode === "brief" || s.tier === "static" || !s.webgl);
  const [closing, setClosing] = useState(false);
  const [gone, setGone] = useState(false);
  const [canSkip, setCanSkip] = useState(false);
  const skipRef = useRef<HTMLButtonElement>(null);

  const finish = () => {
    if (closing) return;
    setClosing(true);
    storage.set("visited", "1");
    document.documentElement.classList.remove("intro-on");
    store.set({ introDone: true });
    // Hand focus back to the page if the visitor was on the skip button.
    if (document.activeElement === skipRef.current) document.getElementById("main")?.focus({ preventScroll: true });
    window.setTimeout(() => setGone(true), 900);
  };

  useEffect(() => {
    if (!document.documentElement.classList.contains("intro-on")) {
      store.set({ introDone: true });
      setGone(true);
      return;
    }
    const t1 = window.setTimeout(() => setCanSkip(true), 600);
    // Never trap anyone: whatever happens, the page is yours after 7 s.
    const t2 = window.setTimeout(finish, 7000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (stage === "ready") {
      const quick = document.documentElement.classList.contains("returning");
      const t = window.setTimeout(finish, quick ? 120 : 650);
      return () => clearTimeout(t);
    }
    if (stage === "failed" || stage === "lost") {
      const t = window.setTimeout(finish, 200);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  // Switching to Brief or Static during the intro ends it straight away.
  useEffect(() => {
    if (threeOff) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threeOff]);

  if (gone) return null;
  const current = phases.findIndex((p) => p.id === phase);

  return (
    <div className={`intro${closing ? " is-closing" : ""}`} aria-hidden={closing} inert={closing}>
      <div className="intro-inner">
        <p className="intro-mark">
          <span className="logo-prompt">~/</span>kenta<span className="intro-caret" />
        </p>
        <div className="intro-line" aria-hidden="true">
          <span style={{ transform: `scaleX(${Math.max(0.04, progress)})` }} />
        </div>
        <ol className="intro-log" aria-live="polite">
          {phases.slice(0, Math.max(1, current + 1)).map((p, i) => (
            <li key={p.id} className={i === current ? "is-current" : undefined}>
              <span aria-hidden="true">{i < current || p.id === "ready" ? "✓" : "›"}</span> {p.text}
              {p.id === "assets" && i === current && <span className="intro-pct"> {Math.round(progress * 100)}%</span>}
            </li>
          ))}
        </ol>
        <button ref={skipRef} type="button" className="intro-skip" onClick={finish} hidden={!canSkip}>
          Skip intro
        </button>
      </div>
    </div>
  );
}
