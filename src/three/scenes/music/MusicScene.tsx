import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame, type ThreeElements, type ThreeEvent } from "@react-three/fiber";
import {
  CanvasTexture,
  Color,
  ExtrudeGeometry,
  InstancedMesh,
  LatheGeometry,
  MathUtils,
  Object3D,
  Shape,
  SRGBColorSpace,
  Vector2,
  type Group,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
} from "three";
import { useBudget, useReducedMotion, useSlot, useThemeSpec } from "../../context";
import { onStage, setCursor } from "../../interaction";
import { store } from "../../../state/store";
import { useUi } from "../../../hooks/useStore";
import { closeAudio, playDrum, playPad, suspendAudio, type DrumPart } from "./synth";

const CREAM = new Color("#f3efe6");
const CHARCOAL = new Color("#1c1a16");
const tmpColor = new Color();

/** Recent hits (0..1+), read by the waveform so it swells when something is played. */
const meter = { energy: 0 };

const mix = (a: string, b: string | Color, t: number) => "#" + new Color(a).lerp(typeof b === "string" ? new Color(b) : b, t).getHexString();

// ---------------------------------------------------------------------------
// Selectable item: hover, click-to-select and an eased rose glow on every
// material registered inside it.

interface GlowApi {
  reg: (m: MeshStandardMaterial | null) => void;
  pulse: () => void;
}
const GlowCtx = createContext<GlowApi>({ reg: () => {}, pulse: () => {} });

function Item({
  id,
  children,
  ring,
  ...props
}: { id: string; children: ReactNode; ring: [number, number, number, number] } & Omit<ThreeElements["group"], "id">) {
  const spec = useThemeSpec();
  const reduced = useReducedMotion();
  const slot = useSlot();
  const selected = useUi((s) => s.musicObject) === id;
  const [hover, setHover] = useState(false);
  const mats = useRef<MeshStandardMaterial[]>([]);
  const state = useRef({ glow: 0, hit: 0, selected, hover });
  state.current.selected = selected;
  state.current.hover = hover;
  const ringMat = useRef<MeshBasicMaterial>(null);

  const api = useMemo<GlowApi>(
    () => ({
      reg: (m) => {
        if (m && !mats.current.includes(m)) mats.current.push(m);
      },
      pulse: () => {
        state.current.hit = 1;
      },
    }),
    [],
  );

  useFrame((_, dt) => {
    if (!slot.current.visible) return;
    const s = state.current;
    const target = s.selected ? 0.42 : s.hover ? 0.16 : 0;
    s.glow = reduced ? target : MathUtils.damp(s.glow, target, 8, dt);
    s.hit = reduced ? 0 : Math.max(0, s.hit - dt * 4);
    const v = s.glow + s.hit * 0.6;
    const list = mats.current;
    for (let i = 0; i < list.length; i++) list[i].emissiveIntensity = v;
    if (ringMat.current) ringMat.current.opacity = Math.min(1, s.glow * 2.2);
  });

  useEffect(() => () => setCursor(false), []);

  const [rx, ry, rz, rr] = ring;
  return (
    <GlowCtx.Provider value={api}>
      <group
        {...props}
        onPointerOver={(e) => {
          if (!onStage(e)) return;
          e.stopPropagation();
          setHover(true);
          setCursor(true);
        }}
        onPointerOut={() => {
          setHover(false);
          setCursor(false);
        }}
        onClick={(e) => {
          if (!onStage(e)) return;
          e.stopPropagation();
          store.set({ musicObject: id });
        }}
      >
        {children}
      </group>
      <mesh position={[rx, ry, rz]} rotation-x={-Math.PI / 2} raycast={() => null}>
        <ringGeometry args={[rr, rr + 0.025, 64]} />
        <meshBasicMaterial ref={ringMat} color={spec.rose} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
    </GlowCtx.Provider>
  );
}

/** Standard clay/hardware material that takes part in the item's glow. */
function Mat({ color, rough = 0.7, metal = 0 }: { color: string; rough?: number; metal?: number }) {
  const { reg } = useContext(GlowCtx);
  const spec = useThemeSpec();
  return <meshStandardMaterial ref={reg} color={color} roughness={rough} metalness={metal} emissive={spec.rose} emissiveIntensity={0} />;
}

