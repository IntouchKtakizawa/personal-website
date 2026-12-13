import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { Group } from "three";
import { live, store } from "../state/store";
import { SlotContext, type SlotState } from "./context";
import { stations } from "./cameras/stations";

/**
 * Places one section's scene at its station and switches it off when the
 * camera is far away: hidden groups are skipped by the renderer, and scenes
 * check `slot.visible` to skip their per-frame work.
 */
export function SceneSlot({ index, children }: { index: number; children: ReactNode }) {
  const group = useRef<Group>(null);
  const state = useRef<SlotState>({ visible: index === 0, weight: index === 0 ? 1 : 0, index });
  const value = useMemo(() => state, []);

  // Slots other than the first start hidden: prune them from matrix updates
  // from the first frame, not only after their first visible → hidden change.
  useLayoutEffect(() => {
    if (group.current && index !== 0) group.current.matrixWorldAutoUpdate = false;
  }, [index]);

  useFrame(() => {
    const d = Math.abs(live.scroll - index);
    const s = state.current;
    s.weight = Math.max(0, 1 - d);
    // A slot is live only while the camera is travelling to or from it. Parked
    // on a station, the neighbours (exactly 1.0 away) are off: their draw
    // calls and shadow casters were pure cost, hidden by fog.
    const visible = d < 0.999;
    const g = group.current;
    if (g) {
      if (visible !== s.visible) {
        g.visible = visible;
        // Hidden subtrees skip updateMatrixWorld entirely (three prunes at a
        // child whose matrixWorldAutoUpdate is false). Refresh once on return.
        g.matrixWorldAutoUpdate = visible;
        if (visible) g.updateMatrixWorld(true);
      }
    }
    s.visible = visible;
  }, -2);

  // Prewarm: three only compiles shaders for visible objects, so a hidden
  // scene would stall the first frame it appears. Once the stage is ready,
  // compile each slot in turn during idle time (staggered by index).
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    if (index === 0) return;
    let timer = 0;
    let done = false;
    const warm = () => {
      const g = group.current;
      if (done || !g) return;
      done = true;
      const was = g.visible;
      g.visible = true;
      // compileAsync collects materials synchronously, so restore at once.
      gl.compileAsync(g, camera, scene).catch(() => {});
      g.visible = was;
    };
    const schedule = () => {
      timer = window.setTimeout(() => {
        const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
        if (ric) ric(warm, { timeout: 2000 });
        else warm();
      }, 400 + index * 350);
    };
    if (store.get().stage === "ready") schedule();
    const unsub = store.subscribe(() => {
      if (!timer && store.get().stage === "ready") schedule();
    });
    return () => {
      unsub();
      window.clearTimeout(timer);
    };
  }, [gl, camera, scene, index]);

  return (
    <group ref={group} position={stations[index].origin} visible={index === 0}>
      <SlotContext.Provider value={value}>{children}</SlotContext.Provider>
    </group>
  );
}
