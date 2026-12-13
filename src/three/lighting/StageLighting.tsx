import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { Color, DirectionalLight, Fog, HemisphereLight, MathUtils, Object3D, PointLight } from "three";
import { theatreFill } from "./theatreFill";
import { live } from "../../state/store";
import { usePalette, useBudget } from "../context";
import { stationIndex, stations } from "../cameras/stations";
import { useUi } from "../../hooks/useStore";

/** Mood weight (0..1) for one mood at the current scroll position. */
export function moodWeight(mood: 1 | 2) {
  const t = live.scroll;
  let w = 0;
  stations.forEach((s, i) => {
    if (s.mood === mood) w = Math.max(w, 1 - Math.min(1, Math.abs(t - i) * 1.25));
  });
  return w;
}

/**
 * Background, fog, ambient and key light for the whole stage. The key light
 * (the only shadow caster) follows the nearest station, so one small shadow
 * map serves every scene. Environment reflections come from procedural
 * light-formers rendered once into a cube map: no HDRI download.
 */
export function StageLighting() {
  const palette = usePalette();
  const budget = useBudget();
  const theme = useUi((s) => s.theme);
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  const key = useRef<DirectionalLight>(null);
  const shadowState = useRef({ station: -1, n: 0 });
  const hemi = useRef<HemisphereLight>(null);
  const fill = useRef<PointLight>(null);
  const theatreOrigin = stations[stationIndex("theatre")].origin;
  const target = useMemo(() => new Object3D(), []);
  const bg = useMemo(() => new Color(), []);
  const fog = useMemo(() => new Fog("#12110f", 16, 62), []);
  const theatreDark = useMemo(() => new Color("#070605"), []);

  useEffect(() => {
    scene.add(target);
    scene.fog = fog;
    scene.background = bg;
    return () => {
      scene.remove(target);
      scene.fog = null;
      scene.background = null;
    };
  }, [scene, target, fog, bg]);

  // The shadow map is redrawn on demand, not every frame: it is a second pass
  // over every shadow caster. It refreshes when the key light moves to a new
  // station and every `shadowEvery` frames after that (animated casters stay
  // convincing; static ones cost nothing).
  const shadowEvery = budget.shadowMapSize >= 1024 ? 1 : 3;
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    return () => {
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl]);

  useFrame(() => {
    const theatre = moodWeight(1);
    const music = moodWeight(2);
    const darkHouse = theme === "dark" ? theatre * 0.85 : theatre * 0.35;

    bg.copy(palette.bg).lerp(theatreDark, darkHouse);
    if (theme === "light") bg.lerp(palette.fog, 0.5);
    fog.color.copy(bg);
    fog.near = 14 + theatre * 6;
    fog.far = 58 + theatre * 10;

    const i = MathUtils.clamp(Math.round(live.scroll), 0, stations.length - 1);
    const o = stations[i].origin;
    const sh = shadowState.current;
    if (i !== sh.station || ++sh.n >= shadowEvery) {
      gl.shadowMap.needsUpdate = true;
      sh.station = i;
      sh.n = 0;
    }
    if (key.current) {
      key.current.position.set(o[0] + 6, o[1] + 10, o[2] + 7);
      target.position.set(o[0], o[1], o[2]);
      key.current.target = target;
      key.current.color.copy(palette.key);
      key.current.intensity = palette.keyIntensity * (1 - theatre * 0.8) * (1 - music * 0.25);
    }
    if (hemi.current) {
      hemi.current.color.copy(palette.fill);
      hemi.current.groundColor.copy(palette.ground);
      hemi.current.intensity = palette.fillIntensity * (1 - darkHouse * 0.7);
    }
    scene.environmentIntensity = palette.envIntensity * (1 - darkHouse * 0.6);
    if (fill.current) {
      fill.current.color.copy(theatreFill.color);
      fill.current.intensity = theatreFill.intensity;
    }
  });

  return (
    <>
      <hemisphereLight ref={hemi} />
      {/* Always present (intensity 0 away from the Theatre) so the light count, and with it every shader program, never changes. */}
      <pointLight ref={fill} position={[theatreOrigin[0], theatreOrigin[1] + 3.2, theatreOrigin[2] + 4.4]} distance={14} decay={2} intensity={0} />
      <directionalLight
        ref={key}
        castShadow={budget.shadows}
        shadow-mapSize={[budget.shadowMapSize, budget.shadowMapSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-camera-near={1}
        shadow-camera-far={40}
      />
      <Environment key={theme} resolution={128} frames={1}>
        <color attach="background" args={[theme === "dark" ? "#0b0a09" : "#d8d0c2"]} />
        <Lightformer form="rect" intensity={theme === "dark" ? 2.2 : 3} position={[0, 5, -6]} scale={[12, 2, 1]} color="#fff3e2" />
        <Lightformer form="rect" intensity={theme === "dark" ? 1.2 : 2} position={[-6, 2, 2]} rotation-y={Math.PI / 2} scale={[6, 4, 1]} color={theme === "dark" ? "#74d9a1" : "#ffffff"} />
        <Lightformer form="rect" intensity={1.4} position={[6, 2, 2]} rotation-y={-Math.PI / 2} scale={[6, 4, 1]} color={theme === "dark" ? "#f2ad52" : "#fff1dc"} />
        <Lightformer form="ring" intensity={2} position={[0, 8, 4]} rotation-x={Math.PI / 2} scale={4} color="#ffffff" />
      </Environment>
    </>
  );
}
