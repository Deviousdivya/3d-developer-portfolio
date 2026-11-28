import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import { EffectComposer, Bloom, Vignette, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import Desk from "./Desk";
import { world, sampleScroll, blendWorld, KEYFRAMES } from "./keyframes";

const COMPACT = typeof window !== "undefined" && window.innerWidth <= 860;

// Quality steps. Everyone starts at the top one (the intended look); the scene only steps down on a device that
// cannot keep up, so a fast machine looks exactly as designed and a slow one stays smooth.
const TIERS = [
  { dpr: COMPACT ? 1.5 : 1.75, msaa: COMPACT ? 0 : 4 },
  { dpr: 1.25, msaa: COMPACT ? 0 : 4 },
  { dpr: 1, msaa: COMPACT ? 0 : 2 },
  { dpr: 1, msaa: 0 },
];
const WEAK_DEVICE =
  typeof navigator !== "undefined" && ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4);

// Runs first every frame: reads the scroll position, moves the camera target, tints the UI.
function Director() {
  const lastY = useRef(0);
  const last = useRef({ hex: "", index: -1 });
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05);
    const y = window.scrollY;
    world.vel += (((y - lastY.current) / Math.max(dt, 0.001)) - world.vel) * Math.min(1, dt * 6);
    lastY.current = y;
    if (!sampleScroll()) return;
    blendWorld(dt);

    // Only touch the DOM when something actually changed: a style write every frame makes the browser
    // recalculate styles for the whole page 60 times a second.
    const hex = "#" + world.accent.getHexString();
    if (hex !== last.current.hex) {
      last.current.hex = hex;
      document.documentElement.style.setProperty("--accent", hex);
    }
    if (world.index !== last.current.index) {
      last.current.index = world.index;
      const hud = document.getElementById("hud-alt");
      if (hud) hud.textContent = `0${world.index + 1} / 0${KEYFRAMES.length}`;
      const lbl = document.getElementById("hud-label");
      if (lbl) lbl.textContent = `~/${KEYFRAMES[world.index].id} — ${KEYFRAMES[world.index].label}`;
    }
  });
  return null;
}

// Renders at most ~60 frames a second. On 120/144 Hz displays the scene used to draw every refresh,
// doing twice the work for no visible gain.
function FrameLimiter({ fps = 60 }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const step = 1000 / fps;
    let raf = 0, last = performance.now(), acc = step;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      acc += now - last;
      last = now;
      if (acc >= step - 1) {
        acc = Math.max(0, acc - step);
        invalidate();
      }
    };
    raf = requestAnimationFrame(tick);
    const onVisible = () => {
      last = performance.now();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [invalidate, fps]);
  return null;
}

// Watches the real frame time and, only if the device is struggling, lowers the render resolution a step.
function AdaptiveQuality({ onDecline }) {
  const stat = useRef({ n: 0, sum: 0, warm: 0 });
  useFrame((_, dt) => {
    const s = stat.current;
    s.warm += dt;
    if (s.warm < 4 || dt > 0.25) return; // ignore start-up (shader compile) and tab-switch spikes
    s.n++;
    s.sum += dt;
    if (s.n >= 90) {
      const avg = s.sum / s.n;
      s.n = 0;
      s.sum = 0;
      if (avg > 0.025) { // slower than ~40 fps
        s.warm = 2.5; // give the new setting a moment to settle before judging it
        onDecline();
      }
    }
  });
  return null;
}

export default function Scene() {
  const [tier, setTier] = useState(WEAK_DEVICE ? 1 : 0);
  const q = TIERS[tier];

  useEffect(() => {
    const onMove = (e) => {
      world.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      world.mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <div className="scene" aria-hidden="true">
      <Canvas
        shadows
        flat
        frameloop="demand"
        camera={{ position: [-0.2, 1.35, 5.4], fov: 42, near: 0.1, far: 120 }}
        dpr={[1, q.dpr]}
        gl={{ antialias: false, powerPreference: "high-performance" }}
      >
        <FrameLimiter />
        <Director />
        <AdaptiveQuality onDecline={() => setTier((t) => Math.min(t + 1, TIERS.length - 1))} />
        <Suspense fallback={null}>
          <Desk />
          <EffectComposer multisampling={q.msaa}>
            <Bloom intensity={0.4} luminanceThreshold={0.92} luminanceSmoothing={0.25} mipmapBlur />
            <Vignette offset={0.28} darkness={0.5} />
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          </EffectComposer>
        </Suspense>
      </Canvas>
    </div>
  );
}
