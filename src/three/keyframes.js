import * as THREE from "three";

// Each section of the page = one stop of the camera around the developer's desk.
//  cam / look : where the camera stands and what it looks at (landscape: the subject sits opposite the text panel)
//  p          : the same stop re-framed for phones — the subject sits in the top part of the screen, text below
//  contact    : flies right up to a monitor, whose screen is the contact form
const A = "#9db8e8";
export const KEYFRAMES = [
  { id: "home", cam: [-1.1, 1.35, 6.6], look: [-2.45, 0.85, 0], label: "index.tsx",
    p: { cam: [0.4, 1.1, 6.4], look: [0.1, -0.5, 0] } },
  { id: "about", cam: [-0.1, 0.98, 2.5], look: [-0.05, 0.42, 0.3], label: "headphones.on()",
    p: { cam: [-0.9, 0.5, 3.7], look: [-0.9, -0.2, 0.5] } },
  { id: "skills", cam: [0.25, 1.2, 2.9], look: [-0.55, 0.98, -0.2], label: "stack.ts",
    p: { cam: [0.3, 1.1, 5.9], look: [0.3, -0.4, -0.55] } },
  { id: "projects", cam: [-0.6, 1.25, 2.9], look: [-0.9, 1.0, -0.3], label: "deploy.sh",
    p: { cam: [-0.32, 1.2, 2.64], look: [-1.95, 0.59, -0.35] } },
  { id: "experience", cam: [1.8, 1.15, 3.0], look: [1.35, 0.55, 0.1], label: "git log",
    p: { cam: [0.5, 0.8, 4.4], look: [1.85, -0.4, 0.2] } },
  // desktop: head-on to the wide display; phone: head-on to the portrait display
  { id: "contact", cam: [0, 0.98, 1.62], look: [0, 0.83, -0.52], label: "connect()",
    p: { cam: [-0.37, 1.2, 2.55], look: [-1.95, 0.95, -0.35] } },
].map((k) => ({
  ...k,
  accent: A,
  cam: new THREE.Vector3(...k.cam),
  look: new THREE.Vector3(...k.look),
  p: { cam: new THREE.Vector3(...k.p.cam), look: new THREE.Vector3(...k.p.look) },
  accentC: new THREE.Color(A),
}));

const smooth = (t) => t * t * (3 - 2 * t);

// The contact stop is computed from the real window: the monitor's screen is fitted into the space between the
// nav and the caption + footer, so the text under it can never be covered, whatever the screen size.
const SCREENS = {
  main: { c: new THREE.Vector3(0, 0.975, -0.55 + 0.0266), n: new THREE.Vector3(0, 0, 1), w: 2.2, h: 0.95 },
  term: { c: new THREE.Vector3(-1.95 + Math.sin(0.5) * 0.0266, 1.2, -0.35 + Math.cos(0.5) * 0.0266), n: new THREE.Vector3(Math.sin(0.5), 0, Math.cos(0.5)), w: 0.9, h: 1.4 },
};
const _cf = { cam: new THREE.Vector3(), look: new THREE.Vector3() };
function contactFrame(compact, reserved) {
  const sc = compact ? SCREENS.term : SCREENS.main;
  const vw = window.innerWidth, vh = window.innerHeight, aspect = vw / vh;
  const tan = Math.tan(THREE.MathUtils.degToRad(compact ? 44 : 40) / 2);
  const top = 66;
  const band = Math.max(120, vh - top - reserved);
  const d = Math.max((sc.h * vh) / (band * 0.96 * 2 * tan), sc.w / (0.94 * 2 * tan * aspect));
  const dy = ((vh / 2 - (top + band / 2)) / vh) * 2 * d * tan; // lift the screen into the free band
  _cf.look.copy(sc.c);
  _cf.look.y -= dy;
  _cf.cam.copy(sc.c).addScaledVector(sc.n, d);
  _cf.cam.y -= dy;
  return _cf;
}


// phones, small windows and tall layouts use the "compact" framing + the portrait monitor for the form
export const isCompact = () => window.innerWidth <= 860 || window.innerWidth / window.innerHeight < 0.95;

// Shared mutable state read by every 3D component each frame.
export const world = {
  tCam: KEYFRAMES[0].cam.clone(),
  tLook: KEYFRAMES[0].look.clone(),
  tAccent: KEYFRAMES[0].accentC.clone(),
  cam: KEYFRAMES[0].cam.clone(),
  look: KEYFRAMES[0].look.clone(),
  accent: KEYFRAMES[0].accentC.clone(),
  photoT0: 0, // set when the boot intro ends: the monitors show the two photographs for a few seconds
  selected: -1, // project clicked in the Projects section (shown on the tall monitor)
  index: 0,
  progress: 0, // 0..1 through the whole page
  compact: false,
  formTarget: 0, // 1 when the camera has arrived at the monitor on the last page
  formT: 0, // smoothed
  f: 0, // frame counter (used to share work between frames)
  mouse: { x: 0, y: 0 },
  ms: { x: 0, y: 0 }, // eased pointer, used for the camera lean
  vel: 0, // scroll speed (px/s), smoothed
};

