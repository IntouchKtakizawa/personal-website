// Minimal inline markup for copy strings: **bold**, *em* and [label](href).
export type RichToken =
  | { t: "text"; v: string }
  | { t: "strong"; v: string }
  | { t: "em"; v: string }
  | { t: "link"; v: string; href: string };

const pattern = /\*\*(.+?)\*\*|\*(.+?)\*|\[(.+?)\]\((.+?)\)/g;

export function parseRich(input: string): RichToken[] {
  const out: RichToken[] = [];
  let last = 0;
  for (const m of input.matchAll(pattern)) {
    if (m.index! > last) out.push({ t: "text", v: input.slice(last, m.index) });
    if (m[1]) out.push({ t: "strong", v: m[1] });
    else if (m[2]) out.push({ t: "em", v: m[2] });
    else out.push({ t: "link", v: m[3], href: m[4] });
    last = m.index! + m[0].length;
  }
  if (last < input.length) out.push({ t: "text", v: input.slice(last) });
  return out;
}

/** The same string with markup removed (for alt text, tests and 3D labels). */
export const plain = (input: string) => parseRich(input).map((t) => t.v).join("");
