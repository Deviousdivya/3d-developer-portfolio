import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { world } from "./keyframes";
import { sky, skyMaterial, tickSky } from "./sky";

const COMPACT = typeof window !== "undefined" && window.innerWidth <= 860;

// where the window sits on the back wall, and which way its light falls into the room
export const WINDOW = { pos: new THREE.Vector3(-5.1, 2.55, -3.5), w: 2.1, h: 2.9 };
export const BEAM_DIR = new THREE.Vector3(0.62, -0.36, 1).normalize();
const LAMP = new THREE.Vector3(-2.2, 1.02, 0.25);

const NOISE_GLSL = /* glsl */ `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`;

/* ---------- the window: a real opening onto the animated sky, with a frame, mullions and a sill ---------- */
function SkyWindow() {
  const mat = useMemo(() => skyMaterial(0.85), []);
  const { w, h } = WINDOW;
  const frame = <meshStandardMaterial color="#0c0e13" metalness={0.7} roughness={0.42} />;
  const t = 0.07;
  return (
    <group position={WINDOW.pos.toArray()}>
      <mesh position={[0, 0, 0.0]} material={mat}>
        <planeGeometry args={[w, h]} />
      </mesh>
      {/* outer frame */}
      <mesh position={[0, h / 2 + t / 2, 0.05]} castShadow><boxGeometry args={[w + t * 2, t, 0.14]} />{frame}</mesh>
      <mesh position={[0, -h / 2 - t / 2, 0.05]}><boxGeometry args={[w + t * 2, t, 0.14]} />{frame}</mesh>
      <mesh position={[-w / 2 - t / 2, 0, 0.05]}><boxGeometry args={[t, h, 0.14]} />{frame}</mesh>
      <mesh position={[w / 2 + t / 2, 0, 0.05]}><boxGeometry args={[t, h, 0.14]} />{frame}</mesh>
      {/* mullions */}
      <mesh position={[0, 0, 0.05]}><boxGeometry args={[0.045, h, 0.08]} />{frame}</mesh>
      <mesh position={[0, 0.25, 0.05]}><boxGeometry args={[w, 0.045, 0.08]} />{frame}</mesh>
      {/* sill */}
      <mesh position={[0, -h / 2 - 0.09, 0.2]}><boxGeometry args={[w + 0.4, 0.05, 0.42]} /><meshStandardMaterial color="#1a1c22" roughness={0.5} metalness={0.2} /></mesh>
    </group>
  );
}

/* ---------- light shafts: crossed, soft-edged, slowly shimmering ribbons along the sun's direction ---------- */
function LightShafts({ count = 5, length = 8.5 }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: sky.uTime, uColor: { value: new THREE.Color(1.0, 0.72, 0.42) }, uIntensity: { value: 0.12 } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec3 p = position;
            p.x *= 0.7 + uv.y * 1.2; // the beam widens as it travels
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform vec3 uColor; uniform float uIntensity;
          varying vec2 vUv;
          ${NOISE_GLSL}
          void main() {
            float across = abs(vUv.x - 0.5) * 2.0;
            float edge = smoothstep(1.0, 0.15, across);
            float fade = smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
            float n = noise(vec2(vUv.x * 5.0 + uTime * 0.05, vUv.y * 2.5 - uTime * 0.07));
            float a = edge * fade * (0.45 + 0.55 * n) * uIntensity;
            gl_FragColor = vec4(uColor * a, a);
          }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    []
  );
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1);
    g.translate(0, 0.5, 0); // origin at the start of the beam, running along +Y
    return g;
  }, []);
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), BEAM_DIR), []);
  const beams = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const f = count === 1 ? 0.5 : i / (count - 1);
        return { x: (f - 0.5) * WINDOW.w * 0.85, y: (((i * 7) % 5) / 4 - 0.5) * WINDOW.h * 0.6, s: 0.22 + ((i * 3) % 4) * 0.07 };
      }),
    [count]
  );
  return (
    <group position={WINDOW.pos.toArray()} quaternion={quat}>
      {beams.map((b, i) => (
        <group key={i} position={[b.x, 0, b.y]} scale={[b.s, length, 1]}>
          <mesh geometry={geo} material={mat} />
          <mesh geometry={geo} material={mat} rotation-y={Math.PI / 2} />
        </group>
      ))}
    </group>
  );
}

