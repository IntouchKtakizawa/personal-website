import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { ExtrudeGeometry, LatheGeometry, MeshBasicMaterial, MeshStandardMaterial, Shape, Vector2, type Group } from "three";
import { useBudget, useReducedMotion, useSlot, useThemeSpec } from "../../context";
import { onStage, setCursor } from "../../interaction";

// About: a still life of "studio clay" objects on a low plinth. Laptop,
// guitar, theatre lantern, chess knight and a stack of books. One matte
// material family; accent colour only on small lit details.

const PLINTH_TOP = 0.24;

/** Shared materials for the still life, rebuilt on theme change. */
function useStudioMaterials() {
  const spec = useThemeSpec();
  const mats = useMemo(
    () => ({
      clay: new MeshStandardMaterial({ color: spec.clay, roughness: 0.72, metalness: 0 }),
      clayDeep: new MeshStandardMaterial({ color: spec.frame, roughness: 0.8, metalness: 0 }),
      hardware: new MeshStandardMaterial({ color: spec.frame, roughness: spec.frameRough, metalness: 0.45 }),
      accent: new MeshBasicMaterial({ color: spec.accent, toneMapped: false }),
      accentSoft: new MeshBasicMaterial({ color: spec.accent, transparent: true, opacity: 0.55, toneMapped: false }),
      amber: new MeshBasicMaterial({ color: spec.amber, toneMapped: false }),
      amberGlow: new MeshBasicMaterial({ color: spec.amber, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }),
      rose: new MeshBasicMaterial({ color: spec.rose, toneMapped: false }),
      string: new MeshBasicMaterial({ color: spec.ink, transparent: true, opacity: 0.35, toneMapped: false }),
      screen: new MeshStandardMaterial({ color: spec.frame, roughness: 0.35, metalness: 0.1, emissive: spec.accent, emissiveIntensity: 0.16 }),
    }),
    [spec],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  return mats;
}

type Mats = ReturnType<typeof useStudioMaterials>;

const noRay = () => null;

export default function AboutScene() {
  const mats = useStudioMaterials();
  const spec = useThemeSpec();
  const budget = useBudget();
  useEffect(() => () => setCursor(false), []);

  return (
    <group rotation-y={0.12}>
      {/* Plinth: a low rounded slab with a lit front edge. */}
      <RoundedBox args={[4.1, PLINTH_TOP, 1.9]} radius={0.05} smoothness={3} position={[0, PLINTH_TOP / 2, 0]} receiveShadow={budget.shadows} raycast={noRay}>
        <meshStandardMaterial color={spec.frame} roughness={0.75} metalness={0.15} />
      </RoundedBox>
      <mesh position={[0, PLINTH_TOP - 0.012, 0.951]} material={mats.accent} raycast={noRay}>
        <boxGeometry args={[3.98, 0.006, 0.006]} />
      </mesh>

      <Item position={[-1.35, PLINTH_TOP, 0.15]} rotationY={0.35} phase={0}>
        <Laptop mats={mats} />
      </Item>
      <Item position={[-0.05, PLINTH_TOP, -0.45]} rotationY={-0.25} phase={1.3}>
        <Guitar mats={mats} />
      </Item>
      <Item position={[1.45, PLINTH_TOP, -0.2]} rotationY={-0.55} phase={2.1}>
        <Lantern mats={mats} />
      </Item>
      <Item position={[0.75, PLINTH_TOP, 0.5]} rotationY={-0.3} phase={3.4}>
        <Knight mats={mats} />
      </Item>
      <Item position={[-0.45, PLINTH_TOP, 0.55]} rotationY={0.2} phase={4.2}>
        <Books mats={mats} />
      </Item>
    </group>
  );
}

/** One object on the plinth: idle bob/turn, lifts on hover. */
function Item({ position, rotationY, phase, children }: { position: [number, number, number]; rotationY: number; phase: number; children: ReactNode }) {
  const g = useRef<Group>(null);
  const hovered = useRef(false);
  const lift = useRef(0);
  const slot = useSlot();
  const reduced = useReducedMotion();

  useFrame((state, dt) => {
    const o = g.current;
    if (!o || !slot.current.visible) return;
    const target = hovered.current ? 1 : 0;
    lift.current = reduced ? target : lift.current + (target - lift.current) * Math.min(1, dt * 8);
    const t = reduced ? 0 : state.clock.elapsedTime;
    o.position.y = position[1] + lift.current * 0.12 + (reduced ? 0 : Math.sin(t * 0.6 + phase) * 0.008);
    o.rotation.y = rotationY + (reduced ? 0 : Math.sin(t * 0.25 + phase) * 0.04) + lift.current * 0.08;
  });

  const over = (e: ThreeEvent<PointerEvent>) => {
    if (!onStage(e)) return;
    e.stopPropagation();
    hovered.current = true;
    setCursor(true);
  };
  const out = () => {
    hovered.current = false;
    setCursor(false);
  };

  return (
    <group ref={g} position={position} rotation-y={rotationY} onPointerOver={over} onPointerOut={out}>
      {children}
    </group>
  );
}

function Laptop({ mats }: { mats: Mats }) {
  const budget = useBudget();
  const W = 0.92;
  const D = 0.62;
  const lines = [0.62, 0.38, 0.5, 0.26, 0.44, 0.18];
  return (
    <group>
      <RoundedBox args={[W, 0.035, D]} radius={0.015} smoothness={2} position={[0, 0.018, 0]} material={mats.clay} castShadow={budget.shadows} />
      {/* keyboard well and trackpad */}
      <mesh position={[0, 0.0365, -0.06]} rotation-x={-Math.PI / 2} material={mats.clayDeep}>
        <planeGeometry args={[W * 0.84, D * 0.42]} />
      </mesh>
      <mesh position={[0, 0.0365, 0.2]} rotation-x={-Math.PI / 2} material={mats.clayDeep}>
        <planeGeometry args={[W * 0.3, D * 0.2]} />
      </mesh>
      {/* lid, hinged at the back edge, open ~108° */}
      <group position={[0, 0.035, -D / 2 + 0.01]} rotation-x={-0.33}>
        <RoundedBox args={[W, D, 0.03]} radius={0.014} smoothness={2} position={[0, D / 2, -0.015]} material={mats.clay} />
        <mesh position={[0, D / 2 + 0.01, 0.0015]} material={mats.screen}>
          <planeGeometry args={[W * 0.88, D * 0.8]} />
        </mesh>
        {/* a few faint lines of code */}
        {lines.map((w, i) => (
          <mesh key={i} position={[-W * 0.36 + (w * W * 0.55) / 2 + (i % 3 === 1 ? 0.04 : 0), D * 0.78 - i * 0.055, 0.003]} material={mats.accentSoft}>
            <planeGeometry args={[w * W * 0.55, 0.014]} />
          </mesh>
        ))}
        <mesh position={[-W * 0.36 + 0.012, D * 0.78 - lines.length * 0.055, 0.003]} material={mats.accent}>
          <planeGeometry args={[0.024, 0.03]} />
        </mesh>
      </group>
    </group>
  );
}

/** Figure-eight body outline, extruded and bevelled. */
function useGuitarBody() {
  const geo = useMemo(() => {
    const H = 0.92;
    const hw = (t: number) => {
      const lower = 0.33 * Math.sqrt(Math.max(0, 1 - ((t - 0.33) / 0.335) ** 2));
      const upper = 0.255 * Math.sqrt(Math.max(0, 1 - ((t - 0.735) / 0.265) ** 2));
      return Math.max(lower, upper);
    };
    const n = 40;
    const s = new Shape();
    s.moveTo(0, 0);
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      s.lineTo(hw(t), t * H);
    }
    for (let i = n - 1; i >= 0; i--) {
      const t = i / n;
      s.lineTo(-hw(t), t * H);
    }
    const g = new ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 3, curveSegments: 8 });
    g.translate(0, 0, -0.045);
    return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  return geo;
}

