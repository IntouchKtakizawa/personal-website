import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { Box3, Vector3 } from "three";
import { live, store } from "../../state/store";
import { STATION_SPACING } from "../cameras/stations";

declare global {
  interface Window {
    __stage?: { loseContext: () => void; restoreContext: () => void; info: () => unknown; stats: () => unknown; bounds: (index: number) => unknown };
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
  const scene = useThree((s) => s.scene);
  const size = useThree((s) => s.size);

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
      // Screen-space bounding box (CSS px) of one station's scene, for the
      // framing check in tests: does the subject stay inside its window?
      bounds: (index: number) => {
        const slot = scene.children.find((c) => Math.abs(c.position.z + index * STATION_SPACING) < 0.01 && c.type === "Group");
        if (!slot) return null;
        const box = new Box3();
        slot.traverseVisible((o) => {
          const m = o as { isMesh?: boolean; isInstancedMesh?: boolean; geometry?: unknown };
          if (m.isMesh && !m.isInstancedMesh) box.expandByObject(o, true);
        });
        if (box.isEmpty()) return null;
        const v = new Vector3();
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (let i = 0; i < 8; i++) {
          v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera);
          const sx = ((v.x + 1) / 2) * size.width, sy = ((1 - v.y) / 2) * size.height;
          x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
        }
        return { x0: Math.round(x0), x1: Math.round(x1), y0: Math.round(y0), y1: Math.round(y1) };
      },
      // Visible-scene census for profiling: what the renderer is really asked
      // to draw (gl.info resets between post-processing passes).
      stats: () => {
        let meshes = 0, instanced = 0, tris = 0, transparent = 0, lights = 0, shadowCasters = 0;
        const geos = new Set<unknown>(), mats = new Set<unknown>();
        scene.traverseVisible((o) => {
          const m = o as unknown as { isMesh?: boolean; isLight?: boolean; isInstancedMesh?: boolean; count?: number; castShadow?: boolean; geometry?: { index?: { count: number }; attributes: { position: { count: number } } }; material?: { transparent?: boolean } };
          if (m.isLight) lights++;
          if (!m.isMesh || !m.geometry) return;
          meshes++;
          if (m.castShadow) shadowCasters++;
          geos.add(m.geometry);
          mats.add(m.material);
          if (m.material?.transparent) transparent++;
          const verts = m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count;
          const n = m.isInstancedMesh ? m.count ?? 1 : 1;
          if (m.isInstancedMesh) instanced++;
          tris += (verts / 3) * n;
        });
        return { meshes, instanced, tris: Math.round(tris), transparent, lights, shadowCasters, geometries: geos.size, materials: mats.size };
      },
      info: () => ({ scroll: live.scroll, ...gl.info.render, memory: { ...gl.info.memory }, programs: gl.info.programs?.length, camera: camera.position.toArray().map((v) => Math.round(v * 100) / 100) }),
    };
    return () => {
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
    };
  }, [gl, camera, scene, size, onRestart]);

  return null;
}