/* ---------- a soft cone of lamp light ---------- */
function LampCone() {
  const len = LAMP.length();
  const radius = Math.tan(0.4) * len;
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), LAMP.clone().negate().normalize()), []);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: sky.uTime, uColor: { value: new THREE.Color(1.0, 0.74, 0.42) }, uLen: { value: len } },
        vertexShader: /* glsl */ `
          varying vec3 vN; varying vec3 vV; varying float vT;
          uniform float uLen;
          void main() {
            vT = 0.5 - position.y / uLen; // 0 at the lamp, 1 at the far end
            vN = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vV = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform vec3 uColor;
          varying vec3 vN; varying vec3 vV; varying float vT;
          void main() {
            float fres = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
            float a = fres * smoothstep(0.0, 0.12, vT) * (1.0 - vT * 0.75) * 0.10 * (0.96 + 0.04 * sin(uTime * 7.0));
            gl_FragColor = vec4(uColor * a, a);
          }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [len]
  );
  return (
    <mesh position={LAMP.clone().multiplyScalar(0.5).toArray()} quaternion={quat} material={mat}>
      <coneGeometry args={[radius, len, 40, 1, true]} />
    </mesh>
  );
}

/* ---------- dust motes: a GPU particle system, brightest where they drift through the light ---------- */
function Dust({ count = COMPACT ? 160 : 520 }) {
  const { size, gl } = useThree();
  const { geo, mat } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count * 4);
    let s = 7;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < count; i++) {
      pos.set([-6 + r() * 10, 0.1 + r() * 3.4, -3 + r() * 6.6], i * 3);
      seed.set([r() * 6.28, 0.3 + r() * 0.9, r() * 6.28, 0.5 + r() * 1.3], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("seed", new THREE.BufferAttribute(seed, 4));
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uTime: sky.uTime,
        uPx: { value: 1 },
        uBeamO: { value: WINDOW.pos.clone() },
        uBeamD: { value: BEAM_DIR.clone() },
        uLamp: { value: LAMP.clone() },
      },
      vertexShader: /* glsl */ `
        uniform float uTime; uniform float uPx;
        uniform vec3 uBeamO; uniform vec3 uBeamD; uniform vec3 uLamp;
        attribute vec4 seed;
        varying float vA;
        void main() {
          vec3 p = position;
          float t = uTime * seed.y * 0.35;
          p.x += sin(t + seed.x) * 0.35 + uTime * 0.02 * seed.w;
          p.y += sin(t * 0.8 + seed.z) * 0.25 + uTime * 0.012 * seed.w;
          p.z += cos(t * 0.9 + seed.x) * 0.3;
          // wrap inside the room volume so the field never empties
          p.x = -6.0 + mod(p.x + 6.0, 10.0);
          p.y = 0.1 + mod(p.y - 0.1, 3.4);
          vec3 rel = p - uBeamO;
          float along = dot(rel, uBeamD);
          float dist = length(rel - uBeamD * along);
          float inBeam = step(0.0, along) * step(along, 8.5) * (1.0 - smoothstep(0.2 + along * 0.18, 0.55 + along * 0.3, dist));
          float lamp = exp(-dot(p - uLamp, p - uLamp) * 0.55);
          float twinkle = 0.6 + 0.4 * sin(uTime * (0.8 + seed.y) + seed.z * 3.0);
          vA = (0.05 + inBeam * 0.9 + lamp * 0.7) * twinkle;
          vec4 mv = viewMatrix * vec4(p, 1.0);
          gl_PointSize = max(1.6, seed.w * 0.02 * uPx / max(-mv.z, 0.5));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.05, d) * vA;
          if (a < 0.004) discard;
          gl_FragColor = vec4(vec3(1.0, 0.82, 0.6) * a, a);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    return { geo: g, mat: m };
  }, [count]);
  useEffect(() => {
    mat.uniforms.uPx.value = size.height * gl.getPixelRatio();
  }, [size.height, gl, mat]);
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}

/* ---------- reflections: the desk and the metal pick up the same sky that is in the window ---------- */
function SkyReflections() {
  const { gl, scene } = useThree();
  const state = useRef({ pm: null, env: null, envScene: null, last: -99 });
  useEffect(() => {
    const s = state.current;
    s.pm = new THREE.PMREMGenerator(gl);
    // the familiar neutral studio room, plus a big window onto the animated sky so reflections pick up its warm light
    s.envScene = new RoomEnvironment();
    const win = new THREE.Mesh(new THREE.PlaneGeometry(16, 11), skyMaterial(2.4));
    win.position.set(-9, 11, -13.2);
    s.envScene.add(win);
    const build = () => {
      const next = s.pm.fromScene(s.envScene, 0.04);
      scene.environment = next.texture;
      scene.environmentIntensity = 0.6;
      if (s.env) s.env.dispose();
      s.env = next;
    };
    s.build = build;
    build();
    return () => { scene.environment = null; s.env?.dispose(); s.pm.dispose(); };
  }, [gl, scene]);
  useFrame((st) => {
    const s = state.current, t = st.clock.elapsedTime;
    // refresh the reflection every few seconds, and only when the page is not being scrolled
    if (s.build && t - s.last > 6 && Math.abs(world.vel) < 60) { s.last = t; s.build(); }
  });
  return null;
}

export default function Atmosphere() {
  // one clock for every sky-driven effect
  useFrame((st) => tickSky(st.clock.elapsedTime));
  return (
    <>
      <SkyReflections />
      <SkyWindow />
      <LightShafts count={COMPACT ? 3 : 5} />
      <LampCone />
      <Dust />
      {/* the low sun, coming in through the window */}
      <directionalLight position={[-5.1, 2.6, -3.5]} intensity={0.55} color="#ffc98f" />
    </>
  );
}
