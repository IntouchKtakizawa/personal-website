import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import {
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  InstancedMesh,
  LatheGeometry,
  MathUtils,
  Object3D,
  Path,
  Shape,
  Vector2,
  type Group,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useBudget, useReducedMotion, useSlot, useThemeSpec } from "../../context";
import { onStage, setCursor } from "../../interaction";
import { store } from "../../../state/store";
import { useUi } from "../../../hooks/useStore";

// Board scale: one square is S units. The board top sits at BOARD_Y.
const S = 0.3;
const BOARD_Y = 0.3;
const MAX_TURN = MathUtils.degToRad(25);

type Kind = "pawn" | "rook" | "knight" | "bishop" | "queen" | "king";
type Side = "w" | "b";

// A plausible middlegame (both sides castled kingside, an open centre).
// [kind, side, file 0..7 (a..h), rank 0..7 (1..8)]
const POSITION: [Kind, Side, number, number][] = [
  ["king", "w", 6, 0],
  ["rook", "w", 5, 0],
  ["rook", "w", 3, 0],
  ["queen", "w", 4, 1],
  ["knight", "w", 5, 2],
  ["bishop", "w", 2, 3],
  ["pawn", "w", 0, 1],
  ["pawn", "w", 1, 1],
  ["pawn", "w", 2, 2],
  ["pawn", "w", 4, 3],
  ["pawn", "w", 5, 1],
  ["pawn", "w", 6, 1],
  ["pawn", "w", 7, 2],
  ["king", "b", 6, 7],
  ["rook", "b", 4, 7],
  ["rook", "b", 0, 7],
  ["queen", "b", 2, 6],
  ["knight", "b", 5, 5],
  ["bishop", "b", 4, 6],
  ["pawn", "b", 0, 5],
  ["pawn", "b", 1, 4],
  ["pawn", "b", 3, 5],
  ["pawn", "b", 4, 4],
  ["pawn", "b", 5, 6],
  ["pawn", "b", 6, 6],
  ["pawn", "b", 7, 5],
];

// Piece types the section's HTML controls can select.
const SELECTABLE = new Set<string>(["king", "queen", "knight", "rook"]);

const sqX = (file: number) => (file - 3.5) * S;
const sqZ = (rank: number) => (3.5 - rank) * S;

// Lathe profiles as [radius, height] pairs, in board units.
const BASE: [number, number][] = [
  [0, 0],
  [0.108, 0],
  [0.112, 0.012],
  [0.104, 0.026],
  [0.09, 0.034],
  [0.094, 0.044],
  [0.078, 0.052],
];

const PROFILES: Record<Exclude<Kind, "knight">, [number, number][]> = {
  pawn: [...BASE, [0.052, 0.07], [0.04, 0.12], [0.06, 0.13], [0.062, 0.137], [0.034, 0.146], [0.05, 0.16], [0.056, 0.185], [0.044, 0.21], [0.022, 0.222], [0, 0.225]],
  rook: [...BASE, [0.068, 0.07], [0.058, 0.19], [0.078, 0.2], [0.08, 0.215], [0.072, 0.222], [0.074, 0.27], [0.062, 0.27], [0.062, 0.252], [0, 0.252]],
  bishop: [
    ...BASE,
    [0.054, 0.075],
    [0.036, 0.2],
    [0.062, 0.21],
    [0.064, 0.218],
    [0.034, 0.228],
    [0.05, 0.25],
    [0.054, 0.28],
    [0.042, 0.31],
    [0.016, 0.332],
    [0.02, 0.34],
    [0.012, 0.352],
    [0, 0.354],
  ],
  queen: [
    ...BASE,
    [0.062, 0.075],
    [0.04, 0.24],
    [0.07, 0.252],
    [0.072, 0.262],
    [0.04, 0.272],
    [0.05, 0.3],
    [0.074, 0.35],
    [0.06, 0.356],
    [0.03, 0.364],
    [0.026, 0.374],
    [0.02, 0.388],
    [0, 0.392],
  ],
  king: [
    ...BASE,
    [0.064, 0.075],
    [0.042, 0.26],
    [0.072, 0.272],
    [0.074, 0.282],
    [0.042, 0.292],
    [0.052, 0.32],
    [0.07, 0.37],
    [0.03, 0.384],
    [0, 0.386],
  ],
};

function lathe(profile: [number, number][], segments: number) {
  return new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    segments,
  );
}

