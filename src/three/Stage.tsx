import { lazy, Suspense, useEffect, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { NeutralToneMapping } from "three";
import { useUi } from "../hooks/useStore";
import { store } from "../state/store";
import { StageContext } from "./context";
import { createLivePalette, easePalette, type LivePalette } from "./palette";
import { TIERS } from "./performance/tiers";
import { CameraRig } from "./cameras/CameraRig";
import { StageLighting } from "./lighting/StageLighting";
import { Floor } from "./objects/Floor";
import { SceneSlot } from "./SceneSlot";
import { HeroScene } from "./scenes/hero/HeroScene";
import { ExhibitionScene } from "./scenes/exhibition/ExhibitionScene";
import { Governor } from "./performance/Governor";
import { ContextGuard } from "./performance/ContextGuard";
import { FrameDriver } from "./performance/FrameDriver";
import { LoadTracker } from "./transitions/LoadTracker";
import { PostFX } from "./performance/PostFX";
import { disposeTextures } from "./objects/textures";
import { stationIndex } from "./cameras/stations";

// Scenes further down the page load as separate chunks after the hero.
const AboutScene = lazy(() => import("./scenes/about/AboutScene"));
const DevFoundyScene = lazy(() => import("./scenes/devfoundy/DevFoundyScene"));
const ChessScene = lazy(() => import("./scenes/beyond/ChessScene"));
const TheatreScene = lazy(() => import("./scenes/theatre/TheatreScene"));
const MusicScene = lazy(() => import("./scenes/music/MusicScene"));
const EducationScene = lazy(() => import("./scenes/education/EducationScene"));
const SkillsScene = lazy(() => import("./scenes/skills/SkillsScene"));
const NowScene = lazy(() => import("./scenes/now/NowScene"));
const ContactScene = lazy(() => import("./scenes/contact/ContactScene"));

function PaletteDriver({ palette, reduced }: { palette: LivePalette; reduced: boolean }) {
  useFrame((_, dt) => {
    easePalette(palette, store.get().theme, reduced ? 1 : 1 - Math.exp(-dt * 3.5));
  }, -4);
  return null;
}

/** With reduced motion the canvas renders on demand: redraw on scroll and state changes. */
function DemandInvalidator() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const on = () => invalidate();
    window.addEventListener("scroll", on, { passive: true });
    const unsub = store.subscribe(on);
    return () => {
      window.removeEventListener("scroll", on);
      unsub();
    };
  }, [invalidate]);
  return null;
}

export default function Stage({ onRestart }: { onRestart: () => void }) {
  const tier = useUi((s) => s.tier);
  const reduced = useUi((s) => s.reducedMotion);
  const budget = TIERS[tier === "static" ? "low" : tier];
  const palette = useMemo(() => createLivePalette(store.get().theme), []);
  const ctx = useMemo(() => ({ palette, budget, reducedMotion: reduced }), [palette, budget, reduced]);

  useEffect(() => () => disposeTextures(), []);

  return (
    <Canvas
      dpr={budget.dpr}
      shadows={budget.shadows ? "percentage" : false}
      gl={{ antialias: budget.antialias, powerPreference: "high-performance", alpha: false, stencil: false }}
      camera={{ fov: 34, near: 0.1, far: 160, position: [0, 3, 18] }}
      // On demand in both cases: reduced motion redraws only on scroll/state
      // changes, otherwise FrameDriver paces full-rate vs idle frames.
      frameloop="demand"
      eventSource={document.getElementById("root")!}
      eventPrefix="client"
      onCreated={({ gl }) => {
        gl.toneMapping = NeutralToneMapping;
        gl.toneMappingExposure = 1;
      }}
    >
      <StageContext.Provider value={ctx}>
        <PaletteDriver palette={palette} reduced={reduced} />
        {reduced ? <DemandInvalidator /> : <FrameDriver />}
        <CameraRig />
        <StageLighting />
        <Floor />
        <SceneSlot index={stationIndex("top")}>
          <HeroScene />
        </SceneSlot>
        <SceneSlot index={stationIndex("work")}>
          <ExhibitionScene />
        </SceneSlot>
        <Suspense fallback={null}>
          <SceneSlot index={stationIndex("about")}>
            <AboutScene />
          </SceneSlot>
          <SceneSlot index={stationIndex("devfoundy")}>
            <DevFoundyScene />
          </SceneSlot>
          <SceneSlot index={stationIndex("beyond")}>
            <ChessScene />
          </SceneSlot>
          <SceneSlot index={stationIndex("theatre")}>
            <TheatreScene />
          </SceneSlot>
          <SceneSlot index={stationIndex("music")}>
            <MusicScene />
          </SceneSlot>
          <SceneSlot index={stationIndex("education")}>
            <EducationScene />
          </SceneSlot>
          <SceneSlot index={stationIndex("skills")}>
            <SkillsScene />
          </SceneSlot>
          <SceneSlot index={stationIndex("now")}>
            <NowScene />
          </SceneSlot>
          <SceneSlot index={stationIndex("contact")}>
            <ContactScene />
          </SceneSlot>
        </Suspense>
        {budget.postfx && <PostFX />}
        <Governor />
        <ContextGuard onRestart={onRestart} />
        <LoadTracker />
      </StageContext.Provider>
    </Canvas>
  );
}
