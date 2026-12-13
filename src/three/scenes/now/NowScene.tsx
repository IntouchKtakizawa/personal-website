import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { RoundedBox } from "@react-three/drei";
import { InstancedMesh, Object3D } from "three";
import { next, now } from "../../../data/content";
import { Label } from "../../objects/Label";
import type { LabelOptions } from "../../objects/labelTexture";
import { useBudget, useThemeSpec } from "../../context";
import { wrapWords } from "../education/wrap";

// Now & next: a static "dashboard" sculpture. Two separate racks: ACTIVE
// (solid tiles, green accent) with the real `now` items, and PLANNED
// (hollow, dashed amber tiles) with the real `next` goals. Nothing
// animates: this board is edited by hand, not a live feed.

const BOARD_W = 2.15;
const TILE_W = 1.93;
const noRay = () => null;

const ACTIVE_TILE_H = 0.36;
const PLANNED_TILE_H = 0.46;
const GAP = 0.07;

const plannedLines = next.map((n) => wrapWords(n, 40));
const activeLines = now.map((n) => wrapWords(n.text, 34));
// Scale so both racks sit inside the stage window from this station's eye
// (projected: x within about ±0.5, y within about ±0.55 of the frame).
const SCALE = 0.78;

export default function NowScene() {
  const activeH = now.length * ACTIVE_TILE_H + (now.length - 1) * GAP;
  const plannedH = next.length * PLANNED_TILE_H + (next.length - 1) * GAP;
  const top = 2.95;
  return (
    <group scale={SCALE}>
      <Board x={-1.22} rotY={0.2} title="ACTIVE" tone="active" top={top} contentH={activeH}>
        {now.map((n, i) => (
          <ActiveTile key={n.area} area={n.area} text={n.text} lines={activeLines[i]} y={top - 0.42 - ACTIVE_TILE_H / 2 - i * (ACTIVE_TILE_H + GAP)} />
        ))}
      </Board>
      <Board x={1.22} rotY={-0.08} title="PLANNED" tone="planned" top={top} contentH={plannedH}>
        {plannedLines.map((lines, i) => (
          <PlannedTile key={next[i]} index={i} lines={lines} text={next[i]} y={top - 0.42 - PLANNED_TILE_H / 2 - i * (PLANNED_TILE_H + GAP)} />
        ))}
        <PlannedDashes top={top} />
      </Board>
    </group>
  );
}

function Board({ x, rotY, title, tone, top, contentH, children }: { x: number; rotY: number; title: string; tone: "active" | "planned"; top: number; contentH: number; children: ReactNode }) {
  const spec = useThemeSpec();
  const budget = useBudget();
  const h = contentH + 0.6;
  const cy = top - h / 2 + 0.06;
  const active = tone === "active";
  const color = active ? spec.accent : spec.amber;
  const headOpts = useMemo<LabelOptions>(() => ({ font: '700 {size}px ui-monospace, "SF Mono", Menlo, monospace', size: 64 }), []);
  return (
    <group position={[x, 0, active ? 0 : -0.25]} rotation-y={rotY}>
      {/* back panel on a low foot */}
      <RoundedBox args={[BOARD_W, h, 0.08]} radius={0.04} smoothness={3} position={[0, cy, -0.06]} castShadow={budget.shadows} receiveShadow={budget.shadows} raycast={noRay}>
        <meshStandardMaterial color={spec.frame} roughness={spec.frameRough} metalness={0.25} />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (BOARD_W / 2 - 0.25), (cy - h / 2) / 2, -0.06]} raycast={noRay}>
          <boxGeometry args={[0.05, cy - h / 2, 0.05]} />
          <meshStandardMaterial color={spec.frame} roughness={spec.frameRough} metalness={0.45} />
        </mesh>
      ))}
      <RoundedBox args={[BOARD_W * 0.7, 0.05, 0.42]} radius={0.02} smoothness={2} position={[0, 0.025, -0.06]} receiveShadow={budget.shadows} raycast={noRay}>
        <meshStandardMaterial color={spec.frame} roughness={0.8} metalness={0.2} />
      </RoundedBox>

      {/* header: status lamp (steady, never blinks) and title */}
      <group position={[-TILE_W / 2 + 0.06, top - 0.2, 0]}>
        {active ? (
          <mesh raycast={noRay}>
            <circleGeometry args={[0.045, 24]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        ) : (
          <mesh raycast={noRay}>
            <ringGeometry args={[0.032, 0.045, 24]} />
            <meshBasicMaterial color={color} transparent opacity={0.8} toneMapped={false} />
          </mesh>
        )}
        <Label text={title} options={headOpts} height={0.17} color={color} anchorX="left" position={[0.08, 0, 0.001]} raycast={noRay} />
      </group>
      <mesh position={[0, top - 0.33, 0.001]} raycast={noRay}>
        <planeGeometry args={[TILE_W, 0.006]} />
        <meshBasicMaterial color={color} transparent opacity={active ? 0.7 : 0.4} toneMapped={false} />
      </mesh>
      {children}
    </group>
  );
}

