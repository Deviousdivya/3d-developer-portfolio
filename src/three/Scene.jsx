import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { takeOverScroll, releaseScroll, tickSmoothScroll } from "../smooth";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { EffectComposer, Bloom, Vignette, ToneMapping, N8AO, Noise } from "@react-three/postprocessing";
import { ToneMappingMode, BlendFunction } from "postprocessing";
import * as THREE from "three";
import { GradeEffect, MotionBlurEffect } from "./grade";
import Desk from "./Desk";
import { world, sampleScroll, blendWorld, KEYFRAMES } from "./keyframes";

const COMPACT = typeof window !== "undefined" && window.innerWidth <= 860;

// Full-quality render settings (unchanged from the original design).
const MAX_DPR = COMPACT ? 1.5 : 1.75;
const FULL_DPR = Math.min(Math.max(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 1), MAX_DPR);

// The render resolution never changes: it is always the full pixel ratio.
const renderState = { on: false }; // Warmup switches this on once every shader is compiled

// Runs first every frame: reads the scroll position, moves the camera target, tints the UI.
function Director() {
  const gl = useThree((st) => st.gl);
  const lastY = useRef(0);
  const last = useRef({ hex: "", index: -1, shadow: 0 });
  // The shadow map keeps its full resolution but is redrawn every third frame (about 20 times a second) instead of
  // every frame: the shadows only change by a few millimetres (key dips, the mouse), so nothing visible is lost and a
  // whole extra scene pass per frame is saved.
  useEffect(() => { gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true; }, [gl]);
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05);
    world.f++;
    if (++last.current.shadow % 3 === 0) gl.shadowMap.needsUpdate = true;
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


// Screen-space realism: ambient occlusion, camera motion blur and the colour grade.
// A small governor watches the frame time and drops the costliest extras (AO first, then blur and grain) on a machine
// that cannot hold about 40 fps, so the extra realism never turns into a laggy scroll.
const quality = { ao: !COMPACT, blur: true, grain: true };

function PostDriver({ aoRef, blur, grain }) {
  const camera = useThree((st) => st.camera);
  const prev = useRef({ p: new THREE.Vector3(), has: false, sx: 0, sy: 0, n: 0, t: 0, bad: 0 });
  const probe = useMemo(() => new THREE.Vector3(0, 0.7, 0), []);
  useFrame((_, dt) => {
    const s = prev.current;
    // frame-time governor, measured over ~1.5 s windows
    s.n++; s.t += dt;
    if (s.t > 1.5) {
      const avg = s.t / s.n;
      s.bad = avg > 0.026 ? s.bad + 1 : 0;
      if (s.bad >= 2) {
        if (quality.ao) quality.ao = false;
        else if (quality.blur) { quality.blur = false; quality.grain = false; }
        s.bad = 0;
      }
      s.n = 0; s.t = 0;
    }
    // AO is skipped while the page is flying past: nobody sees it, and it frees the GPU exactly when it is busiest
    const ao = aoRef.current;
    if (ao) ao.enabled = quality.ao && Math.abs(world.vel) < 1600;
    if (grain.current) grain.current.blendMode.opacity.value = quality.grain ? 0.32 : 0;
    // motion blur: how far the centre of the desk slid across the screen since the last frame
    probe.set(0, 0.7, 0).project(camera);
    let sx = 0, sy = 0;
    if (s.has && quality.blur) {
      sx = (probe.x - s.sx) * 0.5;
      sy = (probe.y - s.sy) * 0.5;
      const m = Math.hypot(sx, sy), cap = 0.035;
      if (m > cap) { sx *= cap / m; sy *= cap / m; }
      if (m < 0.0012) { sx = sy = 0; } // ignore the tiny idle camera sway
    }
    s.sx = probe.x; s.sy = probe.y; s.has = true;
    blur.setShift(sx * 1.4, sy * 1.4);
  });
  return null;
}

// One animation loop for scrolling and drawing. Every frame it first ticks Lenis (so window.scrollY is brand new), then asks
// the scene to draw; React Three Fiber draws in the very next callback, so the picture always matches the page position.
// On 90/120/144 Hz screens it asks for every second frame (60-72 fps); on 60 Hz screens it asks for every frame.
function Driver() {
  const invalidate = useThree((st) => st.invalidate);
  const setFrameloop = useThree((st) => st.setFrameloop);
  useEffect(() => {
    takeOverScroll();
    let raf = 0, n = 0, every = 1;
    const probe = [];
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      tickSmoothScroll(now);
      if (!renderState.on) return;
      if (probe.length < 24) {
        probe.push(now);
        if (probe.length === 24) every = Math.max(1, Math.round(1000 / ((probe[23] - probe[0]) / 23) / 60));
      }
      if (++n % every) return;
      invalidate();
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); releaseScroll(); };
  }, [invalidate]);
  return null;
}

