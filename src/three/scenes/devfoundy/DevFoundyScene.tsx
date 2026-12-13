import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import {
  CatmullRomCurve3,
  Color,
  DoubleSide,
  LatheGeometry,
  MathUtils,
  ShaderMaterial,
  TubeGeometry,
  Vector2,
  Vector3,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
} from "three";
import { devfoundy as df } from "../../../data/copy";
import { projectById, shotOf } from "../../../components/projects/projectUtils";
import { useBudget, usePalette, useReducedMotion, useSlot, useThemeSpec } from "../../context";
import { useScreenTexture } from "../../objects/useScreenTexture";
import { Label } from "../../objects/Label";
import type { LabelOptions } from "../../objects/labelTexture";
import { onStage, setCursor } from "../../interaction";
import { store } from "../../../state/store";
import { flowFragment, flowVertex } from "./flowShader";

// Camera eye for this station (see cameras/stations.ts); nodes turn to face it.
const EYE_X = 1.8;
const EYE_Z = 10.5;
const TILE_ASPECT = 1.6;

// Hand-placed orbit: [x, z, screen height, width]. Front pair low and wide,
// back trio higher so every screen clears the hub label.
const LAYOUT: [number, number, number, number][] = [
  [-2.35, 0.35, 1.2, 1.05], // stagewrite
  [-1.55, -1.85, 1.85, 0.95], // foundycanvas
  [1.45, -1.95, 1.9, 0.95], // flashcards
  [2.45, 0.2, 1.25, 1.05], // foundyfit
  [0.05, -2.6, 2.55, 1.0], // academy
];

const HUB_LABEL: LabelOptions = { size: 72, font: '600 {size}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif', padding: 10 };
const NODE_LABEL: LabelOptions = { size: 52, font: '500 {size}px ui-monospace, "SF Mono", Menlo, monospace', padding: 6 };
const NOTE_LABEL: LabelOptions = { size: 44, font: '400 {size}px ui-monospace, "SF Mono", Menlo, monospace', padding: 6 };

interface NodeDef {
  id: string;
  label: string;
  note: string;
  src?: string;
  pos: Vector3; // screen centre (ring-local, before raise)
  port: Vector3; // floor port where the flow path lands
  yaw: number;
  width: number;
  phase: number;
}

function buildNodes(): NodeDef[] {
  return df.products.map((p, i) => {
    const [x, z, y, w] = LAYOUT[i % LAYOUT.length];
    const proj = projectById[p.id];
    const shot = proj ? shotOf(proj) : undefined;
    return {
      id: p.id,
      label: p.label,
      note: p.note,
      src: shot?.src,
      pos: new Vector3(x, y, z),
      port: new Vector3(x, 0.05, z),
      yaw: Math.atan2(EYE_X - x, EYE_Z - z),
      width: w,
      phase: i * 0.23,
    };
  });
}

/** Bevelled hub plinth profile (radius, height), revolved by LatheGeometry. */
const HUB_PROFILE = [
  [0, 0],
  [1.0, 0],
  [1.07, 0.03],
  [1.1, 0.1],
  [1.08, 0.18],
  [1.02, 0.225],
  [0.9, 0.24],
  [0.72, 0.245],
  [0, 0.245],
].map(([r, h]) => new Vector2(r, h));

/** DevFoundy: a hub with the products in orbit, joined by flow paths. */
export default function DevFoundyScene() {
  const nodes = useMemo(buildNodes, []);
  const reduced = useReducedMotion();
  const slot = useSlot();
  const ring = useRef<Group>(null);

  useFrame((state) => {
    if (!slot.current.visible || !ring.current) return;
    const t = reduced ? 0 : state.clock.elapsedTime;
    ring.current.rotation.y = Math.sin(t * 0.07) * 0.2;
  });

  return (
    <group>
      <Hub />
      <FloorRings />
      <group ref={ring}>
        {nodes.map((n) => (
          <FlowPath key={`path-${n.id}`} node={n} />
        ))}
        {nodes.map((n, i) => (
          <ProductNode key={n.id} node={n} index={i} ring={ring} />
        ))}
      </group>
    </group>
  );
}