// ---------------------------------------------------------------------------
// Electric guitar on an A-frame stand.

function guitarBody() {
  const s = new Shape();
  const pts: [number, number][] = [
    [0.15, -0.225],
    [0.195, -0.12],
    [0.16, -0.01],
    [0.14, 0.05],
    [0.175, 0.15],
    [0.15, 0.225],
    [0.1, 0.17],
    [0.045, 0.125],
    [-0.045, 0.125],
    [-0.085, 0.14],
    [-0.13, 0.19],
    [-0.16, 0.12],
    [-0.145, 0.04],
    [-0.165, -0.04],
    [-0.195, -0.13],
    [-0.15, -0.225],
    [0, -0.245],
  ];
  s.moveTo(0, -0.245);
  s.splineThru(pts.map(([x, y]) => new Vector2(x, y)));
  const g = new ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 4, curveSegments: 48 });
  g.translate(0, 0, -0.0225);
  return g;
}

function Guitar() {
  const spec = useThemeSpec();
  const budget = useBudget();
  const body = useMemo(guitarBody, []);
  useEffect(() => () => body.dispose(), [body]);
  const lacquer = mix(spec.clay, spec.rose, 0.32);
  const wood = mix(spec.clay, CHARCOAL, 0.45);
  const metal = spec.frame;
  return (
    <group>
      {/* Stand: tripod legs, rear post with a neck yoke, front cradle. */}
      {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((a, i) => (
        <mesh key={i} position={[Math.sin(a) * 0.14, 0.02, -0.2 + Math.cos(a) * 0.14]} rotation={[0, a - Math.PI / 2, Math.PI / 2 - 0.12]} raycast={() => null}>
          <cylinderGeometry args={[0.008, 0.008, 0.3, 8]} />
          <meshStandardMaterial color={metal} roughness={0.35} metalness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 0.5, -0.2]} raycast={() => null}>
        <cylinderGeometry args={[0.01, 0.012, 1.0, 10]} />
        <meshStandardMaterial color={metal} roughness={0.35} metalness={0.6} />
      </mesh>
      <mesh position={[0, 1.0, -0.19]} rotation-x={Math.PI / 2} raycast={() => null}>
        <torusGeometry args={[0.035, 0.007, 6, 16, Math.PI]} />
        <meshStandardMaterial color={metal} roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.2, -0.02]} rotation-z={Math.PI / 2} raycast={() => null}>
        <cylinderGeometry args={[0.012, 0.012, 0.36, 8]} />
        <meshStandardMaterial color={metal} roughness={0.35} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0.12, -0.11]} rotation-x={0.95} raycast={() => null}>
        <cylinderGeometry args={[0.009, 0.009, 0.24, 8]} />
        <meshStandardMaterial color={metal} roughness={0.35} metalness={0.6} />
      </mesh>

      {/* The guitar, leaning back into the yoke. */}
      <group position={[0, 0.2, 0.01]} rotation-x={-0.19}>
        <mesh geometry={body} position-y={0.245} castShadow={budget.shadows}>
          <Mat color={lacquer} rough={0.32} metal={0.08} />
        </mesh>
        {/* Pickguard plate, pickups, bridge and knobs. */}
        <mesh position={[0.03, 0.2, 0.036]}>
          <boxGeometry args={[0.2, 0.2, 0.004]} />
          <Mat color={mix(spec.clay, CREAM, 0.55)} rough={0.5} />
        </mesh>
        {[0.27, 0.16].map((y) => (
          <mesh key={y} position={[0, y, 0.04]} raycast={() => null}>
            <boxGeometry args={[0.075, 0.028, 0.008]} />
            <meshStandardMaterial color={spec.frame} roughness={0.4} metalness={0.5} />
          </mesh>
        ))}
        <mesh position={[0, 0.09, 0.042]} raycast={() => null}>
          <boxGeometry args={[0.085, 0.022, 0.012]} />
          <meshStandardMaterial color={metal} roughness={0.25} metalness={0.8} />
        </mesh>
        {[
          [0.11, 0.08],
          [0.135, 0.03],
        ].map(([x, y]) => (
          <mesh key={x} position={[x, y, 0.045]} rotation-x={Math.PI / 2} raycast={() => null}>
            <cylinderGeometry args={[0.013, 0.013, 0.016, 12]} />
            <meshStandardMaterial color={spec.frame} roughness={0.3} metalness={0.7} />
          </mesh>
        ))}
        {/* Neck, fretboard, frets, headstock and tuners. */}
        <mesh position={[0, 0.79, 0.006]}>
          <boxGeometry args={[0.052, 0.82, 0.026]} />
          <Mat color={wood} rough={0.6} />
        </mesh>
        <mesh position={[0, 0.79, 0.021]} raycast={() => null}>
          <boxGeometry args={[0.05, 0.8, 0.006]} />
          <meshStandardMaterial color={mix(spec.frame, CHARCOAL, 0.6)} roughness={0.8} />
        </mesh>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} position={[0, 1.2 - 1.11 * (1 - Math.pow(0.944, i + 1)), 0.025]} raycast={() => null}>
            <boxGeometry args={[0.05, 0.003, 0.003]} />
            <meshStandardMaterial color={metal} roughness={0.3} metalness={0.8} />
          </mesh>
        ))}
        <mesh position={[0.012, 1.29, 0]} rotation-z={-0.08}>
          <boxGeometry args={[0.075, 0.2, 0.018]} />
          <Mat color={lacquer} rough={0.32} metal={0.08} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[0.05, 1.215 + i * 0.028, 0.0]} rotation-z={Math.PI / 2} raycast={() => null}>
            <cylinderGeometry args={[0.006, 0.006, 0.03, 6]} />
            <meshStandardMaterial color={metal} roughness={0.25} metalness={0.8} />
          </mesh>
        ))}
        {/* Strings. */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[(i - 2.5) * 0.0075, 0.645, 0.03]} raycast={() => null}>
            <boxGeometry args={[0.0016, 1.11, 0.0016]} />
            <meshStandardMaterial color={metal} roughness={0.2} metalness={0.9} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Compact drum kit: kick, snare, hi-hat, one rack tom, a crash.

