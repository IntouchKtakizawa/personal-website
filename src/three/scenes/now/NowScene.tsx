import { useMemo, type ReactNode } from "react";
import { RoundedBox } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { next, now } from "../../../data/content";
import { nextLabels } from "../../../data/nowLabels";
import { Label } from "../../objects/Label";
import type { LabelOptions } from "../../objects/labelTexture";
import { useBudget, useThemeSpec } from "../../context";

// Now & next: two exhibition boards. The 3D layer carries only short,
// large labels (area names, numbers, headings). Every full sentence lives
// in the HTML plates beside it, so nothing here can overflow a board, and
// nothing important is readable only inside WebGL. Nothing animates: this
// board is edited by hand, not a live feed.

const BOARD_W = 2.7;
const TILE_W = BOARD_W - 0.36;
const GAP = 0.1;
const HEAD_H = 0.78;
const PAD = 0.22;
const TILES_H = 3.35; // identical content height on both boards
const BOARD_H = HEAD_H + TILES_H + PAD;
const noRay = () => null;

export default function NowScene() {
  // On narrow screens the HTML plates carry everything; the boards would be
  // too small to read, so the stage window collapses and the 3D stays empty.
  const narrow = useThree((s) => s.size.width < 700);
  if (narrow) return null;
  const activeTileH = (TILES_H - GAP * (now.length - 1)) / now.length;
  const plannedTileH = (TILES_H - GAP * (next.length - 1)) / next.length;
  return (
    <group position={[0, 0.05, 0]} scale={0.98}>
      <Board x={-1.62} rotY={0.1} title="ACTIVE" count={`${now.length} in progress`} tone="active">
        {now.map((n, i) => (
          <ActiveTile key={n.area} area={n.area} h={activeTileH} y={tileY(i, activeTileH)} />
        ))}
      </Board>
      <Board x={1.62} rotY={-0.1} title="PLANNED" count={`${next.length} aims`} tone="planned">
        {nextLabels.map((label, i) => (
          <PlannedTile key={label} index={i} label={label} h={plannedTileH} y={tileY(i, plannedTileH)} />
        ))}
      </Board>
    </group>
  );
}

/** Tile centre (board-local, top of tile stack at y = 0 header offset). */
const tileY = (i: number, h: number) => BOARD_H - HEAD_H - h / 2 - i * (h + GAP);

function Board({ x, rotY, title, count, tone, children }: { x: number; rotY: number; title: string; count: string; tone: "active" | "planned"; children: ReactNode }) {
  const spec = useThemeSpec();
  const budget = useBudget();
  const active = tone === "active";
  const color = active ? spec.accent : spec.amber;
  const headOpts = useMemo<LabelOptions>(() => ({ font: '700 {size}px ui-monospace, "SF Mono", Menlo, monospace', size: 72, padding: 4 }), []);
  const subOpts = useMemo<LabelOptions>(() => ({ font: '500 {size}px ui-monospace, "SF Mono", Menlo, monospace', size: 56, padding: 4 }), []);
  return (
    <group position={[x, 0, active ? 0 : -0.15]} rotation-y={rotY}>
      {/* plinth */}
      <RoundedBox args={[BOARD_W * 0.78, 0.16, 0.7]} radius={0.04} smoothness={2} position={[0, 0.08, 0.02]} castShadow={budget.shadows} receiveShadow={budget.shadows} raycast={noRay}>
        <meshStandardMaterial color={spec.frame} roughness={0.7} metalness={0.3} />
      </RoundedBox>
      {/* board body */}
      <RoundedBox args={[BOARD_W, BOARD_H, 0.12]} radius={0.06} smoothness={3} position={[0, 0.16 + BOARD_H / 2, -0.05]} castShadow={budget.shadows} receiveShadow={budget.shadows} raycast={noRay}>
        <meshStandardMaterial color={spec.frame} roughness={spec.frameRough} metalness={0.3} />
      </RoundedBox>
      <group position={[0, 0.16, 0.02]}>
        {/* header */}
        <mesh position={[-TILE_W / 2 + 0.07, BOARD_H - 0.27, 0.005]} raycast={noRay}>
          {active ? <circleGeometry args={[0.07, 24]} /> : <ringGeometry args={[0.05, 0.072, 24]} />}
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
        <Label text={title} options={headOpts} height={0.27} color={color} anchorX="left" position={[-TILE_W / 2 + 0.2, BOARD_H - 0.27, 0.006]} raycast={noRay} />
        <Label text={count} options={subOpts} height={0.17} color={spec.ink} opacity={0.75} anchorX="left" position={[-TILE_W / 2 + 0.2, BOARD_H - 0.55, 0.006]} raycast={noRay} />
        <mesh position={[0, BOARD_H - HEAD_H + 0.05, 0.005]} raycast={noRay}>
          <planeGeometry args={[TILE_W, 0.014]} />
          <meshBasicMaterial color={color} transparent opacity={active ? 0.85 : 0.55} toneMapped={false} />
        </mesh>
        {children}
      </group>
    </group>
  );
}

function ActiveTile({ area, h, y }: { area: string; h: number; y: number }) {
  const spec = useThemeSpec();
  const opts = useMemo<LabelOptions>(() => ({ font: '700 {size}px ui-monospace, "SF Mono", Menlo, monospace', size: 64, padding: 4 }), []);
  return (
    <group position={[0, y, 0.02]}>
      <RoundedBox args={[TILE_W, h, 0.07]} radius={0.03} smoothness={2} raycast={noRay}>
        <meshStandardMaterial color={spec.clay} roughness={0.6} metalness={0.15} />
      </RoundedBox>
      <mesh position={[-TILE_W / 2 + 0.06, 0, 0.037]} raycast={noRay}>
        <planeGeometry args={[0.03, h - 0.16]} />
        <meshBasicMaterial color={spec.accent} toneMapped={false} />
      </mesh>
      <Label text={area} options={opts} height={Math.min(0.3, h * 0.5)} color={spec.ink} anchorX="left" position={[-TILE_W / 2 + 0.2, 0, 0.04]} raycast={noRay} />
    </group>
  );
}

function PlannedTile({ index, label, h, y }: { index: number; label: string; h: number; y: number }) {
  const spec = useThemeSpec();
  const num = useMemo<LabelOptions>(() => ({ font: '700 {size}px ui-monospace, "SF Mono", Menlo, monospace', size: 64, padding: 4 }), []);
  const txt = useMemo<LabelOptions>(() => ({ font: '600 {size}px ui-monospace, "SF Mono", Menlo, monospace', size: 60, padding: 4 }), []);
  return (
    <group position={[0, y, 0.02]}>
      <RoundedBox args={[TILE_W, h, 0.05]} radius={0.03} smoothness={2} raycast={noRay}>
        <meshStandardMaterial color={spec.clay} roughness={0.75} transparent opacity={0.6} />
      </RoundedBox>
      {/* dashed border: four thin bars read as "not built yet" without dozens of instances */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, (s * h) / 2, 0.028]} raycast={noRay}>
          <planeGeometry args={[TILE_W, 0.014]} />
          <meshBasicMaterial color={spec.amber} transparent opacity={0.5} toneMapped={false} />
        </mesh>
      ))}
      <Label text={String(index + 1).padStart(2, "0")} options={num} height={0.3} color={spec.amber} anchorX="left" position={[-TILE_W / 2 + 0.16, 0, 0.032]} raycast={noRay} />
      <Label text={label} options={txt} height={0.24} color={spec.ink} anchorX="left" position={[-TILE_W / 2 + 0.78, 0, 0.032]} raycast={noRay} />
    </group>
  );
}
