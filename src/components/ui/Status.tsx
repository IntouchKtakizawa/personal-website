import type { Tone } from "../../data/types";

export function Status({ tone, label }: { tone: Tone; label: string }) {
  return <span className={`status status--${tone}`}>{label}</span>;
}
