import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { store } from "../../state/store";

declare global {
  interface Window {
    __stage?: { loseContext: () => void; restoreContext: () => void; info: () => unknown };
  }
}

/**
 * WebGL context loss (GPU reset, too many tabs, driver update). We stop,
 * show the HTML fallbacks, and when the browser restores the context we
 * remount the whole stage cleanly rather than patching resources.
 */
export function ContextGuard({ onRestart }: { onRestart: () => void }) {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);

  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (e: Event) => {
      e.preventDefault();
      store.set({ stage: "lost" });
      document.documentElement.dataset.stage = "off";
    };
    const restored = () => {
      document.documentElement.dataset.stage = "on";
      store.set({ stage: "loading" });
      onRestart();
    };
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);

    // Test hooks (used by the Playwright suite to simulate a GPU reset).
    const ext = gl.getContext().getExtension("WEBGL_lose_context");
    window.__stage = {
      loseContext: () => ext?.loseContext(),
      restoreContext: () => ext?.restoreContext(),
      info: () => ({ ...gl.info.render, memory: { ...gl.info.memory }, programs: gl.info.programs?.length, camera: camera.position.toArray().map((v) => Math.round(v * 100) / 100) }),
    };
    return () => {
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
    };
  }, [gl, camera, onRestart]);

  return null;
}
