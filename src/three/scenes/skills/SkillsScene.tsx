import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { BufferGeometry, Color, Float32BufferAttribute, MathUtils, Object3D, ShaderMaterial, Vector3, type Group, type InstancedMesh, type Mesh, type MeshBasicMaterial } from "three";
import { skills } from "../../../data/content";
import { skillKey } from "../../../utils/skillEvidence";
import { useBudget, usePalette, useReducedMotion, useSlot, useThemeSpec } from "../../context";
import { Label } from "../../objects/Label";
import type { LabelOptions } from "../../objects/labelTexture";
import { onStage, setCursor } from "../../interaction";
import { store } from "../../../state/store";
import { useUi } from "../../../hooks/useStore";
import { edgeFragment, edgeVertex } from "./edgeShader";

// ---------------------------------------------------------------------------
// Layout (static, built once from the content data)
// ---------------------------------------------------------------------------

/** Centre of the constellation, relative to the station origin. */
const CENTER: [number, number, number] = [0, 1.6, -0.4];

// Group hubs on a loose, tilted ellipsoid around the centre (by group id).
const HUBS: Record<string, [number, number, number]> = {
  software: [-1.85, 0.85, -0.45],
  ai: [0.2, 1.2, -1.05],
  infra: [1.95, 0.72, -0.55],
  creative: [-1.95, -0.6, 0.45],
  musictech: [1.85, -0.72, 0.55],
  theatre: [0.7, -1.02, -1.3],
  people: [-0.3, -0.2, 1.2],
};
const FALLBACK_HUBS: [number, number, number][] = [
  [0, 0.4, 1.4],
  [-1.2, 1.3, 0.8],
  [1.2, -1.2, 0.9],
];

const NODE_R = 0.052;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

interface SkillNode {
  key: string;
  name: string;
  group: number;
  pos: Vector3;
}
interface GroupDef {
  id: string;
  name: string;
  hub: Vector3;
  radius: number;
}

function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const GROUPS: GroupDef[] = [];
const NODES: SkillNode[] = [];
const KEY_INDEX = new Map<string, number>();

skills.forEach((g, gi) => {
  const h = HUBS[g.id] ?? FALLBACK_HUBS[gi % FALLBACK_HUBS.length];
  const hub = new Vector3(...h);
  const n = g.items.length;
  const radius = 0.3 + 0.028 * n;
  GROUPS.push({ id: g.id, name: g.group, hub, radius });
  g.items.forEach((item, i) => {
    // Golden-spiral points on a sphere, with a little seeded jitter so
    // clusters look gathered rather than machined.
    const y = n === 1 ? 0 : 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = i * GOLDEN + gi * 0.9;
    const jitter = 0.82 + hash(gi * 31 + i) * 0.3;
    const pos = new Vector3(Math.cos(a) * r, y * 0.85, Math.sin(a) * r).multiplyScalar(radius * jitter).add(hub);
    const key = skillKey(g.id, item);
    KEY_INDEX.set(key, NODES.length);
    NODES.push({ key, name: item, group: gi, pos });
  });
});

/** Edge list: hub spokes, a ring through each group's skills, and hub-to-hub links. */
function buildEdges() {
  const pos: number[] = [];
  const grp: number[] = [];
  const kind: number[] = [];
  const push = (a: Vector3, b: Vector3, g: number, k: number) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
    grp.push(g, g);
    kind.push(k, k);
  };
  GROUPS.forEach((g, gi) => {
    const members = NODES.filter((n) => n.group === gi);
    members.forEach((m, i) => {
      push(g.hub, m.pos, gi, 0);
      if (members.length > 1 && (i < members.length - 1 || members.length > 2)) push(m.pos, members[(i + 1) % members.length].pos, gi, 1);
    });
    // A couple of chords so larger groups read as a web, not a loop.
    if (members.length > 5) {
      push(members[0].pos, members[Math.floor(members.length / 2)].pos, gi, 1);
      push(members[1].pos, members[members.length - 2].pos, gi, 1);
    }
  });
  // Hub ring plus a few cross links.
  for (let i = 0; i < GROUPS.length; i++) push(GROUPS[i].hub, GROUPS[(i + 1) % GROUPS.length].hub, -1, 2);
  for (let i = 0; i < GROUPS.length; i += 2) push(GROUPS[i].hub, GROUPS[(i + 3) % GROUPS.length].hub, -1, 2);
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setAttribute("aGroup", new Float32BufferAttribute(grp, 1));
  geo.setAttribute("aKind", new Float32BufferAttribute(kind, 1));
  geo.computeBoundingSphere();
  return geo;
}

const GROUP_LABEL: LabelOptions = { size: 46, font: '500 {size}px ui-monospace, "SF Mono", Menlo, monospace', padding: 6 };
const SKILL_LABEL: LabelOptions = { size: 60, font: '600 {size}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif', padding: 10 };

// Frame scratch (no allocations in useFrame).
const dummy = new Object3D();
const tmpColor = new Color();

// ---------------------------------------------------------------------------

