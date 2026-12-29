import { lazy, Suspense, useEffect, useState } from "react";
import Navbar from "./sections/Navbar";
import Hero from "./sections/Hero";
import About from "./sections/About";
import Skills from "./sections/Skills";
import Projects from "./sections/Projects";
import Experience from "./sections/Experience";
import Contact from "./sections/Contact";
import { profile, socials } from "./data";
import ScreenForm from "./components/ScreenForm";
import Intro from "./components/Intro";
import CollabPrompt from "./components/CollabPrompt";
import { startSmoothScroll } from "./smooth";

// The 3D scene (three.js + post-processing) is the heavy part of the page. It is loaded as its own chunk and mounted
// once the page has painted, so the text and layout appear straight away instead of waiting on WebGL start-up.
const loadScene = () => import("./three/Scene");
const Scene = lazy(loadScene);

export default function App() {
  const [showScene, setShowScene] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  useEffect(() => { document.body.classList.toggle("pre-intro", !introDone); }, [introDone]);
  useEffect(() => {
    startSmoothScroll();
    loadScene(); // start downloading right away
    const show = () => setShowScene(true);
    const id = window.requestIdleCallback ? window.requestIdleCallback(show, { timeout: 500 }) : window.setTimeout(show, 150);
    return () => (window.cancelIdleCallback ? window.cancelIdleCallback(id) : window.clearTimeout(id));
  }, []);

  return (
    <>
      {!introDone && <Intro onDone={() => setIntroDone(true)} />}
      {showScene && (
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      )}
      <div className="vignette" />
      <ScreenForm />
      <Navbar />
      {introDone && <CollabPrompt />}
      <main className="content">
        <Hero go={introDone} />
        <About />
        <Skills />
        <Projects />
        <Experience />
        <Contact />
      </main>
      <footer className="footer">
        <span>© {new Date().getFullYear()} {profile.name}. All rights reserved.</span>
        <span className="footer-links">
          <a href="/Divya_Bharat_Resume.pdf" download="Divya_Bharat_Resume.pdf">Resume ↓</a>
          {socials.map((s) => (
            <a key={s.name} href={s.href} target={s.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
              {s.name} ↗
            </a>
          ))}
        </span>
      </footer>
    </>
  );
}
