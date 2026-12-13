import { CanvasTexture, LinearFilter, SRGBColorSpace } from "three";

export interface LabelOptions {
  font?: string; // CSS font shorthand without size, e.g. '600 {size}px ui-monospace'
  size?: number;
  color?: string;
  background?: string | null;
  padding?: number;
  maxWidth?: number;
  lines?: string[];
}

/**
 * Text for the 3D scene, drawn with the page's own system fonts into a
 * canvas texture. No font files and no third-party requests. Returns the
 * texture and its aspect ratio so a plane can be sized to match.
 */
export function makeLabel(text: string, opts: LabelOptions = {}) {
  const size = opts.size ?? 64;
  const pad = opts.padding ?? size * 0.4;
  const font = (opts.font ?? '600 {size}px ui-monospace, "SF Mono", Menlo, monospace').replace("{size}", String(size));
  const lines = opts.lines ?? [text];
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  ctx.font = font;
  const width = Math.min(opts.maxWidth ?? 4096, Math.ceil(Math.max(...lines.map((l) => ctx.measureText(l).width)) + pad * 2));
  const lineH = size * 1.25;
  const height = Math.ceil(lines.length * lineH + pad * 2 - (lineH - size));
  canvas.width = width;
  canvas.height = height;
  if (opts.background) {
    ctx.fillStyle = opts.background;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.font = font;
  ctx.fillStyle = opts.color ?? "#ffffff";
  ctx.textBaseline = "top";
  lines.forEach((l, i) => ctx.fillText(l, pad, pad + i * lineH));
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  texture.anisotropy = 4;
  return { texture, aspect: width / height };
}
