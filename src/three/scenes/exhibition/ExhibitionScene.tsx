import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Vector3, type Group } from "three";
import { exhibited } from "../../../components/projects/projectUtils";
import { ProjectScreen } from "../../objects/ProjectScreen";
import { useBudget, useReducedMotion, useSlot, useThemeSpec } from "../../context";
import { store, live } from "../../../state/store";
import { cameraFocus } from "../../cameras/focus";
import { stationIndex } from "../../cameras/stations";

const RADIUS = 3.3;
const STEP = (Math.PI * 2) / exhibited.length;
const v = new Vector3();

/**
 * Projects: every screenshot on a slowly turning carousel. Selecting a
 * project (3D click or any HTML "Inspect"/chip button) turns the ring so
 * that screen faces the visitor, lifts it, and dims the rest; the camera
 * moves in. Closing the panel releases it.
 */
export function ExhibitionScene() {
  const ring = useRef<Group>(null);
  const screens = useRef<(Group | null)[]>([]);
  const angle = useRef(0);
  const slot = useSlot();
  const reduced = useReducedMotion();
  const spec = useThemeSpec();
  const budget = useBudget();
  const index = stationIndex("work");

  useFrame((_, dt) => {
    if (!slot.current.visible || !ring.current) return;
    const s = store.get();
    const fi = exhibited.findIndex((p) => p.id === s.focusedProject);
    const hi = exhibited.findIndex((p) => p.id === s.hoveredProject);
    const target = fi >= 0 ? fi : hi;
    if (target >= 0) {
      // Shortest way round to bring the target to the front.
      const want = -target * STEP;
      const diff = MathUtils.euclideanModulo(want - angle.current + Math.PI, Math.PI * 2) - Math.PI;
      angle.current += diff * Math.min(1, dt * (reduced ? 30 : 3.2));
    } else if (!reduced) {
      angle.current -= dt * 0.06;
    }
    ring.current.rotation.y = angle.current;

    screens.current.forEach((g, i) => {
      if (!g) return;
      const lift = i === fi ? 1 : 0;
      g.position.z = MathUtils.damp(g.position.z, RADIUS + lift * 1.1, 4, dt);
      g.position.y = MathUtils.damp(g.position.y, 1.35 + lift * 0.15, 4, dt);
    });

    // Camera: close in on the focused screen while at this station.
    const here = Math.abs(live.scroll - index) < 0.5;
    if (here && fi >= 0 && screens.current[fi]) {
      screens.current[fi]!.getWorldPosition(v);
      cameraFocus.look.set(v.x, v.y, v.z);
      cameraFocus.eye.set(v.x * 1.02, v.y + 0.1, v.z + 3.8);
      cameraFocus.target = 1;
    } else if (here && cameraFocus.target === 1) {
      cameraFocus.target = 0;
    }
  });

  return (
    <group>
      <group ref={ring} position-z={-RADIUS + 1.2}>
        {exhibited.map((p, i) => (
          <group key={p.id} rotation-y={i * STEP}>
            <group ref={(g) => (screens.current[i] = g)} position={[0, 1.35, RADIUS]}>
              <ProjectScreen project={p} width={p.size === "flagship" ? 2.5 : 2.1} delay={i * 0.1} />
            </group>
          </group>
        ))}
      </group>
      {/* Turntable and rails. */}
      <mesh position={[0, 0.04, -RADIUS + 1.2]} receiveShadow={budget.shadows}>
        <cylinderGeometry args={[RADIUS + 0.6, RADIUS + 0.8, 0.08, budget.segments * 2]} />
        <meshStandardMaterial color={spec.frame} roughness={0.55} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.085, -RADIUS + 1.2]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[RADIUS + 0.52, RADIUS + 0.56, budget.segments * 3]} />
        <meshBasicMaterial color={spec.accent} toneMapped={false} />
      </mesh>
    </group>
  );
}
