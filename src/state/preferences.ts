// Visitor preferences: theme, viewing mode, quality tier. Each one is
// persisted, reflected as a data attribute on <html> (so CSS can respond
// before React does), and mirrored into the store.

import { store, type Mode, type Theme, type Tier } from "./store";
import { storage } from "../utils/storage";
import { probeDevice } from "../utils/device";
import { initialTier, TIER_ORDER } from "../three/performance/tiers";

const root = () => document.documentElement;
let autoTier: Tier = "balanced";

function systemTheme(): Theme {
  return matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export function setTheme(theme: Theme, persist = true) {
  root().dataset.theme = theme;
  if (persist) storage.set("theme", theme);
  store.set({ theme });
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((m) => m.setAttribute("content", theme === "dark" ? "#12110f" : "#f3efe6"));
}

export function setMode(mode: Mode) {
  root().dataset.mode = mode;
  storage.set("mode", mode === "brief" ? "brief" : null);
  store.set({ mode });
}

export function setTierChoice(choice: Tier | "auto") {
  storage.set("quality", choice === "auto" ? null : choice);
  const tier = choice === "auto" ? autoTier : choice;
  store.set({ tierChoice: choice, tier });
  root().dataset.tier = tier;
}

/** Used by the runtime monitor; ignored when the visitor picked a tier. */
export function adaptTier(tier: Tier) {
  if (store.get().tierChoice !== "auto") return;
  autoTier = tier;
  store.set({ tier });
  root().dataset.tier = tier;
}

export function initPreferences() {
  const params = new URLSearchParams(location.search);

  const savedTheme = storage.get("theme");
  const theme: Theme = savedTheme === "light" || savedTheme === "dark" ? savedTheme : systemTheme();
  setTheme(theme, false);
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => {
    if (!storage.get("theme")) setTheme(systemTheme(), false);
  });

  const reducedQuery = matchMedia("(prefers-reduced-motion: reduce)");
  store.set({ reducedMotion: reducedQuery.matches });
  reducedQuery.addEventListener("change", () => store.set({ reducedMotion: reducedQuery.matches }));

  const modeParam = params.get("mode");
  const mode: Mode =
    modeParam === "brief" || modeParam === "immersive"
      ? modeParam
      : storage.get("mode") === "brief"
        ? "brief"
        : "immersive";
  root().dataset.mode = mode;
  store.set({ mode });

  const hints = probeDevice();
  autoTier = initialTier(hints);
  store.set({ webgl: hints.webgl2 });

  const qParam = params.get("quality");
  const saved = qParam ?? storage.get("quality");
  const choice = saved && (TIER_ORDER as string[]).includes(saved) ? (saved as Tier) : "auto";
  const tier = !hints.webgl2 ? "static" : choice === "auto" ? autoTier : choice;
  store.set({ tierChoice: choice, tier });
  root().dataset.tier = tier;
}
