import type { ReactNode } from "react";
import type { SectionId } from "../../data/sections";
import { sections } from "../../data/sections";

interface Props {
  id: SectionId;
  titleId: string;
  className?: string;
  /** Left column of the scene band: title, intro, primary controls. */
  head: ReactNode;
  /**
   * The stage window: a transparent area the 3D scene is framed into.
   * `fallback` is shown when the 3D stage is off (static tier, brief mode,
   * no WebGL, no JavaScript). `controls` are real HTML controls for the scene.
   */
  stage?: { label: string; fallback?: ReactNode; controls?: ReactNode; tall?: boolean };
  children?: ReactNode;
}

export function CueLabel({ id }: { id: SectionId }) {
  const def = sections.find((s) => s.id === id)!;
  return (
    <p className="cue-label">
      <span>Cue {def.cue}</span> {def.label}
    </p>
  );
}

export function Section({ id, titleId, className = "", head, stage, children }: Props) {
  const def = sections.find((s) => s.id === id)!;
  return (
    <section className={`section section--${id} ${className}`} id={id} aria-labelledby={titleId} data-accent={def.accent}>
      <div className="wrap scene-band">
        <div className="scene-copy">{head}</div>
        {stage && (
          <div className={`stage-window${stage.tall ? " stage-window--tall" : ""}`} data-stage={id}>
            <div className="stage-fallback">{stage.fallback}</div>
            {stage.controls && (
              <div className="stage-controls" role="group" aria-label={stage.label}>
                {stage.controls}
              </div>
            )}
          </div>
        )}
      </div>
      {children && <div className="wrap section-body">{children}</div>}
    </section>
  );
}
