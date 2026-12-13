import { useEffect, useState } from "react";
import type { Texture } from "three";
import { getTexture } from "./textures";
import { useThree } from "@react-three/fiber";

/** Non-suspending texture hook: null until loaded (or if it failed). */
export function useScreenTexture(src?: string): Texture | null {
  const gl = useThree((s) => s.gl);
  const [tex, setTex] = useState<Texture | null>(() => {
    if (!src) return null;
    const e = getTexture(src);
    return e.status === "ready" ? e.texture : null;
  });
  useEffect(() => {
    if (!src) return;
    const e = getTexture(src, Math.min(8, gl.capabilities.getMaxAnisotropy()));
    const update = () => setTex(e.status === "ready" ? e.texture : null);
    update();
    e.listeners.add(update);
    return () => {
      e.listeners.delete(update);
    };
  }, [src, gl]);
  return tex;
}
