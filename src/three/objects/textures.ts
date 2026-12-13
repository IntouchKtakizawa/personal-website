import { LinearMipmapLinearFilter, SRGBColorSpace, Texture, TextureLoader } from "three";
import { asset } from "../../utils/asset";

// One shared cache for project screenshots. Screens render immediately with
// a blank panel and switch to the image when it arrives; a failed image just
// stays blank, it never breaks the scene.

interface Entry {
  texture: Texture;
  status: "loading" | "ready" | "error";
  listeners: Set<() => void>;
}

const cache = new Map<string, Entry>();
const loader = new TextureLoader();
let pending = 0;

export function getTexture(src: string, maxAnisotropy = 4): Entry {
  let e = cache.get(src);
  if (e) return e;
  const texture = new Texture();
  e = { texture, status: "loading", listeners: new Set() };
  cache.set(src, e);
  pending++;
  const entry = e;
  loader.load(
    asset(src),
    (t) => {
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = maxAnisotropy;
      t.minFilter = LinearMipmapLinearFilter;
      entry.texture = t;
      entry.status = "ready";
      pending--;
      entry.listeners.forEach((l) => l());
    },
    undefined,
    () => {
      entry.status = "error";
      pending--;
      entry.listeners.forEach((l) => l());
    },
  );
  return e;
}

export const pendingTextures = () => pending;

export function disposeTextures() {
  cache.forEach((e) => e.texture.dispose());
  cache.clear();
  pending = 0;
}
