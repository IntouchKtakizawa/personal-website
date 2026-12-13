// Whether the stage is in its low-rate idle mode (set by FrameDriver). The
// quality monitor reads it: frame rate measured while idling at 30 fps says
// nothing about whether the device can sustain the tier under load.

let idle = false;
const listeners = new Set<() => void>();

export const idleSignal = {
  get: () => idle,
  getServer: () => false,
  set(next: boolean) {
    if (next === idle) return;
    idle = next;
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};