function cymbalGeometry(r: number, segments: number) {
  return new LatheGeometry(
    [
      [0, 0.018],
      [0.02, 0.018],
      [0.03, 0.01],
      [r * 0.6, 0.004],
      [r, -0.006],
      [r, -0.009],
      [r * 0.6, 0.0],
      [0.03, 0.006],
      [0, 0.012],
    ].map(([x, y]) => new Vector2(x, y)),
    segments,
  );
}

function Drum({ r, h, part, shell, head, rim }: { r: number; h: number; part: DrumPart; shell: string; head: string; rim: string }) {
  const { pulse } = useContext(GlowCtx);
  const hit = (e: ThreeEvent<MouseEvent>) => {
    if (!onStage(e)) return;
    pulse();
    meter.energy = Math.min(1.5, meter.energy + 0.8);
    if (store.get().soundOn) playDrum(part);
  };
  return (
    <group>
      <mesh onClick={hit}>
        <cylinderGeometry args={[r, r, h, 32, 1, true]} />
        <Mat color={shell} rough={0.38} metal={0.1} />
      </mesh>
      <mesh position-y={h / 2} rotation-x={-Math.PI / 2} onClick={hit}>
        <circleGeometry args={[r * 0.985, 32]} />
        <Mat color={head} rough={0.85} />
      </mesh>
      <mesh position-y={-h / 2} rotation-x={Math.PI / 2} raycast={() => null}>
        <circleGeometry args={[r * 0.985, 32]} />
        <meshStandardMaterial color={head} roughness={0.85} />
      </mesh>
      {[h / 2, -h / 2].map((y) => (
        <mesh key={y} position-y={y} rotation-x={Math.PI / 2} raycast={() => null}>
          <torusGeometry args={[r, 0.011, 8, 40]} />
          <meshStandardMaterial color={rim} roughness={0.25} metalness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

function Stand({ height, x = 0, z = 0, color }: { height: number; x?: number; z?: number; color: string }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={height / 2} raycast={() => null}>
        <cylinderGeometry args={[0.009, 0.011, height, 8]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.7} />
      </mesh>
      {[0, 2.09, 4.19].map((a) => (
        <mesh key={a} position={[Math.sin(a) * 0.09, 0.065, Math.cos(a) * 0.09]} rotation={[0, a - Math.PI / 2, 0.9]} raycast={() => null}>
          <cylinderGeometry args={[0.006, 0.006, 0.22, 6]} />
          <meshStandardMaterial color={color} roughness={0.3} metalness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function Drums() {
  const spec = useThemeSpec();
  const budget = useBudget();
  const { pulse } = useContext(GlowCtx);
  const seg = Math.max(24, budget.segments);
  const cymbals = useMemo(() => ({ hat: cymbalGeometry(0.16, seg), crash: cymbalGeometry(0.22, seg) }), [seg]);
  useEffect(() => () => Object.values(cymbals).forEach((g) => g.dispose()), [cymbals]);
  const shell = mix(spec.clay, spec.rose, 0.28);
  const head = mix(spec.clay, CREAM, 0.62);
  const rim = spec.frame;
  const brass = mix(spec.clay, spec.amber, 0.38);
  const hat = (e: ThreeEvent<MouseEvent>) => {
    if (!onStage(e)) return;
    pulse();
    meter.energy = Math.min(1.5, meter.energy + 0.5);
    if (store.get().soundOn) playDrum("hat");
  };
  return (
    <group>
      {/* Kick on its side, facing the audience. */}
      <group position={[0, 0.3, 0]} rotation-x={Math.PI / 2}>
        <Drum r={0.28} h={0.32} part="kick" shell={shell} head={head} rim={rim} />
      </group>
      {[-0.2, 0.2].map((x) => (
        <mesh key={x} position={[x, 0.06, 0.12]} rotation-z={x > 0 ? -0.5 : 0.5} raycast={() => null}>
          <cylinderGeometry args={[0.007, 0.007, 0.14, 6]} />
          <meshStandardMaterial color={rim} roughness={0.3} metalness={0.7} />
        </mesh>
      ))}
      {/* Rack tom on the kick. */}
      <mesh position={[0.02, 0.66, -0.04]} raycast={() => null}>
        <cylinderGeometry args={[0.012, 0.012, 0.16, 8]} />
        <meshStandardMaterial color={rim} roughness={0.3} metalness={0.7} />
      </mesh>
      <group position={[0.06, 0.8, -0.05]} rotation={[-0.32, 0, -0.12]}>
        <Drum r={0.14} h={0.14} part="tom" shell={shell} head={head} rim={rim} />
      </group>
      {/* Snare on a stand. */}
      <Stand height={0.56} x={-0.48} z={-0.22} color={rim} />
      <group position={[-0.48, 0.62, -0.22]} rotation-x={-0.08}>
        <Drum r={0.17} h={0.1} part="snare" shell={shell} head={head} rim={rim} />
      </group>
      {/* Hi-hat. */}
      <Stand height={0.98} x={-0.86} z={-0.12} color={rim} />
      <mesh geometry={cymbals.hat} position={[-0.86, 0.94, -0.12]} rotation-x={Math.PI} onClick={hat}>
        <Mat color={brass} rough={0.32} metal={0.65} />
      </mesh>
      <mesh geometry={cymbals.hat} position={[-0.86, 0.975, -0.12]} onClick={hat}>
        <Mat color={brass} rough={0.32} metal={0.65} />
      </mesh>
      {/* Crash on a stand behind the tom. */}
      <Stand height={1.22} x={0.52} z={-0.32} color={rim} />
      <mesh geometry={cymbals.crash} position={[0.52, 1.24, -0.32]} rotation={[0.28, 0, -0.18]} onClick={hat}>
        <Mat color={brass} rough={0.32} metal={0.65} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// MIDI pad controller: a 4x4 instanced grid that lights when hit.

const PAD_N = 16;

function Pads() {
  const spec = useThemeSpec();
  const reduced = useReducedMotion();
  const slot = useSlot();
  const mesh = useRef<InstancedMesh>(null);
  const levels = useMemo(() => new Float32Array(PAD_N), []);
  const dirty = useRef(true);
  const colors = useMemo(() => ({ off: new Color(spec.frame).lerp(CHARCOAL, 0.25), on: new Color(spec.rose) }), [spec.frame, spec.rose]);

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const d = new Object3D();
    for (let i = 0; i < PAD_N; i++) {
      d.position.set(((i % 4) - 1.5) * 0.105, 0, (Math.floor(i / 4) - 1.5) * 0.105);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      m.setColorAt(i, colors.off);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    dirty.current = true;
  }, [colors]);

  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m || !slot.current.visible || !dirty.current) return;
    let any = false;
    for (let i = 0; i < PAD_N; i++) {
      if (levels[i] > 0) {
        levels[i] = Math.max(0, levels[i] - dt * (reduced ? 6 : 2.6));
        any = true;
      }
      m.setColorAt(i, tmpColor.copy(colors.off).lerp(colors.on, levels[i]));
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    dirty.current = any;
  });

  return (
    <group>
      <mesh position-y={0.025}>
        <boxGeometry args={[0.5, 0.05, 0.62]} />
        <Mat color={spec.frame} rough={0.55} metal={0.3} />
      </mesh>
      <instancedMesh
        ref={mesh}
        args={[undefined, undefined, PAD_N]}
        position={[0, 0.058, 0.06]}
        onClick={(e) => {
          if (!onStage(e) || e.instanceId === undefined) return;
          levels[e.instanceId] = 1;
          dirty.current = true;
          meter.energy = Math.min(1.5, meter.energy + 0.6);
          if (store.get().soundOn) playPad(e.instanceId);
        }}
      >
        <boxGeometry args={[0.092, 0.018, 0.092]} />
        <meshStandardMaterial roughness={0.6} emissive={spec.rose} emissiveIntensity={0.08} toneMapped={false} />
      </instancedMesh>
      {/* Knobs along the top edge, each with a small lit index mark. */}
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[(i - 1.5) * 0.105, 0.065, -0.235]}>
          <mesh raycast={() => null}>
            <cylinderGeometry args={[0.02, 0.022, 0.03, 16]} />
            <meshStandardMaterial color={mix(spec.frame, CHARCOAL, 0.5)} roughness={0.45} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.016, -0.012]} raycast={() => null}>
            <boxGeometry args={[0.004, 0.002, 0.012]} />
            <meshBasicMaterial color={spec.rose} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Turntable with a spinning, unbranded record.

function grooveTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#141210";
  g.fillRect(0, 0, 256, 256);
  for (let r = 40; r < 126; r += 1.5) {
    g.strokeStyle = `rgba(255,255,255,${0.03 + ((r * 7) % 5) * 0.012})`;
    g.lineWidth = 0.6;
    g.beginPath();
    g.arc(128, 128, r, 0, Math.PI * 2);
    g.stroke();
  }
  // A faint sheen wedge so the rotation reads.
  const grad = g.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0.35, "rgba(255,255,255,0)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.09)");
  grad.addColorStop(0.65, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.beginPath();
  g.arc(128, 128, 126, 0, Math.PI * 2);
  g.fill();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function Turntable() {
  const spec = useThemeSpec();
  const reduced = useReducedMotion();
  const slot = useSlot();
  const record = useRef<Group>(null);
  const grooves = useMemo(grooveTexture, []);
  useEffect(() => () => grooves.dispose(), [grooves]);
  useFrame((_, dt) => {
    if (!slot.current.visible || reduced || !record.current) return;
    record.current.rotation.y -= dt * 3.49; // 33 1/3 rpm
  });
  const metal = spec.frame;
  return (
    <group>
      <mesh position-y={0.035}>
        <boxGeometry args={[0.56, 0.07, 0.44]} />
        <Mat color={mix(spec.clay, CREAM, 0.15)} rough={0.6} />
      </mesh>
      <group position={[-0.06, 0.07, 0]}>
        <mesh position-y={0.01}>
          <cylinderGeometry args={[0.17, 0.17, 0.02, 48]} />
          <Mat color={metal} rough={0.3} metal={0.7} />
        </mesh>
        <group ref={record} position-y={0.023}>
          <mesh rotation-x={-Math.PI / 2}>
            <circleGeometry args={[0.158, 64]} />
            <meshStandardMaterial map={grooves} roughness={0.35} metalness={0.1} />
          </mesh>
          <mesh position-y={0.001} rotation-x={-Math.PI / 2} raycast={() => null}>
            <circleGeometry args={[0.052, 40]} />
            <Mat color={spec.rose} rough={0.6} />
          </mesh>
          <mesh position={[0.02, 0.0015, 0]} rotation-x={-Math.PI / 2} raycast={() => null}>
            <circleGeometry args={[0.008, 12]} />
            <meshBasicMaterial color={mix(spec.clay, CREAM, 0.7)} />
          </mesh>
        </group>
        <mesh position-y={0.035} raycast={() => null}>
          <cylinderGeometry args={[0.004, 0.004, 0.025, 8]} />
          <meshStandardMaterial color={metal} roughness={0.2} metalness={0.9} />
        </mesh>
      </group>
      {/* Tonearm: pivot, arm and headshell resting on the record's edge. */}
      <group position={[0.2, 0.07, -0.13]}>
        <mesh position-y={0.025} raycast={() => null}>
          <cylinderGeometry args={[0.026, 0.03, 0.05, 20]} />
          <meshStandardMaterial color={metal} roughness={0.3} metalness={0.7} />
        </mesh>
        <group position-y={0.05} rotation-y={0.55}>
          <mesh position={[0, 0, 0.13]} rotation-x={Math.PI / 2} raycast={() => null}>
            <cylinderGeometry args={[0.005, 0.005, 0.26, 8]} />
            <meshStandardMaterial color={metal} roughness={0.2} metalness={0.9} />
          </mesh>
          <mesh position={[0, -0.01, 0.27]} raycast={() => null}>
            <boxGeometry args={[0.022, 0.012, 0.04]} />
            <meshStandardMaterial color={mix(spec.frame, CHARCOAL, 0.4)} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, -0.035]} rotation-x={Math.PI / 2} raycast={() => null}>
            <cylinderGeometry args={[0.018, 0.018, 0.03, 16]} />
            <meshStandardMaterial color={metal} roughness={0.3} metalness={0.7} />
          </mesh>
        </group>
      </group>
      {/* Pitch fader and a small rose power light. */}
      <mesh position={[0.22, 0.072, 0.1]} raycast={() => null}>
        <boxGeometry args={[0.02, 0.004, 0.12]} />
        <meshStandardMaterial color={mix(spec.frame, CHARCOAL, 0.5)} roughness={0.6} />
      </mesh>
      <mesh position={[-0.24, 0.072, 0.18]} raycast={() => null}>
        <sphereGeometry args={[0.007, 8, 6]} />
        <meshBasicMaterial color={spec.rose} toneMapped={false} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Studio furniture, back wall and the waveform ribbon.

function Desk() {
  const spec = useThemeSpec();
  const budget = useBudget();
  return (
    <group>
      <mesh position-y={0.72} castShadow={budget.shadows} receiveShadow={budget.shadows} raycast={() => null}>
        <boxGeometry args={[1.62, 0.05, 0.64]} />
        <meshStandardMaterial color={spec.clay} roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.744, 0.32]} raycast={() => null}>
        <boxGeometry args={[1.62, 0.004, 0.004]} />
        <meshBasicMaterial color={spec.rose} toneMapped={false} transparent opacity={0.8} />
      </mesh>
      {[
        [-0.74, -0.26],
        [0.74, -0.26],
        [-0.74, 0.26],
        [0.74, 0.26],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.35, z]} raycast={() => null}>
          <boxGeometry args={[0.035, 0.7, 0.035]} />
          <meshStandardMaterial color={spec.frame} roughness={0.4} metalness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function BackWall() {
  const spec = useThemeSpec();
  const budget = useBudget();
  const count = Math.max(12, Math.round(22 * budget.detail));
  const mesh = useRef<InstancedMesh>(null);
  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const d = new Object3D();
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * (6.2 / count);
      d.position.set(x, 1.7, -2.85);
      d.rotation.set(0, ((i * 29) % 5) * 0.05 - 0.1, 0);
      d.scale.set(1, 1, 1 + ((i * 17) % 4) * 0.4);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [count]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} receiveShadow={budget.shadows} raycast={() => null}>
      <boxGeometry args={[(6.2 / count) * 0.82, 3.4, 0.1]} />
      <meshStandardMaterial color={spec.frame} roughness={0.92} />
    </instancedMesh>
  );
}

function Waveform() {
  const spec = useThemeSpec();
  const budget = useBudget();
  const reduced = useReducedMotion();
  const slot = useSlot();
  const count = Math.max(28, Math.round(72 * budget.detail));
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const width = 5.2;

  const place = (t: number, boost: number) => {
    const m = mesh.current;
    if (!m) return;
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      const env = Math.sin(u * Math.PI);
      const a = 0.5 + 0.5 * Math.sin(u * 17 + t * 1.3) * Math.sin(u * 5.3 - t * 0.7) + 0.25 * Math.sin(u * 41 + t * 2.1);
      const h = 0.03 + env * (0.12 + 0.38 * Math.abs(a)) * (1 + boost * 0.8);
      dummy.position.set((u - 0.5) * width, 2.55, -2.45);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  };

  // Static shape for reduced motion (and the first frame).
  useEffect(() => place(1.2, 0));

  useFrame((state, dt) => {
    if (!slot.current.visible) return;
    meter.energy = Math.max(0, meter.energy - dt * 1.2);
    if (reduced) return;
    place(state.clock.elapsedTime * 0.6, meter.energy);
  });

  return (
    <group>
      <instancedMesh ref={mesh} args={[undefined, undefined, count]} raycast={() => null}>
        <boxGeometry args={[(width / count) * 0.5, 1, 0.012]} />
        <meshBasicMaterial color={spec.rose} transparent opacity={0.85} toneMapped={false} />
      </instancedMesh>
      <mesh position={[0, 2.55, -2.46]} raycast={() => null}>
        <boxGeometry args={[width + 0.2, 0.004, 0.004]} />
        <meshBasicMaterial color={spec.rose} transparent opacity={0.45} toneMapped={false} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------

/** A rose-lit studio corner: guitar, drums, pad controller, turntable and a live waveform. */
export default function MusicScene() {
  const spec = useThemeSpec();
  const theme = useUi((s) => s.theme);
  const soundOn = useUi((s) => s.soundOn);

  // Sound is opt-in: pause the context the moment it's turned off and
  // release it when the scene unmounts. It is only ever created on a click.
  useEffect(() => {
    if (!soundOn) suspendAudio();
  }, [soundOn]);
  useEffect(() => () => closeAudio(), []);

  return (
    <group>
      {/* Rug anchoring the corner. */}
      <mesh position-y={0.004} rotation-x={-Math.PI / 2} raycast={() => null} receiveShadow>
        <circleGeometry args={[2.7, 64]} />
        <meshStandardMaterial color={mix(spec.frame, spec.rose, theme === "dark" ? 0.08 : 0.06)} roughness={0.95} />
      </mesh>

      <BackWall />
      <Waveform />

      <Item id="guitar" position={[-2.05, 0, -0.55]} rotation-y={0.32} ring={[-2.05, 0.008, -0.6, 0.42]}>
        <Guitar />
      </Item>

      <Item id="drums" position={[0.95, 0, -1.35]} rotation-y={-0.28} ring={[0.85, 0.008, -1.45, 1.05]}>
        <Drums />
      </Item>

      <group position={[-0.15, 0, 0.75]} rotation-y={0.12}>
        <Desk />
        <Item id="vinyl" position={[-0.4, 0.745, 0]} ring={[-0.4, 0.749, 0, 0.32]}>
          <Turntable />
        </Item>
        <Item id="pads" position={[0.42, 0.745, 0]} ring={[0.42, 0.749, 0.02, 0.4]}>
          <Pads />
        </Item>
      </group>

    </group>
  );
}
