import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { HalfFloatType, Vector2 } from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { gradeShader } from "../shaders/grade";
import { usePalette, useReducedMotion } from "../context";
import { moodWeight } from "../lighting/StageLighting";
import { useUi } from "../../hooks/useStore";

/**
 * Selective post-processing for the Ultra and High tiers: bloom only picks
 * up what is genuinely bright (screens, beams, LEDs), then a light grade.
 * Uses three's own EffectComposer, so no extra dependency. Taking over the
 * render loop at priority 1 replaces R3F's default render.
 */
export function PostFX() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const palette = usePalette();
  const reduced = useReducedMotion();
  const theme = useUi((s) => s.theme);

  const { composer, bloom, grade } = useMemo(() => {
    const composer = new EffectComposer(gl);
    composer.renderTarget1.texture.type = HalfFloatType;
    composer.renderTarget2.texture.type = HalfFloatType;
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new Vector2(256, 256), 0.5, 0.6, 0.82);
    composer.addPass(bloom);
    const grade = new ShaderPass(gradeShader);
    composer.addPass(grade);
    composer.addPass(new OutputPass());
    return { composer, bloom, grade };
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setPixelRatio(dpr);
    composer.setSize(size.width, size.height);
    // Bloom at half resolution is visually identical and a quarter the cost.
    bloom.setSize((size.width * dpr) / 2, (size.height * dpr) / 2);
  }, [composer, bloom, size, dpr]);

  useEffect(() => () => composer.dispose(), [composer]);

  useFrame((state) => {
    const theatre = moodWeight(1);
    bloom.strength = palette.bloom * (1 + theatre * 0.8);
    bloom.threshold = theme === "dark" ? 0.78 - theatre * 0.18 : 0.92;
    grade.uniforms.uTime.value = reduced ? 0 : state.clock.elapsedTime % 100;
    grade.uniforms.uVignette.value = theme === "dark" ? 0.38 + theatre * 0.25 : 0.18;
    grade.uniforms.uGrain.value = theme === "dark" ? 0.03 : 0.018;
    composer.render();
  }, 1);

  return null;
}
