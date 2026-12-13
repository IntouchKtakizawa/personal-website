import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { live, store } from "../../state/store";
import { cameraFocus } from "../cameras/focus";
import { desk } from "../../animations/lightingDesk";
import { idleSignal } from "./idleSignal";

/** How long after the last interaction the stage keeps rendering at full rate. */
export const ACTIVE_MS = 2500;
/** Frames drawn per second while nothing is being touched (ambient motion only). */
export const IDLE_FPS = 30;

/**
 * Drives the on-demand canvas. While the visitor scrolls, moves the pointer,
 * presses a key or a cue is fading, every display frame is rendered. Once
 * they stop for ACTIVE_MS the stage drops to IDLE_FPS: ambient drift stays
 * alive but the GPU does half the work (and none while the tab is hidden,
 * because requestAnimationFrame stops). Any input snaps back to full rate.
 */
export function FrameDriver() {
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    let raf = 0;
    let activeUntil = performance.now() + ACTIVE_MS;
    let lastIdleDraw = 0;
    const poke = () => {
      activeUntil = performance.now() + ACTIVE_MS;
      invalidate();
    };
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const busy =
        t < activeUntil ||
        live.introAt > 0 ||
        Math.abs(cameraFocus.amount - cameraFocus.target) > 0.002 ||
        desk.progress(performance.now()) < 1; // a lighting crossfade is running
      idleSignal.set(!busy);
      if (busy) {
        // Two queued frames per tick keep R3F's loop running: a single
        // invalidate() here and R3F's own rAF race, and the canvas settles at
        // every second display frame (30 fps) even while scrolling.
        invalidate(2);
        lastIdleDraw = t;
      } else if (t - lastIdleDraw >= 1000 / IDLE_FPS - 2) {
        invalidate();
        lastIdleDraw = t;
      }
    };
    raf = requestAnimationFrame(loop);

    const opts = { passive: true } as const;
    window.addEventListener("scroll", poke, opts);
    window.addEventListener("pointermove", poke, opts);
    window.addEventListener("pointerdown", poke, opts);
    window.addEventListener("keydown", poke, opts);
    window.addEventListener("resize", poke, opts);
    window.addEventListener("wheel", poke, opts);
    const unsub = store.subscribe(poke);
    return () => {
      idleSignal.set(false);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", poke);
      window.removeEventListener("pointermove", poke);
      window.removeEventListener("pointerdown", poke);
      window.removeEventListener("keydown", poke);
      window.removeEventListener("resize", poke);
      window.removeEventListener("wheel", poke);
      unsub();
    };
  }, [invalidate]);

  return null;
}
