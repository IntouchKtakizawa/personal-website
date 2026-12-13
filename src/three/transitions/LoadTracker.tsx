import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { DefaultLoadingManager } from "three";
import { live, store } from "../../state/store";
import { pendingTextures } from "../objects/textures";

/**
 * Reports real loading progress to the intro: texture requests go through
 * three's DefaultLoadingManager; once they've settled we compile shaders,
 * render one frame, and only then call the stage ready.
 */
export function LoadTracker() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const phase = useRef<"assets" | "compile" | "first" | "done">("assets");
  const started = useRef(performance.now());

  useEffect(() => {
    store.set({ loadPhase: "assets" });
    DefaultLoadingManager.onProgress = (_url, loaded, total) => {
      store.set({ loadProgress: total ? loaded / total : 1 });
    };
    DefaultLoadingManager.onError = () => {
      // A missing screenshot shouldn't block the stage: screens show a blank
      // panel instead, and the loader carries on.
    };
    return () => {
      DefaultLoadingManager.onProgress = () => {};
    };
  }, []);

  useFrame(() => {
    if (phase.current === "assets") {
      // Wait for the hero screenshots (or give up waiting after 4 s: screens
      // that are still loading fade in when they arrive).
      if (pendingTextures() > 0 && performance.now() - started.current < 4000) return;
      store.set({ loadProgress: 1, loadPhase: "stage" });
      phase.current = "compile";
      return;
    }
    if (phase.current === "compile") {
      try {
        gl.compile(scene, camera);
      } catch {
        /* compile errors surface on render; the ErrorBoundary handles them */
      }
      phase.current = "first";
      return;
    }
    if (phase.current === "first") {
      phase.current = "done";
      store.set({ loadPhase: "ready", stage: "ready" });
      if (!store.get().introDone && !store.get().reducedMotion) live.introAt = performance.now();
    }
  });

  return null;
}