function Guitar({ mats }: { mats: Mats }) {
  const budget = useBudget();
  const body = useGuitarBody();
  const strings = [-0.024, -0.008, 0.008, 0.024];
  return (
    <group>
      {/* minimal stand: base bar and a back rest */}
      <mesh position={[0, 0.02, 0.06]} material={mats.hardware}>
        <boxGeometry args={[0.5, 0.04, 0.06]} />
      </mesh>
      <mesh position={[0, 0.42, -0.2]} rotation-x={-0.32} material={mats.hardware}>
        <cylinderGeometry args={[0.012, 0.012, 0.9, 8]} />
      </mesh>
      <mesh position={[0, 0.02, -0.06]} rotation-x={-0.32} material={mats.hardware}>
        <boxGeometry args={[0.08, 0.03, 0.34]} />
      </mesh>

      <group position={[0, 0.06, 0.06]} rotation-x={-0.18}>
        <mesh geometry={body} material={mats.clay} castShadow={budget.shadows} />
        {/* sound hole with a rose rosette */}
        <mesh position={[0, 0.6, 0.067]} material={mats.clayDeep}>
          <circleGeometry args={[0.075, 28]} />
        </mesh>
        <mesh position={[0, 0.6, 0.068]} material={mats.rose}>
          <ringGeometry args={[0.085, 0.093, 32]} />
        </mesh>
        {/* bridge */}
        <mesh position={[0, 0.27, 0.075]} material={mats.hardware}>
          <boxGeometry args={[0.16, 0.025, 0.014]} />
        </mesh>
        {/* neck, frets and headstock */}
        <mesh position={[0, 1.27, 0.03]} material={mats.clay}>
          <boxGeometry args={[0.068, 0.78, 0.035]} />
        </mesh>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <mesh key={i} position={[0, 0.96 + i * 0.085 * (1 - i * 0.04), 0.049]} material={mats.hardware}>
            <boxGeometry args={[0.068, 0.005, 0.003]} />
          </mesh>
        ))}
        <group position={[0, 1.66, 0.02]} rotation-x={-0.22}>
          <RoundedBox args={[0.11, 0.2, 0.03]} radius={0.012} smoothness={2} position={[0, 0.1, 0]} material={mats.clay} />
          {[0.05, 0.1, 0.15].map((y) =>
            [-1, 1].map((side) => (
              <mesh key={`${y}${side}`} position={[side * 0.072, y, 0]} rotation-z={Math.PI / 2} material={mats.rose}>
                <cylinderGeometry args={[0.011, 0.011, 0.03, 8]} />
              </mesh>
            )),
          )}
        </group>
        {strings.map((x) => (
          <mesh key={x} position={[x * 0.7, 0.98, 0.058]} material={mats.string} raycast={noRay}>
            <boxGeometry args={[0.0025, 1.42, 0.0025]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** A small PAR can on a yoke, amber lens glowing. */
function Lantern({ mats }: { mats: Mats }) {
  const budget = useBudget();
  const can = useMemo(() => {
    const pts = [
      new Vector2(0.0, -0.17),
      new Vector2(0.1, -0.17),
      new Vector2(0.125, -0.14),
      new Vector2(0.13, 0.1),
      new Vector2(0.148, 0.13),
      new Vector2(0.148, 0.16),
      new Vector2(0.125, 0.16),
    ];
    const g = new LatheGeometry(pts, 32);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  useEffect(() => () => can.dispose(), [can]);
  return (
    <group>
      {/* floor base and stem */}
      <mesh position={[0, 0.02, 0]} material={mats.hardware}>
        <cylinderGeometry args={[0.16, 0.18, 0.04, 28]} />
      </mesh>
      <mesh position={[0, 0.12, 0]} material={mats.hardware}>
        <cylinderGeometry args={[0.018, 0.018, 0.18, 10]} />
      </mesh>
      {/* yoke */}
      <group position={[0, 0.42, 0]}>
        <mesh position={[0, -0.2, 0]} material={mats.hardware}>
          <boxGeometry args={[0.36, 0.024, 0.05]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.17, -0.09, 0]} material={mats.hardware}>
            <boxGeometry args={[0.022, 0.24, 0.05]} />
          </mesh>
        ))}
        {/* the can, tilted up towards the audience */}
        <group rotation-x={-0.35}>
          <mesh geometry={can} material={mats.clay} castShadow={budget.shadows} />
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.15, 0, 0]} rotation-z={Math.PI / 2} material={mats.hardware}>
              <cylinderGeometry args={[0.03, 0.03, 0.03, 14]} />
            </mesh>
          ))}
          {/* gel frame slot and lens */}
          <mesh position={[0, 0, 0.165]} material={mats.hardware}>
            <torusGeometry args={[0.138, 0.01, 8, 32]} />
          </mesh>
          <mesh position={[0, 0, 0.158]} material={mats.amber}>
            <circleGeometry args={[0.118, 32]} />
          </mesh>
          <mesh position={[0, 0, 0.2]} material={mats.amberGlow} raycast={noRay}>
            <circleGeometry args={[0.2, 32]} />
          </mesh>
          {/* rear cooling fins */}
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[0, 0, -0.1 + i * 0.04]} material={mats.clayDeep}>
              <torusGeometry args={[0.131, 0.006, 6, 32]} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

