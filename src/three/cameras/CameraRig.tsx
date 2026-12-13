import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { live } from "../../state/store";
import { updateScroll } from "../../animations/scrollTracker";
import { stations } from "./stations";
import { cameraFocus } from "./focus";
import { useReducedMotion } from "../context";

const eyeA = new Vector3();
const eyeB = new Vector3();
const lookA = new Vector3();
const lookB = new Vector3();
const eye = new Vector3();
const look = new Vector3();
const smoothLook = new Vector3();

/** Default stage-window width ÷ viewport height the stations were composed at (1440×900). */
const FIT_RATIO = 0.62;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Moves the camera between station marks as the page scrolls, adds pointer
 * parallax, honours focus requests, and shifts the projection centre so
 * each scene is framed inside its HTML stage window (setViewOffset), not
 * behind the text column.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const reduced = useReducedMotion();
  const frame = useRef({ x: size.width * 0.7, y: size.height * 0.5, init: false });
  const lookInit = useRef(false);

  useFrame((_, dt) => {
    updateScroll();
    const delta = Math.min(dt, 1 / 20);
    const n = stations.length;
    const t = MathUtils.clamp(live.scroll, 0, n - 1);
    const i0 = Math.floor(t);
    const i1 = Math.min(i0 + 1, n - 1);
    const f = t - i0;
    const a = stations[i0];
    const b = stations[i1];

    // Portrait screens: pull back so the subject still fits the window.
    const aspect = size.width / Math.max(1, size.height);
    let pull = aspect < 1 ? 1 + (1 - aspect) * 1.1 : aspect < 1.3 ? 1 + (1.3 - aspect) * 0.5 : 1;
    // Wide screens: the stage window's width is capped by the page wrapper,
    // but the scene scales with the viewport height. Pull back so the subject
    // keeps the proportion of its window it was composed for (at 1440×900).
    if (aspect >= 1.3 && live.frame.w > 0) {
      const windowRatio = live.frame.w / size.height;
      const composed = MathUtils.lerp(a.fit ?? FIT_RATIO, b.fit ?? FIT_RATIO, f);
      pull *= MathUtils.clamp(composed / windowRatio, 1, 1.6);
    }

    lookA.set(a.origin[0] + a.look[0], a.origin[1] + a.look[1], a.origin[2] + a.look[2]);
    lookB.set(b.origin[0] + b.look[0], b.origin[1] + b.look[1], b.origin[2] + b.look[2]);
    eyeA.set(a.eye[0] - a.look[0], a.eye[1] - a.look[1], a.eye[2] - a.look[2]).multiplyScalar(pull).add(lookA);
    eyeB.set(b.eye[0] - b.look[0], b.eye[1] - b.look[1], b.eye[2] - b.look[2]).multiplyScalar(pull).add(lookB);

    // Travel between marks: rise slightly mid-move, like a crane shot.
    const e = ease(f);
    eye.lerpVectors(eyeA, eyeB, e);
    look.lerpVectors(lookA, lookB, e);
    eye.y += Math.sin(f * Math.PI) * 1.6;

    // Intro: a slow push in from a wide, high position.
    if (live.introAt > 0) {
      const k = MathUtils.clamp((performance.now() - live.introAt) / 2600, 0, 1);
      const back = 1 - ease(k);
      eye.z += back * 9;
      eye.y += back * 2.6;
      eye.x -= back * 2.2;
      if (k >= 1) live.introAt = 0;
    }

    // Focus override (e.g. a selected project screen).
    cameraFocus.amount = reduced ? cameraFocus.target : MathUtils.damp(cameraFocus.amount, cameraFocus.target, 3.2, delta);
    if (cameraFocus.amount > 0.001) {
      eye.lerp(cameraFocus.eye, cameraFocus.amount);
      look.lerp(cameraFocus.look, cameraFocus.amount);
    }

    // Pointer parallax, reduced while focused.
    if (!reduced) {
      const p = 1 - cameraFocus.amount * 0.7;
      eye.x += live.pointer.x * 0.45 * p;
      eye.y += live.pointer.y * 0.22 * p;
    }

    if (reduced || !lookInit.current) {
      camera.position.copy(eye);
      smoothLook.copy(look);
      lookInit.current = true;
    } else {
      camera.position.x = MathUtils.damp(camera.position.x, eye.x, 4.2, delta);
      camera.position.y = MathUtils.damp(camera.position.y, eye.y, 4.2, delta);
      camera.position.z = MathUtils.damp(camera.position.z, eye.z, 4.2, delta);
      smoothLook.x = MathUtils.damp(smoothLook.x, look.x, 4.8, delta);
      smoothLook.y = MathUtils.damp(smoothLook.y, look.y, 4.8, delta);
      smoothLook.z = MathUtils.damp(smoothLook.z, look.z, 4.8, delta);
    }
    camera.lookAt(smoothLook);

    const fov = MathUtils.lerp(a.fov, b.fov, e);
    camera.fov = reduced ? fov : MathUtils.damp(camera.fov, fov, 3, delta);

    // Frame the subject on the stage window's centre.
    const fr = frame.current;
    const tx = live.frame.ready ? live.frame.x : size.width * 0.5;
    const ty = live.frame.ready ? live.frame.y : size.height * 0.5;
    if (!fr.init || reduced) {
      fr.x = tx;
      fr.y = ty;
      fr.init = true;
    } else {
      fr.x = MathUtils.damp(fr.x, tx, 6, delta);
      fr.y = MathUtils.damp(fr.y, ty, 8, delta);
    }
    camera.setViewOffset(size.width, size.height, size.width / 2 - fr.x, size.height / 2 - fr.y, size.width, size.height);
    camera.updateProjectionMatrix();

  }, -3);

  return null;
}