function Hub() {
  const spec = useThemeSpec();
  const budget = useBudget();
  const reduced = useReducedMotion();
  const slot = useSlot();
  const orbit = useRef<Group>(null);
  const segs = Math.max(32, budget.segments * 2);
  const lathe = useMemo(() => new LatheGeometry(HUB_PROFILE, segs), [segs]);
  useEffect(() => () => lathe.dispose(), [lathe]);

  useFrame((state) => {
    if (!slot.current.visible || !orbit.current || reduced) return;
    const t = state.clock.elapsedTime;
    orbit.current.rotation.y = t * 0.25;
  });

  return (
    <group>
      <mesh geometry={lathe} castShadow={budget.shadows} receiveShadow={budget.shadows} raycast={() => null}>
        <meshStandardMaterial color={spec.clay} roughness={0.72} metalness={0.05} />
      </mesh>
      {/* Lit inlay ring on the top face. */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.247} raycast={() => null}>
        <ringGeometry args={[0.66, 0.68, segs]} />
        <meshBasicMaterial color={spec.accent} toneMapped={false} />
      </mesh>
      {/* Core: a small machined puck. */}
      <mesh position-y={0.31} castShadow={budget.shadows} raycast={() => null}>
        <cylinderGeometry args={[0.34, 0.37, 0.13, segs]} />
        <meshStandardMaterial color={spec.frame} roughness={spec.frameRough} metalness={0.55} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.377} raycast={() => null}>
        <circleGeometry args={[0.1, 24]} />
        <meshBasicMaterial color={spec.accent} toneMapped={false} />
      </mesh>
      {/* Two thin tilted orbits above the core. */}
      <group ref={orbit} position-y={0.52}>
        <mesh rotation={[Math.PI / 2 + 0.32, 0, 0]} raycast={() => null}>
          <torusGeometry args={[0.46, 0.006, 6, 72]} />
          <meshBasicMaterial color={spec.accent} transparent opacity={0.7} toneMapped={false} />
        </mesh>
        <mesh rotation={[Math.PI / 2 - 0.22, 0.4, 0]} raycast={() => null}>
          <torusGeometry args={[0.32, 0.005, 6, 64]} />
          <meshBasicMaterial color={spec.ink} transparent opacity={0.35} toneMapped={false} />
        </mesh>
      </group>
      <Label
        text="DevFoundy"
        height={0.26}
        color={spec.ink}
        options={HUB_LABEL}
        position={[0, 0.92, 0.1]}
        rotation-y={Math.atan2(EYE_X, EYE_Z)}
        raycast={() => null}
      />
    </group>
  );
}

