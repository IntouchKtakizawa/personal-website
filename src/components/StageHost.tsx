import { lazy, Suspense, useEffect, useState } from "react";
import { useUi } from "../hooks/useStore";
import { store } from "../state/store";

// The whole 3D layer (three.js, R3F, scenes) is one lazily loaded chunk.
// It is never rendered on the server and never loaded in Brief mode, the
// Static tier, or browsers without WebGL 2.
const Stage = lazy(() => import("../three/Stage"));

export function StageHost() {
  const mode = useUi((s) => s.mode);
  const tier = useUi((s) => s.tier);
  const webgl = useUi((s) => s.webgl);
  const [mounted, setMounted] = useState(false);
  const [generation, setGeneration] = useState(0);

  useEffect(() => setMounted(true), []);

  const enabled = mounted && mode === "immersive" && tier !== "static" && webgl;

  useEffect(() => {
    document.documentElement.dataset.stage = enabled ? "on" : "off";
    if (!enabled) store.set({ stage: "off" });
    else if (store.get().stage === "off") store.set({ stage: "loading", loadPhase: "env" });
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div className="stage-canvas" aria-hidden="true">
      <Suspense fallback={null}>
        <Stage key={generation} onRestart={() => setGeneration((g) => g + 1)} />
      </Suspense>
    </div>
  );
}
