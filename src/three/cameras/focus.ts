import { Vector3 } from "three";

/**
 * A camera override that a scene can claim, e.g. the exhibition bringing a
 * selected screen into focus. The rig blends towards it by `amount`.
 */
export const cameraFocus = {
  amount: 0,
  target: 0,
  eye: new Vector3(),
  look: new Vector3(),
};