/** Faint orbit lines on the floor, tying the products to the hub. */
function FloorRings() {
  const spec = useThemeSpec();
  return (
    <group position={[0, 0.004, -0.8]} rotation-x={-Math.PI / 2}>
      <mesh scale={[1, 0.72, 1]} raycast={() => null}>
        <ringGeometry args={[2.55, 2.565, 128]} />
        <meshBasicMaterial color={spec.grid} transparent opacity={0.7} side={DoubleSide} depthWrite={false} />
      </mesh>
      <mesh scale={[1, 0.72, 1]} raycast={() => null}>
        <ringGeometry args={[1.6, 1.61, 96]} />
        <meshBasicMaterial color={spec.grid} transparent opacity={0.4} side={DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

function FlowPath({ node }: { node: NodeDef }) {
  const palette = usePalette();
  const budget = useBudget();
  const reduced = useReducedMotion();
  const slot = useSlot();

  const geometry = useMemo(() => {
    const dir = new Vector3(node.port.x, 0, node.port.z).normalize();
    const start = new Vector3(dir.x * 0.5, 0.3, dir.z * 0.5);
    const mid = new Vector3().lerpVectors(start, node.port, 0.5);
    mid.y = 0.62;
    const nearEnd = new Vector3().lerpVectors(start, node.port, 0.85);
    nearEnd.y = 0.3;
    const curve = new CatmullRomCurve3([start, mid, nearEnd, node.port], false, "centripetal");
    return new TubeGeometry(curve, Math.max(32, budget.segments * 2), 0.014, 8, false);
  }, [node, budget.segments]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: flowVertex,
        fragmentShader: flowFragment,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        uniforms: {
          uTime: { value: 0 },
          uPhase: { value: node.phase },
          uActive: { value: 0 },
          uDim: { value: 0 },
          uBase: { value: new Color() },
          uAccent: { value: new Color() },
        },
      }),
    [node.phase],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame((state, dt) => {
    if (!slot.current.visible) return;
    const sel = store.get().dfProduct;
    const u = material.uniforms;
    u.uTime.value = reduced ? 0 : state.clock.elapsedTime;
    u.uActive.value = MathUtils.damp(u.uActive.value, sel === node.id ? 1 : 0, 6, dt);
    u.uDim.value = MathUtils.damp(u.uDim.value, sel && sel !== node.id ? 1 : 0, 6, dt);
    u.uBase.value.copy(palette.ink);
    u.uAccent.value.copy(palette.accent);
  });

  return <mesh geometry={geometry} material={material} raycast={() => null} />;
}

function ProductNode({ node, index, ring }: { node: NodeDef; index: number; ring: RefObject<Group | null> }) {
  const spec = useThemeSpec();
  const budget = useBudget();
  const reduced = useReducedMotion();
  const slot = useSlot();
  const tex = useScreenTexture(node.src);
  const pivot = useRef<Group>(null);
  const lift = useRef<Group>(null);
  const stem = useRef<Mesh>(null);
  const screenMat = useRef<MeshBasicMaterial>(null);
  const portMat = useRef<MeshBasicMaterial>(null);
  const active = useRef(0);
  const dim = useRef(0);
  const hover = useRef(0);
  const over = useRef(false);

  const w = node.width;
  const h = w / TILE_ASPECT;
  const depth = w * 0.04;
  const baseY = node.pos.y;

  useFrame((state, dt) => {
    if (!slot.current.visible) return;
    const sel = store.get().dfProduct;
    active.current = MathUtils.damp(active.current, sel === node.id ? 1 : 0, 6, dt);
    dim.current = MathUtils.damp(dim.current, sel && sel !== node.id ? 1 : 0, 6, dt);
    hover.current = MathUtils.damp(hover.current, over.current ? 1 : 0, 10, dt);
    const t = reduced ? 0 : state.clock.elapsedTime;

    const raise = active.current * 0.32 + hover.current * 0.06;
    if (lift.current) lift.current.position.y = baseY + raise + Math.sin(t * 0.55 + index * 1.3) * 0.05;
    if (pivot.current && ring.current) pivot.current.rotation.y = node.yaw - ring.current.rotation.y;
    if (stem.current && lift.current) {
      const top = lift.current.position.y - h / 2 - 0.02;
      stem.current.scale.y = Math.max(0.01, top - 0.05);
      stem.current.position.y = 0.05 + stem.current.scale.y / 2;
    }
    const s = 1 - dim.current * 0.45;
    if (screenMat.current?.map) screenMat.current.color.setScalar(s);
    if (portMat.current) portMat.current.opacity = 0.35 + active.current * 0.65 - dim.current * 0.15;
  });

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    if (!onStage(e)) return;
    e.stopPropagation();
    over.current = true;
    setCursor(true);
  };
  const onOut = () => {
    over.current = false;
    setCursor(false);
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (!onStage(e)) return;
    e.stopPropagation();
    const cur = store.get().dfProduct;
    store.set({ dfProduct: cur === node.id ? null : node.id });
  };

  return (
    <group position={[node.pos.x, 0, node.pos.z]}>
      {/* Floor port where the flow path lands. */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.006} raycast={() => null}>
        <ringGeometry args={[0.07, 0.12, 32]} />
        <meshBasicMaterial ref={portMat} color={spec.accent} transparent opacity={0.4} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.004} raycast={() => null}>
        <circleGeometry args={[0.2, 32]} />
        <meshStandardMaterial color={spec.frame} roughness={0.7} metalness={0.2} />
      </mesh>
      {/* Hairline stem from port to screen. */}
      <mesh ref={stem} raycast={() => null}>
        <cylinderGeometry args={[0.004, 0.004, 1, 6]} />
        <meshBasicMaterial color={spec.grid} transparent opacity={0.9} toneMapped={false} />
      </mesh>
      <group ref={lift} position-y={baseY}>
        <group ref={pivot} rotation-y={node.yaw}>
          <group rotation-x={-0.1}>
            <RoundedBox
              args={[w + w * 0.05, h + w * 0.05, depth]}
              radius={w * 0.02}
              smoothness={budget.segments > 24 ? 4 : 2}
              position-z={-depth / 2}
              castShadow={budget.shadows}
              onPointerOver={onOver}
              onPointerOut={onOut}
              onClick={onClick}
            >
              <meshStandardMaterial color={spec.frame} roughness={spec.frameRough} metalness={0.55} />
            </RoundedBox>
            <mesh position-z={0.002} onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
              <planeGeometry args={[w, h]} />
              <meshBasicMaterial key={tex ? "map" : "blank"} ref={screenMat} map={tex} color={tex ? "#ffffff" : spec.clay} toneMapped={false} />
            </mesh>
            {!tex && (
              <Label text={node.label} height={h * 0.16} color={spec.ink} options={NODE_LABEL} position={[0, 0, 0.004]} raycast={() => null} />
            )}
            {/* Status bar along the bottom edge: lit when selected. */}
            <ActiveBar width={w} y={-h / 2 - w * 0.012} active={active} />
            <Label
              text={node.label}
              height={w * 0.07}
              color={spec.ink}
              opacity={0.88}
              anchorX="left"
              options={NODE_LABEL}
              position={[-w / 2, -h / 2 - w * 0.085, 0.01]}
              raycast={() => null}
            />
            <Label
              text={node.note}
              height={w * 0.055}
              color={spec.ink}
              opacity={0.5}
              anchorX="left"
              options={NOTE_LABEL}
              position={[-w / 2, -h / 2 - w * 0.15, 0.01]}
              raycast={() => null}
            />
          </group>
        </group>
      </group>
    </group>
  );
}

function ActiveBar({ width, y, active }: { width: number; y: number; active: RefObject<number> }) {
  const spec = useThemeSpec();
  const slot = useSlot();
  const bar = useRef<Mesh>(null);
  useFrame(() => {
    if (!slot.current.visible || !bar.current) return;
    const a = active.current ?? 0;
    bar.current.scale.x = 0.12 + a * 0.88;
    bar.current.position.x = width * 0.5 - (width * bar.current.scale.x) / 2;
  });
  return (
    <mesh ref={bar} position={[0, y, 0.004]} raycast={() => null}>
      <planeGeometry args={[width, width * 0.007]} />
      <meshBasicMaterial color={spec.accent} toneMapped={false} />
    </mesh>
  );
}