/** Skills: a slowly turning constellation, one cluster per skill group. */
export default function SkillsScene() {
  const reduced = useReducedMotion();
  const slot = useSlot();
  const spin = useRef<Group>(null);
  const speed = useRef(1);

  useFrame((_, dt) => {
    if (!slot.current.visible || !spin.current) return;
    const selected = store.get().skill !== null;
    speed.current = MathUtils.damp(speed.current, selected || reduced ? 0 : 1, 3, dt);
    if (reduced) speed.current = 0;
    spin.current.rotation.y += dt * 0.07 * speed.current;
    // Keep counter-rotated children (labels) facing the camera.
    const ry = spin.current.rotation.y;
    const kids = spin.current.children;
    for (let i = 0; i < kids.length; i++) if (kids[i].userData.billboard) kids[i].rotation.y = -ry;
  });

  return (
    <group position={CENTER}>
      <group rotation-x={0.08}>
        <group ref={spin}>
          <Edges />
          <SkillNodes />
          <Hubs />
          {GROUPS.map((g) => (
            <group key={g.id} position={g.hub} userData={{ billboard: true }}>
              <GroupLabel group={g} index={GROUPS.indexOf(g)} />
            </group>
          ))}
          <SelectedLabel />
        </group>
      </group>
      <FloorMark />
    </group>
  );
}

function Edges() {
  const palette = usePalette();
  const slot = useSlot();
  const geometry = useMemo(buildEdges, []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: edgeVertex,
        fragmentShader: edgeFragment,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        uniforms: {
          uSelGroup: { value: -2 },
          uSel: { value: 0 },
          uInk: { value: new Color() },
          uAccent: { value: new Color() },
        },
      }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame((_, dt) => {
    if (!slot.current.visible) return;
    const key = store.get().skill;
    const idx = key ? KEY_INDEX.get(key) : undefined;
    const u = material.uniforms;
    if (idx !== undefined) u.uSelGroup.value = NODES[idx].group;
    u.uSel.value = MathUtils.damp(u.uSel.value, idx !== undefined ? 1 : 0, 6, dt);
    u.uInk.value.copy(palette.ink);
    u.uAccent.value.copy(palette.accent);
  });

  return <lineSegments geometry={geometry} material={material} raycast={() => null} />;
}

function SkillNodes() {
  const palette = usePalette();
  const slot = useSlot();
  const mesh = useRef<InstancedMesh>(null);
  const hovered = useRef(-1);
  const count = NODES.length;
  // Per-instance animated state: selection, hover, group focus, dim.
  const state = useMemo(() => ({ sel: new Float32Array(count), hov: new Float32Array(count), dim: new Float32Array(count), grp: new Float32Array(count) }), [count]);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    for (let i = 0; i < count; i++) {
      dummy.position.copy(NODES[i].pos);
      dummy.scale.setScalar(NODE_R);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, tmpColor.setRGB(1, 1, 1));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    // Bounds for raycasting, padded for the selected scale-up.
    m.computeBoundingSphere();
    if (m.boundingSphere) m.boundingSphere.radius += 0.2;
  }, [count]);

  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m || !slot.current.visible) return;
    const key = store.get().skill;
    const selIdx = key ? (KEY_INDEX.get(key) ?? -1) : -1;
    const selGroup = selIdx >= 0 ? NODES[selIdx].group : -1;
    for (let i = 0; i < count; i++) {
      const n = NODES[i];
      state.sel[i] = MathUtils.damp(state.sel[i], i === selIdx ? 1 : 0, 7, dt);
      state.hov[i] = MathUtils.damp(state.hov[i], i === hovered.current ? 1 : 0, 10, dt);
      state.grp[i] = MathUtils.damp(state.grp[i], selGroup >= 0 && n.group === selGroup ? 1 : 0, 6, dt);
      state.dim[i] = MathUtils.damp(state.dim[i], selGroup >= 0 && n.group !== selGroup ? 1 : 0, 6, dt);
      const s = NODE_R * (1 + state.sel[i] * 0.9 + state.hov[i] * 0.4 + state.grp[i] * 0.15 - state.dim[i] * 0.2);
      dummy.position.copy(n.pos);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      // ink -> accent for the selected skill (and partly its group), towards bg when dimmed.
      tmpColor.copy(palette.ink).lerp(palette.accent, Math.min(1, state.sel[i] + state.grp[i] * 0.35 + state.hov[i] * 0.5));
      tmpColor.lerp(palette.bg, state.dim[i] * 0.62);
      m.setColorAt(i, tmpColor);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  const move = (e: ThreeEvent<PointerEvent>) => {
    if (!onStage(e) || e.instanceId === undefined) {
      if (hovered.current !== -1) {
        hovered.current = -1;
        setCursor(false);
      }
      return;
    }
    e.stopPropagation();
    if (hovered.current !== e.instanceId) {
      hovered.current = e.instanceId;
      setCursor(true);
    }
  };
  const out = () => {
    hovered.current = -1;
    setCursor(false);
  };
  const click = (e: ThreeEvent<MouseEvent>) => {
    if (!onStage(e) || e.instanceId === undefined) return;
    e.stopPropagation();
    const k = NODES[e.instanceId]?.key;
    if (!k) return;
    store.set({ skill: store.get().skill === k ? null : k });
  };

  return (
    <>
      <instancedMesh ref={mesh} args={[undefined, undefined, count]} onPointerMove={move} onPointerOut={out} onClick={click}>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial roughness={0.45} metalness={0.1} />
      </instancedMesh>
      <Glow />
    </>
  );
}

