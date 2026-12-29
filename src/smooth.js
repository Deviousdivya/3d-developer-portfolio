import Lenis from "lenis";

// Buttery inertia scrolling shared by the whole app.
let lenis = null;
// Once the 3D scene is running it ticks Lenis itself, in the same animation frame and just before it draws, so the page
// position and the picture are always from the same instant (two separate loops drift apart and show as judder).
let external = false;
export const takeOverScroll = () => { external = true; };
export const releaseScroll = () => { external = false; };
export const tickSmoothScroll = (t) => lenis?.raf(t);

export function startSmoothScroll() {
  if (lenis || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
  const raf = (t) => {
    if (!external) lenis?.raf(t);
    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);
}

export function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else el.scrollIntoView({ behavior: "smooth" });
}
