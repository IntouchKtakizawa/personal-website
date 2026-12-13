import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { DoubleSide, InstancedMesh, LatheGeometry, MathUtils, Object3D, Vector2, type Group, type MeshBasicMaterial } from "three";
import { makeLabel, type LabelOptions } from "../../objects/labelTexture";
import { useBudget, useReducedMotion, useSlot, useThemeSpec } from "../../context";

// Contact: calm. A floating "~/kenta" prompt with a terminal block caret
// above a soft pedestal, and a few slow motes drifting through the light.

const noRay = () => null;
const MARK_H = 0.62;
const MARK_Y = 1.62;

export default function ContactScene() {
  return (
    <group>
      <Pedestal />
      <Mark />
      <Motes />
    </group>
  );
}

function Mark() {
  const spec = useThemeSpec();
  const reduced = useReducedMotion();
  const slot = useSlot();
  const group = useRef<Group>(null);
  const caret = useRef<MeshBasicMaterial>(null);

  const opts = useMemo<LabelOptions>(() => ({ color: spec.accent, size: 96, font: '700 {size}px ui-monospace, "SF Mono", Menlo, monospace' }), [spec.accent]);
  const { texture, aspect } = useMemo(() => makeLabel("~/kenta", opts), [opts]);
  useEffect(() => () => texture.dispose(), [texture]);

  // Text box geometry from labelTexture: padding is 0.4 × font size on each side.
  const width = MARK_H * aspect;
  const padWorld = (MARK_H * 0.4 * 96) / (96 + 2 * 0.4 * 96);
  const glyphH = MARK_H - 2 * padWorld;
  const caretX = width / 2 - padWorld + glyphH * 0.12;

  useFrame((state) => {
    if (!slot.current.visible) return;
    const t = state.clock.elapsedTime;
    if (group.current) group.current.position.y = MARK_Y + (reduced ? 0 : Math.sin(t * 0.5) * 0.04);
    // Blink like a terminal caret (steady when motion is reduced).
    if (caret.current) caret.current.opacity = reduced ? 0.9 : Math.sin(t * Math.PI * 1.1) > -0.2 ? 0.9 : 0.08;
  });

  return (
    <group ref={group} position={[-glyphH * 0.3, MARK_Y, 0]}>
      <mesh raycast={noRay}>
        <planeGeometry args={[width, MARK_H]} />
        <meshBasicMaterial map={texture} transparent side={DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[caretX + glyphH * 0.28, -glyphH * 0.02, 0]} raycast={noRay}>
        <planeGeometry args={[glyphH * 0.52, glyphH * 0.92]} />
        <meshBasicMaterial ref={caret} color={spec.accent} transparent opacity={0.9} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* a faint underline, like a prompt line */}
      <mesh position={[0, -MARK_H / 2 - 0.02, 0]} raycast={noRay}>
        <planeGeometry args={[width + glyphH, 0.006]} />
        <meshBasicMaterial color={spec.accent} transparent opacity={0.35} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** A soft, rounded lathe pedestal with a lit accent ring. */
function Pedestal() {
  const spec = useThemeSpec();
  const budget = useBudget();
  const geo = useMemo(() => {
    const prof: Vector2[] = [new Vector2(0, 0)];
    // Flared foot, waisted column, rounded cap.
    const R = 0.72;
    prof.push(new Vector2(R, 0), new Vector2(R + 0.02, 0.02), new Vector2(R, 0.06), new Vector2(R - 0.12, 0.1));
    prof.push(new Vector2(0.46, 0.16), new Vector2(0.4, 0.3), new Vector2(0.38, 0.62), new Vector2(0.42, 0.74));
    prof.push(new Vector2(0.54, 0.8), new Vector2(0.56, 0.83), new Vector2(0.54, 0.86), new Vector2(0, 0.86));
    const g = new LatheGeometry(prof, Math.max(24, budget.segments * 2));
    g.computeVertexNormals();
    return g;
  }, [budget.segments]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <group>
      <mesh geometry={geo} castShadow={budget.shadows} receiveShadow={budget.shadows} raycast={noRay}>
        <meshStandardMaterial color={spec.clay} roughness={0.72} metalness={0} />
      </mesh>
      <mesh position-y={0.862} rotation-x={-Math.PI / 2} raycast={noRay}>
        <ringGeometry args={[0.44, 0.46, 64]} />
        <meshBasicMaterial color={spec.accent} transparent opacity={0.75} toneMapped={false} />
      </mesh>
      {/* soft pool of light beneath the mark */}
      <mesh position-y={0.863} rotation-x={-Math.PI / 2} raycast={noRay}>
        <circleGeometry args={[0.4, 48]} />
        <meshBasicMaterial color={spec.accent} transparent opacity={0.08} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** A few slow motes drifting upward around the mark. */
function Motes() {
  const spec = useThemeSpec();
  const budget = useBudget();
  const reduced = useReducedMotion();
  const slot = useSlot();
  const count = Math.round(36 * budget.detail);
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
      const y = MathUtils.euclideanModulo(b * 3.2 + t * (0.03 + d * 0.04), 3.2) + 0.1;
      dummy.position.set((a - 0.5) * 5 + Math.sin(t * 0.2 + d * 6) * 0.15, y, (c - 0.5) * 3 - 0.5);
      // Fade in and out at the ends of the drift by shrinking.
      const edge = Math.min(1, y / 0.4, (3.3 - y) / 0.4);
      dummy.scale.setScalar((0.012 + d * 0.016) * Math.max(0, edge));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  if (!count) return null;
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} raycast={noRay}>
      <sphereGeometry args={[1, 6, 4]} />
      <meshBasicMaterial color={spec.accent} transparent opacity={0.5} toneMapped={false} />
    </instancedMesh>
  );
}
