import { useEffect, useState } from "react";
import { sections } from "../../data/sections";
import { useUi } from "../../hooks/useStore";
import { SettingsMenu } from "../navigation/SettingsMenu";
import { setTheme } from "../../state/preferences";

const navItems = sections.filter((s) => s.nav);

export function Header() {
  const [open, setOpen] = useState(false);
  const active = useUi((s) => s.activeSection);
  const theme = useUi((s) => s.theme);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        document.querySelector<HTMLButtonElement>(".nav-toggle")?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (!(e.target as Element).closest(".site-nav")) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [open]);

  const next = theme === "dark" ? "light" : "dark";

  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="logo" href="#top" aria-label="Kenta Takizawa, back to top">
          <span className="logo-prompt" aria-hidden="true">
            ~/
          </span>
          kenta
        </a>
        <nav className="site-nav" aria-label="Main">
          <button className="nav-toggle js-only" type="button" aria-expanded={open} aria-controls="nav-links" onClick={() => setOpen((o) => !o)}>
            <span className="nav-toggle-bars" aria-hidden="true" />
            <span className="nav-toggle-label">Menu</span>
          </button>
          <ul className={`nav-links${open ? " is-open" : ""}`} id="nav-links" onClick={(e) => (e.target as Element).closest("a") && setOpen(false)}>
            {navItems.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} aria-current={active === s.id ? "true" : undefined}>
                  <span className="nav-cue" aria-hidden="true">
                    {s.cue}
                  </span>
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="header-tools js-only">
          <SettingsMenu />
          <button className="theme-toggle" type="button" aria-label={`Switch to ${next} theme`} onClick={() => setTheme(next)}>
            <svg className="icon-sun" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="12" cy="12" r="4.2" />
              <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
            </svg>
            <svg className="icon-moon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