/** Soft halo around the selected skill (two camera-facing-ish shells). */
function Glow() {
  const palette = usePalette();
  const slot = useSlot();
  const spec = useThemeSpec();
  const reduced = useReducedMotion();
  const group = useRef<Group>(null);
  const inner = useRef<Mesh>(null);
  const outer = useRef<Mesh>(null);
  const amt = useRef(0);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g || !slot.current.visible) return;
    const key = store.get().skill;
    const idx = key ? KEY_INDEX.get(key) : undefined;
    if (idx !== undefined) g.position.copy(NODES[idx].pos);
    amt.current = MathUtils.damp(amt.current, idx !== undefined ? 1 : 0, 6, dt);
    g.visible = amt.current > 0.01;
    const pulse = reduced ? 1 : 1 + Math.sin(state.clock.elapsedTime * 2.2) * 0.04;
    g.scale.setScalar(amt.current * pulse);
    if (inner.current) (inner.current.material as MeshBasicMaterial).color.copy(palette.accent);
    if (outer.current) (outer.current.material as MeshBasicMaterial).color.copy(palette.accent);
  });

  return (
    <group ref={group} visible={false}>
      <mesh ref={inner} raycast={() => null}>
        <sphereGeometry args={[NODE_R * 2.4, 20, 14]} />
        <meshBasicMaterial color={spec.accent} transparent opacity={0.22} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={outer} raycast={() => null}>
        <sphereGeometry args={[NODE_R * 4.2, 20, 14]} />
        <meshBasicMaterial color={spec.accent} transparent opacity={0.08} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Small hub markers: a ring and a dot at each group centre. */
function Hubs() {
  const spec = useThemeSpec();
  const budget = useBudget();
  return (
    <>
      {GROUPS.map((g) => (
        <group key={g.id} position={g.hub}>
          <mesh raycast={() => null} castShadow={false}>
            <octahedronGeometry args={[0.045, 0]} />
            <meshStandardMaterial color={spec.frame} roughness={spec.frameRough} metalness={0.5} />
          </mesh>
          <mesh rotation-x={Math.PI / 2} raycast={() => null}>
            <torusGeometry args={[0.085, 0.004, 6, Math.max(32, budget.segments * 2)]} />
            <meshBasicMaterial color={spec.accent} transparent opacity={0.55} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function GroupLabel({ group, index }: { group: GroupDef; index: number }) {
  const spec = useThemeSpec();
  const slot = useSlot();
  const label = useRef<Mesh>(null);
  const op = useRef(0.62);

  useFrame((_, dt) => {
    if (!slot.current.visible || !label.current) return;
    const key = store.get().skill;
    const idx = key ? KEY_INDEX.get(key) : undefined;
    const target = idx === undefined ? 0.62 : NODES[idx].group === index ? 0.95 : 0.22;
    op.current = MathUtils.damp(op.current, target, 6, dt);
    (label.current.material as MeshBasicMaterial).opacity = op.current;
  });

  return (
    <Label
      ref={label}
      text={group.name}
      height={0.085}
      color={spec.ink}
      opacity={0.62}
      options={GROUP_LABEL}
      position={[0, group.radius + 0.16, 0]}
      raycast={() => null}
    />
  );
}

/** The selected skill's name, beside its node, facing the camera. */
function SelectedLabel() {
  const spec = useThemeSpec();
  const key = useUi((s) => s.skill);
  const idx = key ? KEY_INDEX.get(key) : undefined;
  if (idx === undefined) return null;
  const n = NODES[idx];
  return (
    <group position={n.pos} userData={{ billboard: true }}>
      <Label text={n.name} height={0.13} color={spec.ink} anchorX="left" options={SKILL_LABEL} position={[0.14, 0.05, 0.02]} raycast={() => null} renderOrder={2} />
    </group>
  );
}

/** A faint elliptical mark on the floor under the constellation. */
function FloorMark() {
  const spec = useThemeSpec();
  return (
    <group position={[0, -CENTER[1] + 0.004, 0]} rotation-x={-Math.PI / 2} scale={[1, 0.62, 1]}>
      <mesh raycast={() => null}>
        <ringGeometry args={[2.3, 2.312, 128]} />
        <meshBasicMaterial color={spec.grid} transparent opacity={0.55} depthWrite={false} />
      </mesh>
      <mesh raycast={() => null}>
        <ringGeometry args={[1.2, 1.208, 96]} />
        <meshBasicMaterial color={spec.grid} transparent opacity={0.3} depthWrite={false} />
      </mesh>
    </group>
  );
}
