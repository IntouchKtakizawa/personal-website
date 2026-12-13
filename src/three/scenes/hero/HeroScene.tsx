import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { InstancedMesh, MathUtils, Object3D, type Group } from "three";
import { exhibited } from "../../../components/projects/projectUtils";
import { ProjectScreen } from "../../objects/ProjectScreen";
import { useBudget, useReducedMotion, useSlot, useThemeSpec } from "../../context";
import { live } from "../../../state/store";
import { cameraFocus } from "../../cameras/focus";
import { useUi } from "../../../hooks/useStore";
import { Vector3 } from "three";

// Hand-placed exhibition layout: the flagship front and centre, the rest
// stepping back in a loose arc at different heights, like screens hung in
// a gallery at varying depths. [x, y, z, rotY, width]
const LAYOUT: [number, number, number, number, number][] = [
  // x, y, z, rotY, width. Composed for the right-hand stage window: the
  // flagship centre stage, the rest staggered back into the house so the
  // left (text) column only ever sees distant, fogged screens.
  [0, 1.5, 0.4, -0.1, 2.6], // StageWrite (flagship)
  [-1.85, 2.75, -1.8, 0.28, 1.35],
  [2.05, 2.8, -2.0, -0.32, 1.4],
  [-2.05, 0.45, -1.2, 0.32, 1.25],
  [2.25, 0.4, -1.0, -0.36, 1.3],
  [-0.7, 3.75, -4.0, 0.08, 1.3],
  [3.3, 1.65, -4.4, -0.45, 1.35],
  [-3.4, 1.75, -4.8, 0.4, 1.3],
];

const v = new Vector3();

/** Hero: real project screens floating in a curated exhibition space. */
export function HeroScene() {
  const shown = exhibited.slice(0, LAYOUT.length);
  const focused = useUi((s) => s.focusedProject);
  const slot = useSlot();
  const refs = useRef<(Group | null)[]>([]);

  // When a project is opened from the hero, fly the camera to that screen.
  useFrame(() => {
    if (!slot.current.visible || live.scroll > 0.5) return;
    const i = shown.findIndex((p) => p.id === focused);
    const g = i >= 0 ? refs.current[i] : null;
    if (g) {
      g.getWorldPosition(v);
      const w = LAYOUT[i][4];
      cameraFocus.look.copy(v);
      cameraFocus.eye.set(v.x + Math.sin(LAYOUT[i][3]) * w * 2.2, v.y + 0.15, v.z + Math.cos(LAYOUT[i][3]) * w * 2.2);
      cameraFocus.target = 1;
    } else if (cameraFocus.target === 1 && live.scroll < 0.5) {
      cameraFocus.target = 0;
    }
  });

  return (
    <group>
      {shown.map((p, i) => {
        const [x, y, z, ry, w] = LAYOUT[i];
        return (
          <group key={p.id} position={[x, y, z]} rotation-y={ry} ref={(g) => (refs.current[i] = g)}>
            <ProjectScreen
              project={p}
              width={w}
              delay={0.25 + i * 0.12}
              animate={(g, t, h) => {
                g.position.y = Math.sin(t * 0.5 + i * 1.7) * 0.06 * (1 - h);
                g.rotation.z = Math.sin(t * 0.37 + i) * 0.008;
              }}
            />
          </group>
        );
      })}
      <Plinths />
      <Motes />
      <Backdrop />
    </group>
  );
}

/** Low plinths with a lit accent edge, anchoring the floating screens. */
function Plinths() {
  const spec = useThemeSpec();
  const budget = useBudget();
  return (
    <group>
      {[
        [0.2, 0.6, 3.2],
        [-3.3, -0.5, 1.8],
        [3.2, -0.4, 1.8],
      ].map(([x, z, w], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position-y={0.09} castShadow={budget.shadows} receiveShadow={budget.shadows}>
            <boxGeometry args={[w, 0.18, 0.9]} />
            <meshStandardMaterial color={spec.frame} roughness={0.7} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.181, 0.451]}>
            <boxGeometry args={[w, 0.006, 0.006]} />
            <meshBasicMaterial color={spec.accent} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** A tall slatted backdrop that catches the key light. */
function Backdrop() {
  const spec = useThemeSpec();
  const budget = useBudget();
  const count = Math.round(26 * Math.max(0.5, budget.detail));
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  useMemo(() => {
    queueMicrotask(() => {
      const m = mesh.current;
      if (!m) return;
      for (let i = 0; i < count; i++) {
        const x = (i - count / 2) * 0.62;
        dummy.position.set(x, 3.2, -7.5 - Math.abs(x) * 0.18);
        dummy.rotation.set(0, x * 0.03, 0);
        dummy.scale.set(1, 1 + ((i * 37) % 7) * 0.06, 1);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    });
  }, [count, dummy]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} receiveShadow={budget.shadows}>
      <boxGeometry args={[0.36, 6.4, 0.08]} />
      <meshStandardMaterial color={spec.frame} roughness={0.9} metalness={0} />
    </instancedMesh>
  );
}

/** Slow dust in the light: one instanced mesh, animated on the GPU-side matrix only when visible. */
function Motes() {
  const budget = useBudget();
  const reduced = useReducedMotion();
  const slot = useSlot();
  const spec = useThemeSpec();
  const count = Math.round(140 * budget.detail);
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const seeds = useMemo(
    () => Array.from({ length: count }, (_, i) => [((i * 97) % 100) / 100, ((i * 57) % 100) / 100, ((i * 31) % 100) / 100, ((i * 13) % 100) / 100]),
    [count],
  );
  useFrame((state) => {
    const m = mesh.current;
    if (!m || !slot.current.visible) return;
    const t = reduced ? 0 : state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const [a, b, c, d] = seeds[i];
      dummy.position.set((a - 0.5) * 12, MathUtils.euclideanModulo(b * 5 + t * (0.05 + d * 0.08), 5), (c - 0.5) * 8 - 1);
      dummy.scale.setScalar(0.012 + d * 0.018);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  if (!count) return null;
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} raycast={() => null}>
      <sphereGeometry args={[1, 6, 4]} />
      <meshBasicMaterial color={spec.accent} transparent opacity={0.45} toneMapped={false} />
    </instancedMesh>
  );
}