/** Chess knight: lathe base, extruded head profile. */
function Knight({ mats }: { mats: Mats }) {
  const budget = useBudget();
  const { base, head } = useMemo(() => {
    const prof = [
      [0, 0],
      [0.15, 0],
      [0.155, 0.02],
      [0.14, 0.035],
      [0.115, 0.05],
      [0.12, 0.065],
      [0.095, 0.08],
      [0.08, 0.1],
      [0.085, 0.115],
      [0.0, 0.115],
    ].map(([x, y]) => new Vector2(x, y));
    const base = new LatheGeometry(prof, 32);
    // Side profile of the horse's head and neck, facing +x.
    const s = new Shape();
    const p: [number, number][] = [
      [-0.075, 0],
      [0.08, 0],
      [0.065, 0.07],
      [0.04, 0.12],
      [0.06, 0.16],
      [0.115, 0.185],
      [0.13, 0.215],
      [0.115, 0.24],
      [0.05, 0.27],
      [0.03, 0.305],
      [0.005, 0.32],
      [-0.01, 0.3],
      [-0.045, 0.29],
      [-0.08, 0.24],
      [-0.095, 0.16],
      [-0.09, 0.08],
    ];
    s.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) s.lineTo(p[i][0], p[i][1]);
    s.closePath();
    const head = new ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.018, bevelSegments: 3, curveSegments: 6 });
    head.translate(0, 0, -0.035);
    return { base, head };
  }, []);
  useEffect(
    () => () => {
      base.dispose();
      head.dispose();
    },
    [base, head],
  );
  return (
    <group scale={1.25}>
      <mesh geometry={base} material={mats.clay} />
      <mesh geometry={head} position-y={0.11} material={mats.clay} castShadow={budget.shadows} />
      {/* eye and a thin accent collar */}
      <mesh position={[0.06, 0.11 + 0.225, 0.062]} material={mats.clayDeep}>
        <sphereGeometry args={[0.009, 8, 6]} />
      </mesh>
      <mesh position={[0.06, 0.11 + 0.225, -0.062]} material={mats.clayDeep}>
        <sphereGeometry args={[0.009, 8, 6]} />
      </mesh>
      <mesh position-y={0.112} rotation-x={Math.PI / 2} material={mats.accent}>
        <torusGeometry args={[0.083, 0.004, 6, 32]} />
      </mesh>
    </group>
  );
}

