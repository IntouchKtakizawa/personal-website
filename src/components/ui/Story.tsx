import { useId, useState, type ReactNode } from "react";

/** An expandable "./why-*.sh" story. Open by default without JavaScript. */
export function Story({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="story-toggle"
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="story-toggle-icon" aria-hidden="true">
          &gt;
        </span>{" "}
        {label}
      </button>
      <div className={`story-content${open ? " is-open" : ""}`} id={id}>
        <div className="story-inner">{children}</div>
      </div>
    </>
  );
}
