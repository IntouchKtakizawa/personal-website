import { PerformanceMonitor } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { live, store } from "../../state/store";
import { adaptTier } from "../../state/preferences";
import { TIERS } from "./tiers";
import { decide, initialPolicy, type MonitorEvent, type PolicyState } from "./tierPolicy";

/**
 * Watches sustained frame rate and moves the quality tier: down quickly when
 * frames drop, up cautiously when there's headroom. Also tunes the pixel
 * ratio continuously within the tier's range. Never drops to "static" on its
 * own: turning the 3D off is the visitor's decision.
 */
export function Governor() {
  const setDpr = useThree((s) => s.setDpr);
  const policy = useRef<PolicyState>(initialPolicy(performance.now()));
  const apply = (event: MonitorEvent) => {
    const { tier, tierChoice } = store.get();
    if (tierChoice !== "auto") return;
    const d = decide(event, tier, policy.current, performance.now());
    if (!d) return;
    policy.current = d.state;
    adaptTier(d.tier);
  };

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
      onDecline={() => apply("decline")}
      onIncline={() => apply("incline")}
      onFallback={() => apply("fallback")}
    />
  );
}