function ActiveTile({ area, text, lines, y }: { area: string; text: string; lines: string[]; y: number }) {
  const spec = useThemeSpec();
  const opts = useMemo<LabelOptions>(() => ({ lines, size: 56 }), [lines]);
  const h = 0.075 * lines.length + 0.05;
  return (
    <group position={[0, y, 0.02]}>
      <RoundedBox args={[TILE_W, ACTIVE_TILE_H, 0.05]} radius={0.02} smoothness={2} raycast={noRay}>
        <meshStandardMaterial color={spec.clay} roughness={0.72} />
      </RoundedBox>
      <mesh position={[-TILE_W / 2 + 0.035, 0, 0.026]} raycast={noRay}>
        <planeGeometry args={[0.018, ACTIVE_TILE_H - 0.08]} />
        <meshBasicMaterial color={spec.accent} toneMapped={false} />
      </mesh>
      <Label text={area} height={0.1} color={spec.ink} anchorX="left" position={[-TILE_W / 2 + 0.05, 0, 0.027]} raycast={noRay} />
      <Label text={text} options={opts} height={h} color={spec.ink} opacity={0.72} anchorX="left" position={[-TILE_W / 2 + 0.43, 0, 0.027]} raycast={noRay} />
    </group>
  );
}

function PlannedTile({ index, lines, text, y }: { index: number; lines: string[]; text: string; y: number }) {
  const spec = useThemeSpec();
  const opts = useMemo<LabelOptions>(() => ({ lines, size: 56 }), [lines]);
  const h = 0.075 * lines.length + 0.05;
  return (
    <group position={[0, y, 0.02]}>
      <RoundedBox args={[TILE_W, PLANNED_TILE_H, 0.03]} radius={0.015} smoothness={2} raycast={noRay}>
        <meshStandardMaterial color={spec.clay} roughness={0.8} transparent opacity={0.45} />
      </RoundedBox>
      <Label text={String(index + 1).padStart(2, "0")} height={0.1} color={spec.amber} opacity={0.85} anchorX="left" position={[-TILE_W / 2 + 0.03, 0, 0.02]} raycast={noRay} />
      <Label text={text} options={opts} height={h} color={spec.ink} opacity={0.68} anchorX="left" position={[-TILE_W / 2 + 0.2, 0, 0.02]} raycast={noRay} />
    </group>
  );
}

/** Dashed amber outlines around every planned tile, one instanced mesh. */
function PlannedDashes({ top }: { top: number }) {
  const spec = useThemeSpec();
  const mesh = useRef<InstancedMesh>(null);
  const dash = 0.055;
  const step = 0.1;
  const transforms = useMemo(() => {
    const out: [number, number, boolean][] = [];
    for (let i = 0; i < next.length; i++) {
      const cy = top - 0.42 - PLANNED_TILE_H / 2 - i * (PLANNED_TILE_H + GAP);
      const hw = TILE_W / 2 + 0.012;
      const hh = PLANNED_TILE_H / 2 + 0.012;
      for (let x = -hw + dash / 2; x <= hw - dash / 2 + 1e-6; x += step) {
        out.push([x, cy + hh, true], [x, cy - hh, true]);
      }
      for (let yy = -hh + dash / 2; yy <= hh - dash / 2 + 1e-6; yy += step) {
        out.push([-hw, cy + yy, false], [hw, cy + yy, false]);
      }
    }
    return out;
  }, [top]);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const d = new Object3D();
    transforms.forEach(([x, y, horizontal], i) => {
      d.position.set(x, y, 0.04);
      d.rotation.set(0, 0, horizontal ? 0 : Math.PI / 2);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [transforms]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, transforms.length]} raycast={noRay}>
      <planeGeometry args={[dash, 0.008]} />
      <meshBasicMaterial color={spec.amber} transparent opacity={0.6} toneMapped={false} />
    </instancedMesh>
  );
}
