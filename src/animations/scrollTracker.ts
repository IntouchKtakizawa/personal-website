// Turns native scrolling into two things the stage needs, without ever
// taking over the scroll bar:
//   live.scroll  continuous section index (2.5 = halfway between 2 and 3)
//   live.frame   screen point the camera should frame its subject on
// plus the active section for the nav (React state, changes rarely).
//
// Anchors are the centres of each section's stage window, measured in
// document coordinates and re-measured when layout changes.

import { sections, type SectionId } from "../data/sections";
import { live, store } from "../state/store";

interface Anchor {
  y: number; // document y of the stage window centre
  cx: number; // screen x of the window centre
  h: number; // window height
  w: number; // window width
}

let anchors: Anchor[] = [];

function measure() {
  const sy = window.scrollY;
  anchors = sections.map((s) => {
    const stage = document.querySelector<HTMLElement>(`[data-stage="${s.id}"]`);
    const section = document.getElementById(s.id);
    const r = stage?.getBoundingClientRect();
    if (r && r.width > 0 && r.height > 0) {
      return { y: r.top + sy + r.height / 2, cx: r.left + r.width / 2, h: r.height, w: r.width };
    }
    // No visible stage window (collapsed on narrow screens, or Static): anchor
    // on the section itself. A display:none element reports a zero rect at the
    // document origin, which would tie this station to the current scroll.
    if (!section) return { y: 0, cx: window.innerWidth / 2, h: 0, w: 0 };
    const sr = section.getBoundingClientRect();
    return { y: sr.top + sy + Math.min(sr.height / 2, window.innerHeight * 0.5), cx: window.innerWidth / 2, h: 0, w: 0 };
  });
  // Keep anchors strictly increasing so the index is always defined.
  for (let i = 1; i < anchors.length; i++) anchors[i].y = Math.max(anchors[i].y, anchors[i - 1].y + 1);
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Called every frame by the camera rig (cheap: no layout reads). */
export function updateScroll() {
  if (!anchors.length) measure();
  const vh = window.innerHeight;
  const centre = window.scrollY + vh / 2;
  let i = 0;
  while (i < anchors.length - 1 && centre > anchors[i + 1].y) i++;
  const a = anchors[i];
  const b = anchors[Math.min(i + 1, anchors.length - 1)];
  const span = Math.max(1, b.y - a.y);
  const f = Math.min(1, Math.max(0, (centre - a.y) / span));
  // Hold on each scene for the first half of the gap, then travel.
  const travel = smooth(Math.min(1, Math.max(0, (f - 0.45) / 0.55)));
  live.scroll = i === anchors.length - 1 ? i : i + travel;
  if (centre < anchors[0].y) live.scroll = 0;

  const syA = a.y - window.scrollY;
  const syB = b.y - window.scrollY;
  const y = syA + (syB - syA) * travel;
  live.frame.x = a.cx + (b.cx - a.cx) * travel;
  live.frame.w = a.w + (b.w - a.w) * travel;
  live.frame.y = Math.min(vh * 1.3, Math.max(-vh * 0.6, y));
  live.frame.ready = true;
}

export function startScrollTracking() {
  measure();
  const ro = new ResizeObserver(() => measure());
  ro.observe(document.body);
  window.addEventListener("resize", measure, { passive: true });
  window.addEventListener("load", measure, { once: true });

  window.addEventListener(
    "pointermove",
    (e) => {
      live.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      live.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      live.pointerOnStage = Boolean((e.target as Element | null)?.closest?.(".stage-window"));
    },
    { passive: true },
  );

  // Active section for the nav and the scene index.
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) store.set({ activeSection: entry.target.id as SectionId });
      }
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  sections.forEach((s) => {
    const el = document.getElementById(s.id);
    if (el) io.observe(el);
  });
  return () => {
    ro.disconnect();
    io.disconnect();
    window.removeEventListener("resize", measure);
  };
}

export const __anchorsForTest = () => anchors;
