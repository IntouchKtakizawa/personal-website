import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { CatmullRomCurve3, InstancedMesh, MeshBasicMaterial, Object3D, Vector3, type Mesh } from "three";
import { achievements, education } from "../../../data/content";
import { Label } from "../../objects/Label";
import type { LabelOptions } from "../../objects/labelTexture";
import { useBudget, useReducedMotion, useSlot, useThemeSpec } from "../../context";
import { wrapWords } from "./wrap";

// Education: a spatial timeline. The dated entries (achievements, oldest
// nearest the camera) sit on small plinths along a gently curving floor
// rail that recedes into depth, ending at the current stage (accented) and,
// past a dashed stretch, the A Level subjects Kenta hopes to take.

const EYE = new Vector3(4.2, 2.2, 8.4); // camera mark for this station (stations.ts)

// Front-left (oldest) to back-right (the plan). Checked by projecting from
// the station's eye: node labels spread across the frame without overlapping.
const RAIL = new CatmullRomCurve3([
  new Vector3(-1.7, 0, 1.6),
  new Vector3(-1.0, 0, 0.8),
  new Vector3(-0.4, 0, -0.2),
  new Vector3(0.15, 0, -1.2),
  new Vector3(0.7, 0, -2.1),
  new Vector3(1.3, 0, -2.8),
]);

interface Entry {
  key: string;
  lines: string[];
  kind: "past" | "current" | "planned";
}

function buildEntries(): Entry[] {
  // Oldest first; stable for entries in the same year.
  const dated = achievements
    .map((a, i) => ({ a, i }))
    .sort((x, y) => parseInt(x.a.when, 10) - parseInt(y.a.when, 10) || y.i - x.i)
    .map(({ a }) => {
      const [head, ...rest] = a.title.split(" — ");
      return { key: a.title + a.when, lines: [...wrapWords(head, 28), ...wrapWords(rest.join(" — "), 28), a.when], kind: "past" as const };
    });
  const hopes = education.aLevelHopes.join(", ");
  return [
    ...dated,
    { key: "now", lines: ["Now", education.stage], kind: "current" },
    { key: "next", lines: ["Hoping: A Level", ...wrapWords(hopes, 22)], kind: "planned" },
  ];
}

const ENTRIES = buildEntries();
const N = ENTRIES.length;
const uAt = (i: number) => 0.05 + (i / (N - 1)) * 0.9;
const CURRENT = ENTRIES.findIndex((e) => e.kind === "current");
const U_CURRENT = uAt(CURRENT);
const NODE_U = ENTRIES.map((_, i) => uAt(i));

const tmp = new Vector3();

export default function EducationScene() {
  const spec = useThemeSpec();
  const budget = useBudget();

  const nodes = useMemo(
    () =>
      ENTRIES.map((e, i) => {
        const pos = RAIL.getPointAt(uAt(i));
        const faceY = Math.atan2(EYE.x - pos.x, EYE.z - pos.z);
        // Labels float on thin posts, alternating low/high so neighbours never overlap on screen.
        const lift = (i % 2 === 0 ? 0.25 : 1.0) + i * 0.02;
        return { e, pos, faceY, lift };
      }),
    [],
  );

  // Rail: a solid tube from the start to "now", dashes from "now" to the plan.
  const tube = useMemo(() => {
    const pts = RAIL.getSpacedPoints(64).filter((_, k) => k / 64 <= U_CURRENT + 0.001);
    return new CatmullRomCurve3(pts);
  }, []);

  const ringMats = useRef<(MeshBasicMaterial | null)[]>([]);

  return (
    <group>
      {/* the rail and its base strip */}
      <mesh position-y={0.025} raycast={() => null}>
        <tubeGeometry args={[tube, Math.max(24, budget.segments * 2), 0.016, 8, false]} />
        <meshStandardMaterial color={spec.frame} roughness={spec.frameRough} metalness={0.5} />
      </mesh>
      <Sleepers />
      <PlannedDashes />

      {nodes.map(({ e, pos, faceY, lift }, i) => {
        const current = e.kind === "current";
        const planned = e.kind === "planned";
        const h = current ? 0.42 : planned ? 0.3 : 0.24 + i * 0.03;
        return (
          <group key={e.key}>
            <group position={pos} rotation-y={faceY}>
              <RoundedBox args={[0.46, h, 0.46]} radius={0.03} smoothness={2} position-y={h / 2} castShadow={budget.shadows && current} receiveShadow={budget.shadows} raycast={() => null}>
                <meshStandardMaterial color={current ? spec.frame : spec.clay} roughness={0.72} metalness={current ? 0.2 : 0} transparent={planned} opacity={planned ? 0.5 : 1} />
              </RoundedBox>
              {/* lit top edge; brightens as the pulse passes */}
              <mesh position-y={h + 0.002} rotation-x={-Math.PI / 2} raycast={() => null}>
                <ringGeometry args={[0.13, current ? 0.16 : 0.145, 40]} />
                <meshBasicMaterial
                  ref={(m) => {
                    ringMats.current[i] = m;
                  }}
                  color={planned ? spec.amber : spec.accent}
                  transparent
                  opacity={current ? 1 : planned ? 0.45 : 0.35}
                  toneMapped={false}
                />
              </mesh>
              {/* label post */}
              <mesh position={[0, h + lift / 2, -0.02]} raycast={() => null}>
                <cylinderGeometry args={[0.006, 0.006, lift, 6]} />
                <meshStandardMaterial color={spec.frame} roughness={spec.frameRough} metalness={0.5} />
              </mesh>
              <EntryLabel entry={e} y={h + lift} />
            </group>
          </group>
        );
      })}

      <Pulse ringMats={ringMats} />
    </group>
  );
}

