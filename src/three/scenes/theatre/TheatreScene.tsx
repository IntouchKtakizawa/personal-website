// The miniature theatre: proscenium, drapes, cyclorama, a lighting bar of six
// fixtures and their beams in the haze. Everything is driven by the shared
// lighting desk (the same one the HTML console and SVG fallback use), so
// firing a cue crossfades levels, colours and focus here in real time.

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PointLight,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  SRGBColorSpace,
  UniformsLib,
  UniformsUtils,
  Vector2,
  Vector3,
} from "three";
import { desk, type Look } from "../../../animations/lightingDesk";
import { useUi } from "../../../hooks/useStore";
import { useBudget, useReducedMotion, useSlot, useThemeSpec } from "../../context";
import { Label } from "../../objects/Label";
import { MAX_FIXTURES, beamFragment, cycFragment, deckFragment, worldVertex } from "./theatreShaders";

// Stage geometry, in metres from the station origin.
const DECK_TOP = 0.62;
const DECK_W = 7.2;
const DECK_D = 3.8; // z from -2.3 (upstage) to 1.5 (apron edge)
const DECK_Z = -0.4;
const PROS_W = 8.4;
const PROS_H = 4.6;
const BAR_Y = 4.25;
const BAR_Z = 1.9;
const FIXTURE_X = [-2.75, -1.65, -0.55, 0.55, 1.65, 2.75];

const tmpColor = new Color();
const DOWN = new Vector3(0, -1, 0);

function setFromDesk(target: Color, rgb: [number, number, number], scale: number) {
  return target.setRGB(rgb[0], rgb[1], rgb[2], SRGBColorSpace).multiplyScalar(scale);
}

/** Pool radius on the floor for a fixture's zoom (0 narrow .. 1 wide). */
const poolRadius = (zoom: number) => 0.32 + zoom * 1.45;

/** Folded drape: a plane with sine folds baked into its vertices once. */
function useDrapeGeometry(width: number, height: number, folds: number, depth: number, segments: number) {
  return useMemo(() => {
    const g = new PlaneGeometry(width, height, segments, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const t = (x / width + 0.5) * folds * Math.PI * 2;
      pos.setZ(i, Math.sin(t) * depth + Math.sin(t * 2.3) * depth * 0.18);
    }
    g.computeVertexNormals();
    return g;
  }, [width, height, folds, depth, segments]);
}

