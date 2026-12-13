import { useEffect, useRef } from "react";
import { useUi } from "../../hooks/useStore";
import { store } from "../../state/store";
import { exhibited, projectById, categoryLabel, shotOf } from "./projectUtils";
import { Status } from "../ui/Status";
import { NotLiveYet, ProjectFacts, ProjectLinks, Stack } from "./ProjectLinks";
import { asset } from "../../utils/asset";

/**
 * Project focus panel. Opening it also tells the 3D exhibition which screen
 * to bring forward. A native <dialog> gives us the focus trap, Escape and
 * inert background; we restore focus to whatever opened it.
 */
export function ProjectDialog() {
  const id = useUi((s) => s.focusedProject);
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const p = id ? projectById[id] : null;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (p && !d.open) {
      opener.current = document.activeElement as HTMLElement | null;
      d.showModal();
      d.querySelector<HTMLElement>(".dialog-close")?.focus();
    } else if (!p && d.open) {
      d.close();
    }
  }, [p]);

  const close = () => {
    store.set({ focusedProject: null });
    const back = opener.current;
    opener.current = null;
    // The opener may be a 3D screen (no DOM element): fall back to the card.
    const target = back && document.contains(back) && back !== document.body ? back : document.getElementById(`project-${id}`);
    target?.focus({ preventScroll: true });
  };

  const step = (dir: 1 | -1) => {
    if (!id) return;
    const i = exhibited.findIndex((e) => e.id === id);
    const next = exhibited[(i + dir + exhibited.length) % exhibited.length];
    store.set({ focusedProject: next.id });
  };

  return (
    <dialog
      ref={ref}
      className="project-dialog"
      aria-labelledby="project-dialog-title"
      onClose={() => store.get().focusedProject && close()}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      {p && (
        <div className="dialog-inner">
          <header className="dialog-head">
            <p className="dialog-kicker">
              <span aria-hidden="true">~/projects/</span>
              {p.id}
            </p>
            <button type="button" className="dialog-close" onClick={close} aria-label="Close project details">
              <span aria-hidden="true">×</span>
            </button>
          </header>
          {shotOf(p) && (
            <figure className="dialog-media">
              <img src={asset(shotOf(p)!.src)} alt={shotOf(p)!.alt} width={shotOf(p)!.width} height={shotOf(p)!.height} />
            </figure>
          )}
          <div className="project-meta">
            <Status tone={p.status.tone} label={p.status.label} />
            <span className="project-cats">{p.categories.map((c) => categoryLabel[c]).join(" · ")}</span>
          </div>
          <h2 id="project-dialog-title" className="dialog-title">
            {p.title} {p.aka && <span className="aka">{p.aka}</span>}
          </h2>
          <p className="lede">{p.summary}</p>
          {p.description && <p>{p.description}</p>}
          {p.honesty && (
            <p className="honesty">
              <strong>Honest label:</strong> {p.honesty}
            </p>
          )}
          {p.highlights && (
            <ul className="check-list">
              {p.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          )}
          <NotLiveYet items={p.next} />
          <ProjectFacts p={p} />
          <Stack items={p.stack} />
          <ProjectLinks p={p} />
          <nav className="dialog-nav" aria-label="Other exhibited projects">
            <button type="button" className="btn btn--small btn--ghost" onClick={() => step(-1)}>
              ← Previous
            </button>
            <button type="button" className="btn btn--small btn--ghost" onClick={close}>
              Back to the exhibition
            </button>
            <button type="button" className="btn btn--small btn--ghost" onClick={() => step(1)}>
              Next →
            </button>
          </nav>
        </div>
      )}
    </dialog>
  );
}