// Three.js compiles a material's shader the first time it is drawn, one program at a time, and every call blocks until
// the GPU driver is done. With this scene's ~25 large lit shaders that froze the page for about six seconds at load on an
// integrated GPU, and again mid-scroll the first time the camera reached the monitors and laptop.
// Instead: compile all of them in parallel in the background (the page stays responsive), upload every texture once,
// and only then start rendering, so neither start-up nor scrolling pays for it.
function Warmup({ composerRef }) {
  const { gl, scene, camera, setFrameloop, invalidate } = useThree();
  useEffect(() => {
    let alive = true;
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      renderState.on = true;
      setFrameloop("demand");
      invalidate();
      window.__sceneReady = true;
      window.dispatchEvent(new Event("scene-ready")); // the boot intro waits for this
    };
    // Safety net: whatever happens, the scene starts drawing.
    const safety = setTimeout(start, 12000);

    (async () => {
      // The composer mounts just after this component, so wait (briefly) for its buffer to exist. The scene is drawn into
      // that buffer rather than the screen, and three.js builds a different shader variant for it: compile against the
      // same buffer or every shader would be compiled a second time on the first frame.
      for (let i = 0; i < 100 && alive && !(composerRef.current && composerRef.current.inputBuffer); i++) {
        await new Promise((r) => setTimeout(r, 20));
      }
      if (!alive) return;
      const composer = composerRef.current;
      try {
        if (composer && composer.inputBuffer) gl.setRenderTarget(composer.inputBuffer);
        if (gl.compileAsync) await gl.compileAsync(scene, camera);
        else gl.compile(scene, camera);
      } catch {
        /* a failed warm-up only means shaders compile on first use, as before */
      } finally {
        gl.setRenderTarget(null);
      }
      if (!alive) return;

      const seen = new Set();
      scene.traverse((o) => {
        const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        mats.forEach((m) =>
          ["map", "normalMap", "roughnessMap", "emissiveMap", "displacementMap", "clearcoatRoughnessMap"].forEach((k) => {
            const t = m[k];
            if (t && !seen.has(t)) {
              seen.add(t);
              try { gl.initTexture(t); } catch { /* ignore */ }
            }
          }),
        );
      });

      // The bloom glow changes slowly, so its (relatively costly) blur chain only needs refreshing every other frame;
      // the previous result is simply reused in between.
      if (composer) {
        composer.passes.forEach((pass) =>
          (pass.effects || []).forEach((e) => {
            if (e.mipmapBlurPass && !e.__halfRate) {
              e.__halfRate = true;
              const orig = e.update.bind(e);
              let n = 0;
              e.update = (r, i, d) => {
                if ((n++ & 1) === 0) orig(r, i, d);
              };
            }
          }),
        );
      }
      start();
    })();

    return () => {
      alive = false;
      clearTimeout(safety);
    };
  }, [gl, scene, camera, setFrameloop, invalidate, composerRef]);
  return null;
}

export default function Scene() {
  const composerRef = useRef(null);
  const aoRef = useRef(null);
  const grainRef = useRef(null);
  const blurFx = useMemo(() => new MotionBlurEffect(), []);
  const gradeFx = useMemo(() => new GradeEffect(), []);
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
        frameloop="never" // drawn by Driver, once Warmup has compiled every shader
        camera={{ position: [-0.2, 1.35, 5.4], fov: 42, near: 0.1, far: 120 }}
        dpr={[1, MAX_DPR]}
        gl={{ antialias: false, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          // shader errors are already caught in development; the check itself blocks the page until each program links
          if (import.meta.env.PROD) gl.debug.checkShaderErrors = false;
        }}
      >
        <Driver />
        <Director />
        <Suspense fallback={null}>
          <Desk />
          <Warmup composerRef={composerRef} />
          <PostDriver aoRef={aoRef} blur={blurFx} grain={grainRef} />
          <EffectComposer ref={composerRef} multisampling={COMPACT ? 0 : 4}>
            {!COMPACT && <N8AO ref={aoRef} aoRadius={0.55} distanceFalloff={1.2} intensity={2.2} quality="low" halfRes color="#05070c" />}
            <Bloom intensity={0.4} luminanceThreshold={0.92} luminanceSmoothing={0.25} mipmapBlur />
            <primitive object={blurFx} />
            <primitive object={gradeFx} />
            <Vignette offset={0.28} darkness={0.5} />
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
            <Noise ref={grainRef} premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.32} />
          </EffectComposer>
        </Suspense>
      </Canvas>
    </div>
  );
}