/** A closed stack of books with a mortarboard on top. */
function Books({ mats }: { mats: Mats }) {
  const budget = useBudget();
  const stack: [number, number, number, number][] = [
    // w, h, d, rotY
    [0.56, 0.07, 0.4, 0.0],
    [0.5, 0.06, 0.36, 0.14],
    [0.46, 0.055, 0.33, -0.08],
  ];
  let y = 0;
  return (
    <group>
      {stack.map(([w, h, d, r], i) => {
        const cy = y + h / 2;
        y += h;
        return (
          <group key={i} position-y={cy} rotation-y={r}>
            <RoundedBox args={[w, h, d]} radius={0.01} smoothness={2} material={i === 1 ? mats.clayDeep : mats.clay} castShadow={budget.shadows && i === 0} />
            {/* page block on the fore-edge */}
            <mesh position={[0, 0, d / 2 + 0.0008]} material={mats.string}>
              <planeGeometry args={[w * 0.94, h * 0.7]} />
            </mesh>
            {i === 0 && (
              <mesh position={[-w / 2 - 0.0008, 0, 0]} rotation-y={-Math.PI / 2} material={mats.accent}>
                <planeGeometry args={[d * 0.9, 0.008]} />
              </mesh>
            )}
          </group>
        );
      })}
      {/* mortarboard */}
      <group position-y={y} rotation-y={0.5}>
        <mesh position-y={0.035} material={mats.clayDeep}>
          <cylinderGeometry args={[0.1, 0.11, 0.07, 24]} />
        </mesh>
        <mesh position-y={0.075} material={mats.clayDeep}>
          <boxGeometry args={[0.34, 0.014, 0.34]} />
        </mesh>
        <mesh position-y={0.086} material={mats.accent}>
          <cylinderGeometry args={[0.012, 0.012, 0.01, 10]} />
        </mesh>
        <mesh position={[0.09, 0.082, 0.09]} rotation-y={Math.PI / 4} material={mats.accent}>
          <boxGeometry args={[0.25, 0.004, 0.006]} />
        </mesh>
        <mesh position={[0.17, 0.04, 0.17]} material={mats.accent}>
          <cylinderGeometry args={[0.006, 0.012, 0.08, 8]} />
        </mesh>
      </group>
    </group>
  );
}

