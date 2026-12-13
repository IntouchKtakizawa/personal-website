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
  ...props
}: { text: string; height?: number; color?: string; opacity?: number; options?: LabelOptions; anchorX?: "center" | "left" } & ThreeElements["mesh"]) {
  const { texture, aspect } = useMemo(() => makeLabel(text, { color, ...options }), [text, color, options]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh {...props}>
      <planeGeometry args={[height * aspect, height]} onUpdate={(g) => anchorX === "left" && g.translate((height * aspect) / 2, 0, 0)} />
      <meshBasicMaterial map={texture} transparent opacity={opacity} side={DoubleSide} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
