import { useEffect, useMemo } from "react";
import { DoubleSide } from "three";
import type { ThreeElements } from "@react-three/fiber";
import { makeLabel, type LabelOptions } from "./labelTexture";

/** A flat text label in the scene (canvas texture on a plane). */
export function Label({
  text,
  height = 0.3,
  color = "#ede8dd",
  opacity = 1,
  options,
  anchorX = "center",
  ref,
  raycast,
  renderOrder,
  ...props
}: { text: string; height?: number; color?: string; opacity?: number; options?: LabelOptions; anchorX?: "center" | "left" } & ThreeElements["mesh"]) {
  const { texture, aspect } = useMemo(() => makeLabel(text, { color, ...options }), [text, color, options]);
  useEffect(() => () => texture.dispose(), [texture]);
  // The left anchor is a mesh offset, not a geometry mutation: translating
  // the geometry in onUpdate ran again on every re-render and drifted
  // longer labels out of their boards.
  return (
    <group {...(props as ThreeElements["group"])}>
      <mesh ref={ref} position-x={anchorX === "left" ? (height * aspect) / 2 : 0} raycast={raycast} renderOrder={renderOrder}>
        <planeGeometry args={[height * aspect, height]} />
        <meshBasicMaterial map={texture} transparent opacity={opacity} side={DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
