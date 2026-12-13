import { useEffect, useId, useRef, useState } from "react";
import { useUi } from "../../hooks/useStore";
import { setMode, setTheme, setTierChoice } from "../../state/preferences";
import { TIER_LABEL, TIER_ORDER } from "../../three/performance/tiers";
import type { Tier } from "../../state/store";

/** Viewing controls: theme, Brief mode, 3D on/off and quality tier. */
export function SettingsMenu() {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const theme = useUi((s) => s.theme);
  const mode = useUi((s) => s.mode);
  const tier = useUi((s) => s.tier);
  const choice = useUi((s) => s.tierChoice);
  const webgl = useUi((s) => s.webgl);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector<HTMLButtonElement>(".settings-toggle")?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [open]);

  const threeOn = mode === "immersive" && tier !== "static";

  return (
    <div className="settings" ref={ref}>
      <button type="button" className="settings-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        <span className="settings-mode">{mode === "brief" ? "Brief" : "3D"}</span>
        <span className="sr-only">viewing settings</span>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
          <circle cx="16" cy="7" r="2" />
          <circle cx="10" cy="17" r="2" />
        </svg>
      </button>
      <div className="settings-panel" id={id} hidden={!open}>
        <fieldset>
          <legend>Viewing mode</legend>
          <label>
            <input type="radio" name="mode" checked={mode === "immersive"} onChange={() => setMode("immersive")} />
            <span>
              Immersive<small>3D stage, camera moves as you scroll</small>
            </span>
          </label>
          <label>
            <input type="radio" name="mode" checked={mode === "brief"} onChange={() => setMode("brief")} />
            <span>
              Brief<small>Plain pages, quickest to scan. Good for recruiters.</small>
            </span>
          </label>
        </fieldset>
        <fieldset disabled={mode === "brief" || !webgl}>
          <legend>3D quality</legend>
          <select
            value={choice}
            onChange={(e) => setTierChoice(e.target.value as Tier | "auto")}
            aria-describedby={`${id}-q`}
          >
            <option value="auto">Auto (now {TIER_LABEL[tier]})</option>
            {TIER_ORDER.map((t) => (
              <option key={t} value={t}>
                {TIER_LABEL[t]}
              </option>
            ))}
          </select>
          <p id={`${id}-q`} className="settings-note">
            {!webgl ? "WebGL isn’t available in this browser, so the 3D stage is off." : threeOn ? "Auto adjusts to your device’s frame rate." : "The 3D stage is off."}
          </p>
        </fieldset>
        <fieldset>
          <legend>Theme</legend>
          <div className="segmented">
            <button type="button" aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}>
              Stage <small>dark</small>
            </button>
            <button type="button" aria-pressed={theme === "light"} onClick={() => setTheme("light")}>
              Score <small>light</small>
            </button>
          </div>
        </fieldset>
      </div>
    </div>
  );
}