// Section positions only change when the layout does (resize, fonts, content), not on every scroll tick, so they are
// measured once and re-measured on demand. Reading layout every frame forced the browser to recalculate styles each time.
let layout = null;
let layoutDirty = true;
let observer = null;
export function invalidateLayout() {
  layoutDirty = true;
}
function readLayout() {
  if (!layoutDirty && layout) return layout;
  const els = KEYFRAMES.map((k) => document.getElementById(k.id));
  if (els.some((e) => !e)) return null;
  const sy = window.scrollY;
  const centers = els.map((el) => {
    const r = el.getBoundingClientRect();
    return r.top + sy + r.height / 2;
  });
  const cap = document.querySelector(".contact-caption"), ft = document.querySelector(".footer");
  layout = { centers, reserved: (cap ? cap.offsetHeight : 70) + (ft ? ft.offsetHeight : 70) + 28 };
  layoutDirty = false;
  if (!observer) {
    window.addEventListener("resize", invalidateLayout, { passive: true });
    window.addEventListener("load", invalidateLayout);
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(invalidateLayout);
      observer.observe(document.body);
    } else observer = true;
  }
  return layout;
}

export function sampleScroll() {
  const lay = readLayout();
  if (!lay) return false;
  world.compact = isCompact();
  const mid = window.scrollY + window.innerHeight / 2;
  const centers = lay.centers;
  let i = 0;
  while (i < centers.length - 2 && mid > centers[i + 1]) i++;
  const j = Math.min(i + 1, KEYFRAMES.length - 1);
  const a = KEYFRAMES[i];
  const b = KEYFRAMES[j];
  const t = smooth(THREE.MathUtils.clamp((mid - centers[i]) / Math.max(1, centers[j] - centers[i]), 0, 1));

  const cf = (a.id === "contact" || b.id === "contact") ? contactFrame(world.compact, lay.reserved) : null;
  const ca = a.id === "contact" ? cf.cam : world.compact ? a.p.cam : a.cam, la = a.id === "contact" ? cf.look : world.compact ? a.p.look : a.look;
  const cb = b.id === "contact" ? cf.cam : world.compact ? b.p.cam : b.cam, lb = b.id === "contact" ? cf.look : world.compact ? b.p.look : b.look;
  world.tCam.copy(ca).lerp(cb, t);
  world.tLook.copy(la).lerp(lb, t);
  world.tAccent.copy(a.accentC).lerp(b.accentC, t);
  world.index = t > 0.5 ? j : i;
  world.progress = (i + t) / (KEYFRAMES.length - 1);
  // the contact form appears on the screen once the camera has (almost) arrived
  world.formTarget = j === KEYFRAMES.length - 1 ? smooth(THREE.MathUtils.clamp((t - 0.6) / 0.35, 0, 1)) : 0;
  return true;
}

// Critically damped follower (no overshoot, continuous velocity): the camera glides toward its target instead of
// restarting an exponential ease every frame, so starts and stops of a scroll are soft and frame-rate independent.
const _cv = new THREE.Vector3(), _lv = new THREE.Vector3();
function smoothDamp(cur, target, vel, smoothTime, dt) {
  const omega = 2 / smoothTime, x = omega * dt;
  const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  for (const ax of ["x", "y", "z"]) {
    const change = cur[ax] - target[ax];
    const temp = (vel[ax] + omega * change) * dt;
    vel[ax] = (vel[ax] - omega * temp) * e;
    cur[ax] = target[ax] + (change + temp) * e;
  }
}
export function blendWorld(dt) {
  smoothDamp(world.cam, world.tCam, _cv, 0.5, dt);
  smoothDamp(world.look, world.tLook, _lv, 0.42, dt);
  world.accent.lerp(world.tAccent, 1 - Math.exp(-4 * dt));
  world.formT = THREE.MathUtils.damp(world.formT, world.formTarget, 5, dt);
  // the pointer lean is eased too, so moving the mouse never jerks the camera
  const km = 1 - Math.exp(-4 * dt);
  world.ms.x += (world.mouse.x - world.ms.x) * km;
  world.ms.y += (world.mouse.y - world.ms.y) * km;
}

// Is a sphere inside the camera view? Used to skip redrawing screens nobody can see.
const _frustum = new THREE.Frustum();
const _pv = new THREE.Matrix4();
const _sphere = new THREE.Sphere();
let _frameId = -1;
export function inView(camera, center, radius, frameId) {
  if (frameId !== _frameId) {
    camera.updateMatrixWorld();
    _pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_pv);
    _frameId = frameId;
  }
  _sphere.set(center, radius);
  return _frustum.intersectsSphere(_sphere);
}
