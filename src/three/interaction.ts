import type { ThreeEvent } from "@react-three/fiber";

/**
 * The canvas listens to pointer events on the whole page (it sits behind the
 * HTML). Only treat an event as "on the 3D object" when the pointer is over
 * a transparent stage window and not over an HTML control inside it, so
 * clicking text or a link never also clicks a mesh behind it.
 */
export function onStage(e: ThreeEvent<PointerEvent | MouseEvent>) {
  const t = e.nativeEvent.target as Element | null;
  if (!t?.closest) return false;
  return Boolean(t.closest(".stage-window")) && !t.closest(".stage-controls, a, button, input, label");
}

export function setCursor(on: boolean) {
  document.documentElement.style.cursor = on ? "pointer" : "";
}