export default function TheatreScene() {
  const spec = useThemeSpec();
  const budget = useBudget();
  const reduced = useReducedMotion();
  const slot = useSlot();
  const invalidate = useThree((s) => s.invalidate);
  const cue = useUi((s) => s.theatreCue);
  const light = spec.bg === "#f3efe6";

  // ── materials driven by the desk ──────────────────────────────────────
  const deck = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: worldVertex,
        fragmentShader: deckFragment,
        fog: true,
        uniforms: UniformsUtils.merge([
          UniformsLib.fog,
          {
            uBase: { value: new Color() },
            uSeam: { value: new Color() },
            uWash: { value: new Color() },
            uAmbient: { value: 0.12 },
            uCol: { value: Array.from({ length: MAX_FIXTURES }, () => new Color()) },
            uPos: { value: Array.from({ length: MAX_FIXTURES }, () => new Vector2()) },
            uRad: { value: new Array(MAX_FIXTURES).fill(1) },
          },
        ]),
      }),
    [],
  );
  const cyc = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: worldVertex,
        fragmentShader: cycFragment,
        fog: true,
        uniforms: UniformsUtils.merge([UniformsLib.fog, { uBase: { value: new Color() }, uCyc: { value: new Color() }, uWash: { value: new Color() } }]),
      }),
    [],
  );
  const beamGeo = useMemo(() => {
    // Unit cone: apex (lens) at the origin, opening downwards to radius 1 at y = -1.
    const g = new CylinderGeometry(0.06, 1, 1, Math.max(16, Math.round(budget.segments * 0.5)), 1, true);
    g.translate(0, -0.5, 0);
    return g;
  }, [budget.segments]);
  const beams = useMemo(
    () =>
      FIXTURE_X.map(
        () =>
          new ShaderMaterial({
            vertexShader: worldVertex,
            fragmentShader: beamFragment,
            transparent: true,
            depthWrite: false,
            blending: AdditiveBlending,
            side: DoubleSide,
            uniforms: { uColor: { value: new Color() }, uLevel: { value: 0 }, uTime: { value: 0 } },
          }),
      ),
    [],
  );
  const lenses = useMemo(() => FIXTURE_X.map(() => new MeshBasicMaterial({ toneMapped: false })), []);
  const footlights = useMemo(() => new MeshBasicMaterial({ toneMapped: false }), []);
  const performer = useMemo(() => new MeshStandardMaterial({ roughness: 0.8 }), []);

  useEffect(
    () => () => {
      deck.dispose();
      cyc.dispose();
      beamGeo.dispose();
      beams.forEach((m) => m.dispose());
      lenses.forEach((m) => m.dispose());
      footlights.dispose();
      performer.dispose();
    },
    [deck, cyc, beamGeo, beams, lenses, footlights, performer],
  );

  // Theme colours for the set itself.
  useEffect(() => {
    deck.uniforms.uBase.value.set(light ? "#6b5a48" : "#3b3128");
    deck.uniforms.uSeam.value.set(light ? "#3f342a" : "#1a1612");
    cyc.uniforms.uBase.value.set(light ? "#3a342d" : "#1b1916");
    performer.color.set(light ? "#5d554b" : "#2b2824");
    invalidate();
  }, [light, deck, cyc, performer, invalidate]);

  // Under reduced motion the canvas renders on demand: keep frames coming
  // while a cue is fading, then stop.
  useEffect(() => {
    if (!reduced) return;
    let raf = 0;
    const tick = () => {
      invalidate();
      if (desk.progress(performance.now()) < 1) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [cue, reduced, invalidate]);

  // ── per-frame: sample the desk and push it everywhere ─────────────────
  const beamRefs = useRef<(Mesh | null)[]>([]);
  const headRefs = useRef<(Group | null)[]>([]);
  const performerRef = useRef<Group>(null);
  const fillRef = useRef<PointLight>(null);
  const fillColor = useMemo(() => new Color(), []);
  const q = useMemo(() => new Quaternion(), []);
  const dir = useMemo(() => new Vector3(), []);
  const from = useMemo(() => new Vector3(), []);
  const to = useMemo(() => new Vector3(), []);
  const perfLight = useMemo(() => new Color(), []);

  useFrame((state) => {
    if (!slot.current.visible) return;
    const look: Look = desk.sample(performance.now());
    const t = reduced ? 0 : state.clock.elapsedTime;

    setFromDesk(deck.uniforms.uWash.value, look.wash.color, look.wash.level * 0.55);
    cyc.uniforms.uWash.value.copy(deck.uniforms.uWash.value);
    setFromDesk(cyc.uniforms.uCyc.value, look.cyc.color, look.cyc.level);
    deck.uniforms.uAmbient.value = light ? 0.22 : 0.17;
    setFromDesk(footlights.color, look.wash.color, 0.15 + look.wash.level * 1.4);

    perfLight.copy(deck.uniforms.uWash.value).multiplyScalar(0.25);
    const haze = 0.25 + look.haze * 0.75;

    for (let i = 0; i < MAX_FIXTURES; i++) {
      const f = look.fixtures[i];
      const r = poolRadius(f.zoom);
      setFromDesk(deck.uniforms.uCol.value[i], f.color, f.level);
      deck.uniforms.uPos.value[i].set(f.focus[0], f.focus[1] - DECK_Z); // deck-local
      deck.uniforms.uRad.value[i] = r;

      // Aim the fixture head and stretch its beam from lens to focus point.
      from.set(FIXTURE_X[i], BAR_Y - 0.32, BAR_Z);
      to.set(f.focus[0], DECK_TOP, f.focus[1]);
      dir.subVectors(to, from);
      const len = dir.length();
      dir.normalize();
      q.setFromUnitVectors(DOWN, dir);
      const head = headRefs.current[i];
      if (head) head.quaternion.copy(q);
      const beam = beamRefs.current[i];
      if (beam) {
        beam.position.copy(from);
        beam.quaternion.copy(q);
        beam.scale.set(r, len, r);
        beam.visible = f.level > 0.01;
      }
      const m = beams[i];
      setFromDesk(m.uniforms.uColor.value, f.color, 1);
      m.uniforms.uLevel.value = f.level * haze * (light ? 0.55 : 0.42) * (budget.postfx ? 1 : 1.25);
      m.uniforms.uTime.value = t;
      setFromDesk(lenses[i].color, f.color, 0.08 + f.level * 2.2);

      // Light falling on the performer at centre stage (0, 0.35).
      const d = Math.hypot(f.focus[0], f.focus[1] - 0.35);
      const hit = d < r ? 1 - Math.pow(d / r, 2) * 0.6 : 0;
      if (hit > 0) perfLight.add(setFromDesk(tmpColor, f.color, f.level * hit * 0.32));
    }
    performer.emissive.copy(perfLight);

    // One soft light in front of the proscenium takes the colour of the
    // current look, so drapes, arch, chair and performer respond to every
    // cue and the set keeps depth even in dim looks. Cheap: no shadows.
    const fill = fillRef.current;
    if (fill) {
      fillColor.copy(deck.uniforms.uWash.value);
      let total = look.wash.level;
      for (let i = 0; i < MAX_FIXTURES; i++) {
        const f = look.fixtures[i];
        fillColor.add(setFromDesk(tmpColor, f.color, f.level * 0.16));
        total += f.level * 0.25;
      }
      const m = Math.max(fillColor.r, fillColor.g, fillColor.b, 1e-3);
      fill.color.copy(fillColor).multiplyScalar(1 / m);
      fill.intensity = (light ? 5 : 9) * Math.min(1.6, 0.25 + total) + 1.5;
    }

    const p = performerRef.current;
    if (p && !reduced) p.rotation.y = Math.sin(t * 0.35) * 0.18;
  });

  // ── static set ────────────────────────────────────────────────────────
  const drape = light ? "#7a2f33" : "#4d1d22";
  const drapeGeoSide = useDrapeGeometry(1.5, PROS_H - 0.2, 4.5, 0.09, Math.round(24 + budget.segments));
  const drapeGeoTop = useDrapeGeometry(PROS_W - 0.6, 0.75, 9, 0.06, Math.round(36 + budget.segments));
  useEffect(() => () => { drapeGeoSide.dispose(); drapeGeoTop.dispose(); }, [drapeGeoSide, drapeGeoTop]);

  return (
    <group>
      <pointLight ref={fillRef} position={[0, 3.2, 4.4]} distance={14} decay={2} intensity={6} />
      {/* Stage deck: riser, then the lit floor surface on top */}
      <RoundedBox args={[DECK_W + 0.3, DECK_TOP, DECK_D + 0.2]} radius={0.03} smoothness={2} position={[0, DECK_TOP / 2 - 0.005, DECK_Z]} receiveShadow castShadow={budget.shadows}>
        <meshStandardMaterial color={spec.frame} roughness={0.7} />
      </RoundedBox>
      <mesh material={deck} rotation-x={-Math.PI / 2} position={[0, DECK_TOP + 0.002, DECK_Z]} raycast={() => null}>
        <planeGeometry args={[DECK_W, DECK_D]} />
      </mesh>

      {/* Footlights along the apron edge */}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} material={footlights} position={[-3.2 + i * 0.8, DECK_TOP + 0.03, DECK_Z + DECK_D / 2 + 0.02]} raycast={() => null}>
          <boxGeometry args={[0.22, 0.04, 0.05]} />
        </mesh>
      ))}

      {/* Cyclorama */}
      <mesh material={cyc} position={[0, DECK_TOP + 2.05, DECK_Z - DECK_D / 2 - 0.05]} raycast={() => null}>
        <planeGeometry args={[DECK_W + 0.2, 4.1]} />
      </mesh>

      {/* Proscenium arch */}
      <group position={[0, 0, DECK_Z + DECK_D / 2 - 0.15]}>
        {[-1, 1].map((s) => (
          <RoundedBox key={s} args={[0.55, PROS_H + DECK_TOP, 0.45]} radius={0.04} smoothness={2} position={[s * (PROS_W / 2), (PROS_H + DECK_TOP) / 2, 0]} castShadow={budget.shadows}>
            <meshStandardMaterial color={spec.frame} roughness={spec.frameRough} metalness={0.15} />
          </RoundedBox>
        ))}
        <RoundedBox args={[PROS_W + 0.55, 0.6, 0.45]} radius={0.04} smoothness={2} position={[0, PROS_H + DECK_TOP + 0.05, 0]}>
          <meshStandardMaterial color={spec.frame} roughness={spec.frameRough} metalness={0.15} />
        </RoundedBox>
        {/* Gold-leaf edge on the arch, the one ornament */}
        <mesh position={[0, PROS_H + DECK_TOP - 0.26, 0.24]} raycast={() => null}>
          <boxGeometry args={[PROS_W - 0.5, 0.03, 0.02]} />
          <meshStandardMaterial color={spec.amber} metalness={0.7} roughness={0.35} emissive={spec.amber} emissiveIntensity={0.15} />
        </mesh>
        {/* Drapes: travellers gathered at each side, and a border along the top */}
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={drapeGeoSide} position={[s * (PROS_W / 2 - 1.0), DECK_TOP + (PROS_H - 0.2) / 2, -0.32]} raycast={() => null}>
            <meshStandardMaterial color={drape} roughness={0.85} side={DoubleSide} />
          </mesh>
        ))}
        <mesh geometry={drapeGeoTop} position={[0, PROS_H + DECK_TOP - 0.55, -0.3]} raycast={() => null}>
          <meshStandardMaterial color={drape} roughness={0.85} side={DoubleSide} />
        </mesh>
      </group>

      {/* Lighting bar with six fixtures */}
      <mesh position={[0, BAR_Y, BAR_Z]} rotation-z={Math.PI / 2} raycast={() => null}>
        <cylinderGeometry args={[0.035, 0.035, 7.2, 12]} />
        <meshStandardMaterial color={spec.frame} metalness={0.6} roughness={0.35} />
      </mesh>
      {FIXTURE_X.map((x, i) => (
        <group key={i} position={[x, BAR_Y, BAR_Z]}>
          {/* hook clamp */}
          <mesh position={[0, -0.06, 0]} raycast={() => null}>
            <boxGeometry args={[0.05, 0.12, 0.07]} />
            <meshStandardMaterial color={spec.frame} metalness={0.5} roughness={0.4} />
          </mesh>
          <group position={[0, -0.32, 0]} ref={(g) => { headRefs.current[i] = g; }}>
            {/* yoke */}
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.15, 0.08, 0]} raycast={() => null}>
                <boxGeometry args={[0.025, 0.26, 0.05]} />
                <meshStandardMaterial color={spec.frame} metalness={0.5} roughness={0.4} />
              </mesh>
            ))}
            {/* body, pointing down its local -Y; the quaternion aims it */}
            <mesh position={[0, 0.02, 0]} castShadow={budget.shadows} raycast={() => null}>
              <cylinderGeometry args={[0.12, 0.1, 0.34, 20]} />
              <meshStandardMaterial color={light ? "#2e2a25" : "#191714"} metalness={0.35} roughness={0.5} />
            </mesh>
            <mesh position={[0, -0.16, 0]} rotation-x={Math.PI / 2} material={lenses[i]} raycast={() => null}>
              <circleGeometry args={[0.095, 24]} />
            </mesh>
          </group>
          <Label text={String(i + 1)} height={0.13} color={spec.ink} opacity={0.55} position={[0, 0.17, 0.02]} />
        </group>
      ))}

      {/* Beams in the haze */}
      {FIXTURE_X.map((_, i) => (
        <mesh
          key={i}
          ref={(m) => { beamRefs.current[i] = m; }}
          geometry={beamGeo}
          material={beams[i]}
          renderOrder={10}
          frustumCulled={false}
          raycast={() => null}
        />
      ))}

      {/* A performer and a chair: something for the light to land on */}
      <group ref={performerRef} position={[0, DECK_TOP, 0.35]}>
        <mesh material={performer} position={[0, 0.48, 0]} castShadow={budget.shadows}>
          <capsuleGeometry args={[0.09, 0.62, 6, 14]} />
        </mesh>
        <mesh material={performer} position={[0, 1.15, 0]} castShadow={budget.shadows}>
          <capsuleGeometry args={[0.19, 0.42, 6, 16]} />
        </mesh>
        <mesh material={performer} position={[0, 1.6, 0]} castShadow={budget.shadows}>
          <sphereGeometry args={[0.13, 20, 16]} />
        </mesh>
      </group>
      <group position={[-1.6, DECK_TOP, -0.6]} rotation-y={0.5}>
        <mesh position={[0, 0.45, 0]} castShadow={budget.shadows}>
          <boxGeometry args={[0.46, 0.05, 0.44]} />
          <meshStandardMaterial color={spec.clay} roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.72, -0.2]}>
          <boxGeometry args={[0.46, 0.5, 0.04]} />
          <meshStandardMaterial color={spec.clay} roughness={0.75} />
        </mesh>
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], k) => (
          <mesh key={k} position={[a * 0.2, 0.22, b * 0.19]}>
            <cylinderGeometry args={[0.018, 0.018, 0.44, 8]} />
            <meshStandardMaterial color={spec.frame} roughness={0.6} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
