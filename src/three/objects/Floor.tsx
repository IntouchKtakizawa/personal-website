import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { ShaderMaterial, UniformsLib, UniformsUtils, Vector2, Color, MathUtils } from "three";
import { floorFragment, floorVertex } from "../shaders/floor";
import { usePalette, useBudget, useReducedMotion } from "../context";
import { live } from "../../state/store";
import { stations, STATION_SPACING } from "../cameras/stations";

const LENGTH = STATION_SPACING * (stations.length + 1);

/** One continuous floor under every station, plus a shadow catcher. */
export function Floor() {
  const palette = usePalette();
  const budget = useBudget();
  const reduced = useReducedMotion();
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: floorVertex,
        fragmentShader: floorFragment,
        fog: true,
        uniforms: UniformsUtils.merge([
          UniformsLib.fog,
          {
            uFloor: { value: new Color() },
            uGrid: { value: new Color() },
            uAccent: { value: new Color() },
            uFocus: { value: new Vector2() },
            uTime: { value: 0 },
            uPool: { value: 1 },
            uScan: { value: 1 },
          },
        ]),
      }),
    [],
  );

  useFrame((state) => {
    const u = material.uniforms;
    u.uFloor.value.copy(palette.floor);
    u.uGrid.value.copy(palette.grid);
    u.uAccent.value.copy(palette.accent);
    u.uTime.value = reduced ? 0 : state.clock.elapsedTime;
    u.uScan.value = reduced ? 0 : 1;
    const z = -MathUtils.clamp(live.scroll, 0, stations.length - 1) * STATION_SPACING;
    u.uFocus.value.set(0, z);
  });

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -LENGTH / 2 + STATION_SPACING]} material={material}>
        <planeGeometry args={[140, LENGTH, 1, 1]} />
      </mesh>
      {budget.shadows && (
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, -LENGTH / 2 + STATION_SPACING]} receiveShadow>
          <planeGeometry args={[140, LENGTH, 1, 1]} />
          <shadowMaterial transparent opacity={0.32} />
        </mesh>
      )}
    </group>
  );
}