/** Knight: a lathe base plus an extruded, bevelled horse-head silhouette. */
function knightGeometry(segments: number) {
  const base = lathe([...BASE, [0.066, 0.075], [0.07, 0.09], [0, 0.09]], segments);
  const head = new Shape();
  head.moveTo(-0.06, 0.08);
  head.lineTo(0.055, 0.08);
  head.bezierCurveTo(0.06, 0.14, 0.03, 0.16, 0.03, 0.18);
  head.bezierCurveTo(0.05, 0.19, 0.095, 0.2, 0.1, 0.225);
  head.bezierCurveTo(0.104, 0.245, 0.08, 0.255, 0.06, 0.262);
  head.bezierCurveTo(0.04, 0.28, 0.02, 0.29, 0.004, 0.298);
  head.lineTo(0.0, 0.318);
  head.lineTo(-0.018, 0.3);
  head.bezierCurveTo(-0.06, 0.29, -0.078, 0.25, -0.074, 0.2);
  head.bezierCurveTo(-0.07, 0.15, -0.075, 0.11, -0.06, 0.08);
  const headGeo = new ExtrudeGeometry(head, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 3,
    curveSegments: Math.max(8, Math.round(segments / 2)),
  });
  headGeo.translate(0, 0, -0.025);
  // Lathe and extrude geometries carry different attributes; drop the uv set
  // mismatch by keeping only position/normal on both before merging.
  for (const g of [base, headGeo] as BufferGeometry[]) {
    for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name);
  }
  const flat = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g);
  const merged = mergeGeometries([flat(base), flat(headGeo)]);
  if (!merged) {
    headGeo.dispose();
    return base;
  }
  base.dispose();
  headGeo.dispose();
  return merged;
}

/** Square ring with a bevel: the board's border frame. */
function frameGeometry(inner: number, outer: number) {
  const s = new Shape();
  s.moveTo(-outer, -outer);
  s.lineTo(outer, -outer);
  s.lineTo(outer, outer);
  s.lineTo(-outer, outer);
  s.closePath();
  const hole = new Path();
  hole.moveTo(-inner, -inner);
  hole.lineTo(-inner, inner);
  hole.lineTo(inner, inner);
  hole.lineTo(inner, -inner);
  hole.closePath();
  s.holes.push(hole);
  const g = new ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  return g;
}

const CREAM = new Color("#f3efe6");
const CHARCOAL = new Color("#1c1a16");
const PAPER = new Color("#fffaf1");

