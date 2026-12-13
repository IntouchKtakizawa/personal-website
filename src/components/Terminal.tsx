import { useEffect, useRef, useState, type FormEvent } from "react";
import { hero } from "../data/copy";
import { profile } from "../data/content";
import { sections } from "../data/sections";
import { exhibited } from "./projects/projectUtils";
import { store } from "../state/store";
import { setMode, setTheme, setTierChoice } from "../state/preferences";
import { TIER_ORDER } from "../three/performance/tiers";

type Line = { kind: "cmd" | "out" | "err"; text: string; links?: { href: string; label: string }[] };

const lsLinks = [
  { href: "#work", label: "code/" },
  { href: "#devfoundy", label: "devfoundy/" },
  { href: "#theatre", label: "theatre/" },
  { href: "#music", label: "music/" },
  { href: "#beyond", label: "chess/" },
];

const HELP = [
  "help                 this list",
  "ls                   what's in ~/kenta",
  "cd <section>         jump to a section (about, work, theatre …)",
  "open <project>       inspect a project (stagewrite, frontlines …)",
  "cat now.txt          what I'm doing right now",
  "theme dark|light     switch theme",
  "mode brief|immersive switch viewing mode",
  "quality <tier>       auto, ultra, high, balanced, low, static",
  "snake                play Kenta's little game",
  "clear                clear the screen",
];

const aliases: Record<string, string> = {
  code: "work", projects: "work", chess: "beyond", hero: "top", home: "top", "~": "top", next: "now", edu: "education",
};

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return false;
  const reduce = store.get().reducedMotion;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  history.replaceState(null, "", `#${id}`);
  return true;
}

/** Run one command. Exported for unit tests. */
export function runCommand(raw: string): Line[] {
  const [cmd = "", ...args] = raw.trim().split(/\s+/);
  const arg = (args[0] ?? "").toLowerCase().replace(/\/$/, "");
  switch (cmd.toLowerCase()) {
    case "":
      return [];
    case "help":
      return HELP.map((text) => ({ kind: "out", text }));
    case "whoami":
      return [{ kind: "out", text: `kenta — ${profile.roles.join(", ")}` }];
    case "ls":
      return [{ kind: "out", text: "", links: lsLinks }];
    case "cat":
      if (arg === "now.txt") return [{ kind: "out", text: hero.nowTxt }];
      return [{ kind: "err", text: `cat: ${args[0] ?? ""}: No such file. Try: cat now.txt` }];
    case "cd": {
      const target = aliases[arg] ?? arg;
      if (sections.some((s) => s.id === target) && scrollToId(target)) return [{ kind: "out", text: `→ ${target}` }];
      return [{ kind: "err", text: `cd: ${args[0] ?? ""}: no such section. Try: ${sections.filter((s) => s.cue).map((s) => s.id).join(", ")}` }];
    }
    case "open": {
      const p = exhibited.find((e) => e.id === arg || e.title.toLowerCase().startsWith(arg));
      if (arg && p) {
        store.set({ focusedProject: p.id });
        return [{ kind: "out", text: `opening ${p.title}…` }];
      }
      return [{ kind: "err", text: `open: try one of ${exhibited.map((e) => e.id).join(", ")}` }];
    }
    case "theme":
      if (arg === "dark" || arg === "light") {
        setTheme(arg);
        return [{ kind: "out", text: `theme → ${arg === "dark" ? "stage (dark)" : "score (light)"}` }];
      }
      return [{ kind: "err", text: "theme: use dark or light" }];
    case "mode":
      if (arg === "brief" || arg === "immersive") {
        setMode(arg);
        return [{ kind: "out", text: `mode → ${arg}` }];
      }
      return [{ kind: "err", text: "mode: use brief or immersive" }];
    case "quality":
      if (arg === "auto" || (TIER_ORDER as string[]).includes(arg)) {
        setTierChoice(arg as never);
        return [{ kind: "out", text: `quality → ${arg}` }];
      }
      return [{ kind: "err", text: `quality: use auto, ${TIER_ORDER.join(", ")}` }];
    case "snake":
    case "play":
      store.set({ snakeOpen: true });
      return [{ kind: "out", text: "starting snake…" }];
    case "sudo":
      return [{ kind: "err", text: "nice try." }];
    default:
      return [{ kind: "err", text: `${cmd}: command not found. Type help.` }];
  }
}

