import { useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { live } from "../state/store";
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

  useFrame(() => {
    const d = Math.abs(live.scroll - index);
    const s = state.current;
    s.weight = Math.max(0, 1 - d);
    s.visible = d < 1.15;
    if (group.current) group.current.visible = s.visible;
  }, -2);

  return (
    <group ref={group} position={stations[index].origin} visible={index === 0}>
      <SlotContext.Provider value={value}>{children}</SlotContext.Provider>
    </group>
  );
}