function EntryLabel({ entry, y }: { entry: Entry; y: number }) {
  const spec = useThemeSpec();
  const current = entry.kind === "current";
  const options = useMemo<LabelOptions>(() => ({ lines: entry.lines, size: 56 }), [entry]);
  const height = 0.095 * entry.lines.length + 0.06;
  return (
    <Label text={entry.key} options={options} height={height} color={current ? spec.accent : spec.ink} opacity={entry.kind === "planned" ? 0.62 : 1} position={[0, y + height / 2, 0]} raycast={() => null} />
  );
}

/** Instanced cross-ties under the solid part of the rail. */
function Sleepers() {
  const spec = useThemeSpec();
  const budget = useBudget();
  const count = Math.max(8, Math.round(34 * budget.detail));
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const d = new Object3D();
    const t = new Vector3();
    for (let i = 0; i < count; i++) {
      const u = (i / (count - 1)) * U_CURRENT;
      RAIL.getPointAt(u, d.position);
      RAIL.getTangentAt(u, t);
      d.position.y = 0.006;
      d.rotation.set(0, Math.atan2(t.x, t.z), 0);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [count]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} receiveShadow={budget.shadows} raycast={() => null}>
      <boxGeometry args={[0.16, 0.012, 0.03]} />
      <meshStandardMaterial color={spec.frame} roughness={0.85} />
    </instancedMesh>
  );
}

/** The not-yet-travelled stretch: amber dashes from "now" to the plan. */
function PlannedDashes() {
  const spec = useThemeSpec();
  const count = 10;
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const d = new Object3D();
    const t = new Vector3();
    const u0 = U_CURRENT + 0.015;
    const u1 = uAt(N - 1);
    for (let i = 0; i < count; i++) {
      const u = u0 + ((i + 0.5) / count) * (u1 - u0);
      RAIL.getPointAt(u, d.position);
      RAIL.getTangentAt(u, t);
      d.position.y = 0.02;
      d.rotation.set(0, Math.atan2(t.x, t.z), 0);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} raycast={() => null}>
      <boxGeometry args={[0.022, 0.016, 0.07]} />
      <meshBasicMaterial color={spec.amber} transparent opacity={0.55} toneMapped={false} />
    </instancedMesh>
  );
}

/** A light pulse running along the travelled rail, lighting each plinth as it passes. */
function Pulse({ ringMats }: { ringMats: RefObject<(MeshBasicMaterial | null)[]> }) {
  const spec = useThemeSpec();
  const reduced = useReducedMotion();
  const slot = useSlot();
  const core = useRef<Mesh>(null);
  const halo = useRef<Mesh>(null);
  const base = useMemo(() => ENTRIES.map((e) => (e.kind === "current" ? 1 : e.kind === "planned" ? 0.45 : 0.35)), []);

  useFrame((state) => {
    if (!slot.current.visible || reduced) return;
    const t = state.clock.elapsedTime;
    const u = ((t / 5.5) % 1) * U_CURRENT;
    RAIL.getPointAt(u, tmp);
    tmp.y = 0.05;
    core.current?.position.copy(tmp);
    halo.current?.position.copy(tmp);
    const mats = ringMats.current;
    for (let i = 0; i < NODE_U.length; i++) {
      const m = mats[i];
      if (!m) continue;
      const near = Math.max(0, 1 - Math.abs(NODE_U[i] - u) / 0.06);
      m.opacity = Math.min(1, base[i] + near * 0.65);
    }
  });

  useEffect(() => {
    // Restore resting opacities when motion is reduced.
    if (!reduced) return;
    ringMats.current.forEach((m, i) => m && (m.opacity = base[i]));
  }, [reduced, ringMats, base]);

  if (reduced) return null;
  return (
    <group>
      <mesh ref={core} raycast={() => null}>
        <sphereGeometry args={[0.035, 12, 8]} />
        <meshBasicMaterial color={spec.accent} toneMapped={false} />
      </mesh>
      <mesh ref={halo} raycast={() => null}>
        <sphereGeometry args={[0.09, 12, 8]} />
        <meshBasicMaterial color={spec.accent} transparent opacity={0.22} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
