import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from "react";
import { useUi } from "../hooks/useStore";
import { store } from "../state/store";

// The whole 3D layer (three.js, R3F, scenes) is lazily loaded. It is never
// rendered on the server and never loaded in Brief mode, the Static tier,
// or browsers without WebGL 2.
const Stage = lazy(() => import("../three/Stage"));

/** If anything in the 3D layer throws, fall back to the HTML stage windows. */
class StageBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn("[stage] 3D layer failed, showing HTML fallbacks instead.", error);
    store.set({ stage: "failed" });
    document.documentElement.dataset.stage = "off";
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function StageHost() {
  const mode = useUi((s) => s.mode);
  const tier = useUi((s) => s.tier);
  const webgl = useUi((s) => s.webgl);
  const shadows = useUi((s) => s.tier === "ultra" || s.tier === "high" || s.tier === "balanced");
  const [mounted, setMounted] = useState(false);
  const [generation, setGeneration] = useState(0);
  const restart = useCallback(() => setGeneration((g) => g + 1), []);

  useEffect(() => setMounted(true), []);

  const enabled = mounted && mode === "immersive" && tier !== "static" && webgl;

  useEffect(() => {
    document.documentElement.dataset.stage = enabled ? "on" : "off";
    if (!enabled) store.set({ stage: "off" });
    else if (store.get().stage === "off" || store.get().stage === "failed") store.set({ stage: "loading", loadPhase: "env" });
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div className="stage-canvas" aria-hidden="true">
      <StageBoundary key={generation}>
        <Suspense fallback={null}>
          {/* Remount when shadows switch on/off: materials must recompile. */}
          <Stage key={`${generation}-${shadows}`} onRestart={restart} />
        </Suspense>
      </StageBoundary>
    </div>
  );
}