/**
 * The hero terminal. Without JavaScript it is a static transcript with real
 * links; with JavaScript the last line becomes a working prompt.
 */
export function Terminal() {
  const [lines, setLines] = useState<Line[]>([]);
  const [value, setValue] = useState("");
  const [typed, setTyped] = useState(profile.roles[0]);
  const [history, setHistory] = useState<string[]>([]);
  const [hIndex, setHIndex] = useState(-1);
  const bodyRef = useRef<HTMLDivElement>(null);

  // Cycle through roles in the whoami line (skipped for reduced motion).
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let role = 0;
    let chars = profile.roles[0].length;
    let deleting = true;
    let t: number;
    const tick = () => {
      const roles = profile.roles;
      if (deleting) {
        chars -= 1;
        if (chars <= 0) {
          deleting = false;
          role = (role + 1) % roles.length;
        }
      } else {
        chars += 1;
        if (chars >= roles[role].length) {
          deleting = true;
          setTyped(roles[role]);
          t = window.setTimeout(tick, 1800);
          return;
        }
      }
      setTyped(roles[role].slice(0, Math.max(chars, 0)));
      t = window.setTimeout(tick, deleting ? 32 : 62);
    };
    t = window.setTimeout(tick, 2600);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const cmd = value;
    setValue("");
    setHIndex(-1);
    if (cmd.trim()) setHistory((h) => [cmd, ...h].slice(0, 30));
    if (cmd.trim() === "clear") {
      setLines([]);
      return;
    }
    setLines((l) => [...l, { kind: "cmd" as const, text: cmd }, ...runCommand(cmd)].slice(-40));
  };

  return (
    <figure className="terminal" aria-label="A terminal introducing Kenta">
      <div className="terminal-bar" aria-hidden="true">
        <span className="dot dot--r" />
        <span className="dot dot--y" />
        <span className="dot dot--g" />
        <span className="terminal-title">visitor@kenta — zsh</span>
      </div>
      <div className="terminal-body" ref={bodyRef}>
        <p>
          <span className="prompt">visitor@kenta:~$</span> whoami
        </p>
        <p className="terminal-out">
          kenta — <span className="typed">{typed}</span>
          <span className="cursor" aria-hidden="true">
            _
          </span>
        </p>
        <p>
          <span className="prompt">visitor@kenta:~$</span> ls ~/kenta
        </p>
        <p className="terminal-out terminal-ls">
          {lsLinks.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </p>
        <p>
          <span className="prompt">visitor@kenta:~$</span> cat now.txt
        </p>
        <p className="terminal-out">{hero.nowTxt}</p>
        <div className="terminal-log" aria-live="polite">
          {lines.map((l, i) =>
            l.kind === "cmd" ? (
              <p key={i}>
                <span className="prompt">visitor@kenta:~$</span> {l.text}
              </p>
            ) : (
              <p key={i} className={`terminal-out${l.kind === "err" ? " terminal-err" : ""}`}>
                {l.text}
                {l.links?.map((k) => (
                  <a key={k.href} href={k.href}>
                    {k.label}{" "}
                  </a>
                ))}
              </p>
            ),
          )}
        </div>
        <form className="terminal-form js-only" onSubmit={submit}>
          <label htmlFor="terminal-input" className="prompt">
            visitor@kenta:~$<span className="sr-only"> type a command, or help</span>
          </label>
          <input
            id="terminal-input"
            className="terminal-input"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp" && history.length) {
                e.preventDefault();
                const i = Math.min(hIndex + 1, history.length - 1);
                setHIndex(i);
                setValue(history[i]);
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                const i = Math.max(hIndex - 1, -1);
                setHIndex(i);
                setValue(i < 0 ? "" : history[i]);
              }
            }}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="help"
          />
        </form>
      </div>
    </figure>
  );
}
