import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { Color, Group, MathUtils, ShaderMaterial, Vector2, type Mesh } from "three";
import type { Project } from "../../data/types";
import { shotOf } from "../../components/projects/projectUtils";
import { screenFragment, screenVertex } from "../shaders/screen";
import { useScreenTexture } from "./useScreenTexture";
import { usePalette, useBudget, useReducedMotion, useSlot, useThemeSpec } from "../context";
import { live, store } from "../../state/store";
import { onStage, setCursor } from "../interaction";
import { Label } from "./Label";
import { PALETTES } from "../palette";
import { useUi } from "../../hooks/useStore";

const toneColor: Record<string, string> = { live: "#74d9a1", building: "#f2ad52", early: "#9cc4f2", archived: "#918a7c" };
export const SCREEN_ASPECT = 1.6;

interface Props {
  project: Project;
  width: number;
  /** Called every frame with this screen's group, for layout animation. */
  animate?: (g: Group, t: number, hovered: number) => void;
  /** Delay (s) before the reveal starts. */
  delay?: number;
  showLabel?: boolean;
}

/**
 * A project shown as a physical display: rounded bezel, self-lit screen with
 * the real screenshot, a glass front that catches the environment, a status
 * LED in the project's status colour, and a nameplate. Hover lifts it; a
 * click opens the same detail panel as the HTML "Inspect" button.
 */
export function ProjectScreen({ project, width, animate, delay = 0, showLabel = true }: Props) {
  const palette = usePalette();
  const budget = useBudget();
  const reduced = useReducedMotion();
  const theme = useUi((s) => s.theme);
  const spec = useThemeSpec();
  const slot = useSlot();
  const shot = shotOf(project);
  const tex = useScreenTexture(shot?.src);
  const group = useRef<Group>(null);
  const inner = useRef<Group>(null);
  const glass = useRef<Mesh>(null);
  const hover = useRef(0);
  const pointerOver = useRef(false);
  const born = useRef<number | null>(null);
  const height = width / SCREEN_ASPECT;
  const depth = width * 0.035;

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: screenVertex,
        fragmentShader: screenFragment,
        uniforms: {
          uMap: { value: null },
          uHasMap: { value: 0 },
          uReveal: { value: 0 },
          uHover: { value: 0 },
          uDim: { value: 0 },
          uTime: { value: 0 },
          uAccent: { value: new Color("#74d9a1") },
          uBlank: { value: new Color("#0d100e") },
          uCover: { value: new Vector2(1, 1) },
        },
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  useEffect(() => {
    material.uniforms.uMap.value = tex;
    material.uniforms.uHasMap.value = tex ? 1 : 0;
    if (tex && shot) {
      const ia = shot.width / shot.height;
      material.uniforms.uCover.value.set(ia > SCREEN_ASPECT ? SCREEN_ASPECT / ia : 1, ia > SCREEN_ASPECT ? 1 : ia / SCREEN_ASPECT);
      born.current = null;
    }
  }, [tex, material, shot]);

  useFrame((state, dt) => {
    if (!slot.current.visible) return;
    const t = state.clock.elapsedTime;
    const s = store.get();
    const hot = pointerOver.current || s.hoveredProject === project.id;
    hover.current = MathUtils.damp(hover.current, hot ? 1 : 0, 8, dt);
    const u = material.uniforms;
    u.uTime.value = t;
    u.uHover.value = hover.current;
    u.uAccent.value.copy(palette.accent);
    const focused = s.focusedProject;
    u.uDim.value = MathUtils.damp(u.uDim.value, focused && focused !== project.id ? 1 : 0, 5, dt);

    // Reveal once the texture is in (and the intro has handed over).
    if (tex) {
      if (born.current === null) born.current = t + delay;
      const k = reduced ? 1 : MathUtils.clamp((t - born.current) / 1.4, 0, 1);
      u.uReveal.value = k;
    }

    if (inner.current) {
      inner.current.position.z = hover.current * width * 0.06;
      const tilt = reduced ? 0 : 1;
      inner.current.rotation.y = MathUtils.damp(inner.current.rotation.y, live.pointer.x * 0.06 * hover.current * tilt, 6, dt);
      inner.current.rotation.x = MathUtils.damp(inner.current.rotation.x, -live.pointer.y * 0.05 * hover.current * tilt, 6, dt);
    }
    if (group.current && animate) animate(group.current, t, hover.current);
  });

  const over = (e: ThreeEvent<PointerEvent>) => {
    if (!onStage(e)) return;
    e.stopPropagation();
    pointerOver.current = true;
    setCursor(true);
  };
  const out = () => {
    pointerOver.current = false;
    setCursor(false);
  };
  const click = (e: ThreeEvent<MouseEvent>) => {
    if (!onStage(e)) return;
    e.stopPropagation();
    store.set({ focusedProject: project.id });
  };

  return (
    <group ref={group}>
      <group ref={inner}>
        <RoundedBox
          args={[width + width * 0.05, height + width * 0.05, depth]}
          radius={width * 0.018}
          smoothness={budget.segments > 24 ? 4 : 2}
          position-z={-depth / 2}
          castShadow={budget.shadows}
          onPointerOver={over}
          onPointerOut={out}
          onClick={click}
        >
          <meshStandardMaterial color={spec.frame} roughness={spec.frameRough} metalness={0.55} envMapIntensity={1} />
        </RoundedBox>
        <mesh material={material} position-z={0.002} onPointerOver={over} onPointerOut={out} onClick={click}>
          <planeGeometry args={[width, height]} />
        </mesh>
        {budget.reflections && (
          <mesh ref={glass} position-z={0.006} raycast={() => null}>
            <planeGeometry args={[width, height]} />
            <meshPhysicalMaterial color="#ffffff" transparent opacity={0.07} roughness={0.08} metalness={0} clearcoat={1} envMapIntensity={1.4} depthWrite={false} />
          </mesh>
        )}
        <mesh position={[width * 0.44, -height / 2 - width * 0.012, 0.004]} raycast={() => null}>
          <planeGeometry args={[width * 0.06, width * 0.006]} />
          <meshBasicMaterial color={toneColor[project.status.tone]} toneMapped={false} />
        </mesh>
      </group>
      {showLabel && (
        <Label
          text={project.title}
          height={width * 0.055}
          color={PALETTES[theme].ink}
          opacity={0.82}
          anchorX="left"
          position={[-width / 2, -height / 2 - width * 0.07, 0.01]}
          raycast={() => null}
          options={{ size: 56, font: '500 {size}px ui-monospace, "SF Mono", Menlo, monospace', padding: 6 }}
        />
      )}
    </group>
  );
}
