import { Header } from "./components/layout/Header";
import { Footer } from "./components/layout/Footer";
import { SceneIndex } from "./components/navigation/SceneIndex";
import { ProjectDialog } from "./components/projects/ProjectDialog";
import { SnakeGame } from "./components/SnakeGame";
import { Intro } from "./components/Intro";
import { StageHost } from "./components/StageHost";
import { Hero } from "./sections/Hero";
import { About } from "./sections/About";
import { Projects } from "./sections/Projects";
import { DevFoundy } from "./sections/DevFoundy";
import { Beyond } from "./sections/Beyond";
import { Theatre } from "./sections/Theatre";
import { Music } from "./sections/Music";
import { Education } from "./sections/Education";
import { Skills } from "./sections/Skills";
import { NowNext } from "./sections/NowNext";
import { Contact } from "./sections/Contact";
import { BuildNotes } from "./sections/BuildNotes";

export function App() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <StageHost />
      <Header />
      <SceneIndex />
      <main id="main" tabIndex={-1}>
        <Hero />
        <About />
        <Projects />
        <DevFoundy />
        <Beyond />
        <Theatre />
        <Music />
        <Education />
        <Skills />
        <NowNext />
        <Contact />
        <BuildNotes />
      </main>
      <Footer />
      <ProjectDialog />
      <SnakeGame />
      <Intro />
    </>
  );
}