/** A chessboard on a low plinth with a few clay pieces in a mid-game position. */
export default function ChessScene() {
  const spec = useThemeSpec();
  const budget = useBudget();
  const reduced = useReducedMotion();
  const slot = useSlot();
  const selected = useUi((s) => s.chessPiece);

  const segments = Math.max(16, budget.segments);
  const geos = useMemo(
    () => ({
      pawn: lathe(PROFILES.pawn, segments),
      rook: lathe(PROFILES.rook, segments),
      bishop: lathe(PROFILES.bishop, segments),
      queen: lathe(PROFILES.queen, segments),
      king: lathe(PROFILES.king, segments),
      knight: knightGeometry(segments),
      frame: frameGeometry(S * 4 + 0.01, S * 4 + 0.16),
    }),
    [segments],
  );
  useEffect(() => () => Object.values(geos).forEach((g) => g.dispose()), [geos]);

  // Tones derived from the palette, mixed per theme so each side's pieces
  // stand clear of both square colours (checked by relative luminance).
  const theme = useUi((s) => s.theme);
  const tones = useMemo(() => {
    const clay = new Color(spec.clay);
    const frame = new Color(spec.frame);
    const dark = theme === "dark";
    return {
      lightSq: dark ? clay.clone().lerp(CREAM, 0.3) : clay.clone().lerp(CHARCOAL, 0.14),
      darkSq: dark ? clay.clone().lerp(CREAM, 0.12) : frame.clone().lerp(CHARCOAL, 0.45),
      white: "#" + (dark ? clay.clone().lerp(CREAM, 0.62) : clay.clone().lerp(PAPER, 0.85)).getHexString(),
      black: "#" + clay.clone().lerp(CHARCOAL, dark ? 0.6 : 0.82).getHexString(),
    };
  }, [spec.clay, spec.frame, theme]);

  // Squares: one instanced mesh, coloured per instance.
  const squares = useRef<InstancedMesh>(null);
  useEffect(() => {
    const m = squares.current;
    if (!m) return;
    const d = new Object3D();
    for (let i = 0; i < 64; i++) {
      const file = i % 8;
      const rank = Math.floor(i / 8);
      d.position.set(sqX(file), 0, sqZ(rank));
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      m.setColorAt(i, (file + rank) % 2 === 0 ? tones.darkSq : tones.lightSq);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [tones]);

  // Drag to turn the board (limited), eased back on release.
  const board = useRef<Group>(null);
  const drag = useRef({ active: false, startX: 0, startTurn: 0, target: 0 });
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d.active) return;
      d.target = MathUtils.clamp(d.startTurn + ((e.clientX - d.startX) / window.innerWidth) * 2.2, -MAX_TURN, MAX_TURN);
    };
    const up = () => {
      const d = drag.current;
      if (!d.active) return;
      d.active = false;
      d.target = 0;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);
  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (!onStage(e)) return;
    const d = drag.current;
    d.active = true;
    d.startX = e.nativeEvent.clientX;
    d.startTurn = board.current?.rotation.y ?? 0;
    d.target = d.startTurn;
  };

  // Pieces: hover lifts one, selection lifts every piece of that type.
  const [hovered, setHovered] = useState(-1);
  const pieces = useRef<(Group | null)[]>([]);
  useEffect(() => () => setCursor(false), []);

  useFrame((state, dt) => {
    if (!slot.current.visible) return;
    const g = board.current;
    if (g) {
      const idle = reduced || drag.current.active ? 0 : Math.sin(state.clock.elapsedTime * 0.3) * 0.015;
      const goal = drag.current.target + idle;
      g.rotation.y = reduced ? goal : MathUtils.damp(g.rotation.y, goal, drag.current.active ? 14 : 4, dt);
    }
    for (let i = 0; i < POSITION.length; i++) {
      const p = pieces.current[i];
      if (!p) continue;
      const lift = POSITION[i][0] === selected ? 0.07 : i === hovered ? 0.04 : 0;
      p.position.y = reduced ? lift : MathUtils.damp(p.position.y, lift, 10, dt);
    }
  });

  const castShadow = budget.shadows;

  return (
    <group>
      {/* Low plinth the board rests on. */}
      <mesh position-y={0.13} receiveShadow={castShadow} castShadow={castShadow} raycast={() => null}>
        <cylinderGeometry args={[1.98, 2.1, 0.26, Math.max(24, segments * 2)]} />
        <meshStandardMaterial color={spec.frame} roughness={0.78} metalness={0.1} />
      </mesh>
      <mesh position-y={0.262} rotation-x={-Math.PI / 2} raycast={() => null}>
        <ringGeometry args={[1.95, 1.97, Math.max(48, segments * 3)]} />
        <meshBasicMaterial color={spec.accent} toneMapped={false} transparent opacity={0.7} />
      </mesh>

      <group ref={board} position-y={BOARD_Y} onPointerDown={onDown}>
        {/* Bevelled border frame. */}
        <mesh geometry={geos.frame} position-y={-0.06} castShadow={castShadow} receiveShadow={castShadow}>
          <meshStandardMaterial color={spec.frame} roughness={0.55} metalness={0.25} />
        </mesh>
        {/* Base slab under the squares. */}
        <mesh position-y={-0.04} raycast={() => null}>
          <boxGeometry args={[S * 8 + 0.04, 0.06, S * 8 + 0.04]} />
          <meshStandardMaterial color={spec.frame} roughness={0.8} />
        </mesh>
        <instancedMesh ref={squares} args={[undefined, undefined, 64]} position-y={-0.01} receiveShadow={castShadow}>
          <boxGeometry args={[S, 0.024, S]} />
          <meshStandardMaterial roughness={0.72} metalness={0} />
        </instancedMesh>

        {POSITION.map(([kind, side, file, rank], i) => {
          const isSel = kind === selected;
          const selectable = SELECTABLE.has(kind);
          return (
            <group key={i} position={[sqX(file), 0.002, sqZ(rank)]}>
              <group ref={(g) => (pieces.current[i] = g)}>
                <mesh
                  geometry={geos[kind]}
                  rotation-y={kind === "knight" ? (side === "w" ? Math.PI / 2 : -Math.PI / 2) : 0}
                  castShadow={castShadow && kind !== "pawn"}
                  onPointerOver={(e) => {
                    if (!onStage(e)) return;
                    e.stopPropagation();
                    setHovered(i);
                    setCursor(selectable);
                  }}
                  onPointerOut={() => {
                    setHovered((h) => (h === i ? -1 : h));
                    setCursor(false);
                  }}
                  onClick={(e) => {
                    if (!onStage(e) || !selectable) return;
                    e.stopPropagation();
                    store.set({ chessPiece: store.get().chessPiece === kind ? null : kind });
                  }}
                >
                  <meshStandardMaterial
                    color={side === "w" ? tones.white : tones.black}
                    roughness={side === "w" ? 0.7 : 0.5}
                    metalness={side === "w" ? 0.02 : 0.06}
                    emissive={spec.accent}
                    emissiveIntensity={isSel ? 0.12 : 0}
                  />
                </mesh>
              </group>
              {isSel && (
                <mesh position-y={0.006} rotation-x={-Math.PI / 2} raycast={() => null}>
                  <ringGeometry args={[0.118, 0.13, 40]} />
                  <meshBasicMaterial color={spec.accent} toneMapped={false} />
                </mesh>
              )}
            </group>
          );
        })}
      </group>

      {/* Captured pieces resting on the plinth beside the board. */}
      <group position={[1.58, 0.262, 0.72]}>
        <mesh geometry={geos.bishop} position={[0, 0.07, 0]} rotation={[0, 0.6, Math.PI / 2]} castShadow={castShadow} raycast={() => null}>
          <meshStandardMaterial color={tones.black} roughness={0.7} />
        </mesh>
        <mesh geometry={geos.pawn} position={[0.1, 0, 0.32]} raycast={() => null}>
          <meshStandardMaterial color={tones.white} roughness={0.7} />
        </mesh>
        <mesh geometry={geos.pawn} position={[-0.16, 0, 0.36]} raycast={() => null}>
          <meshStandardMaterial color={tones.black} roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}
