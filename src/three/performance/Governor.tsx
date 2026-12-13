import { PerformanceMonitor } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { live, store } from "../../state/store";
import { adaptTier } from "../../state/preferences";
import { stepDown, stepUp, TIERS } from "./tiers";

/**
 * Watches sustained frame rate and moves the quality tier: down quickly when
 * frames drop, up cautiously when there's headroom. Also tunes the pixel
 * ratio continuously within the tier's range. Never drops to "static" on its
 * own: turning the 3D off is the visitor's decision.
 */
export function Governor() {
  const setDpr = useThree((s) => s.setDpr);

  useEffect(() => {
    // Pause rendering work while the tab is hidden (the browser also throttles
    // rAF; this makes it explicit and resets the monitor's averages).
    const onVis = () => {
      if (document.hidden) live.fps = 0;
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  return (
    <PerformanceMonitor
      ms={400}
      iterations={6}
      bounds={(refresh) => (refresh > 90 ? [55, 110] : [45, 60])}
      flipflops={4}
      onChange={({ factor, fps }) => {
        live.fps = fps;
        const tier = store.get().tier;
        if (tier === "static") return;
        const [lo, hi] = TIERS[tier].dpr;
        const cap = Math.min(hi, window.devicePixelRatio || 1);
        setDpr(Math.max(lo, lo + (cap - lo) * factor));
      }}
      onDecline={() => {
        const tier = store.get().tier;
        if (store.get().tierChoice === "auto" && tier !== "low") adaptTier(stepDown(tier));
      }}
      onIncline={() => {
        const tier = store.get().tier;
        if (store.get().tierChoice === "auto" && tier !== "ultra") adaptTier(stepUp(tier, "ultra"));
      }}
      onFallback={() => {
        if (store.get().tierChoice === "auto") adaptTier("low");
      }}
    />
  );
}
