import * as THREE from "three";

/* Procedural material maps, drawn once on canvases at start-up (no image files to download).
 * Every surface gets the full set a physically based material wants: colour, height (for displacement), a normal map
 * for the fine detail the geometry is too coarse to hold, and roughness. */
const canvas = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d", { willReadFrequently: true })];
};
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const tex = (c, srgb = false, repeat) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
};

// height canvas -> tangent-space normal map (Sobel, wrapping at the edges so it tiles)
export function normalFromHeight(src, strength = 2) {
  const w = src.width, h = src.height;
  const d = src.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const [c, x] = canvas(w, h);
  const out = x.createImageData(w, h);
  const H = (i, j) => d[(((j + h) % h) * w + ((i + w) % w)) * 4] / 255;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const dx = (H(i + 1, j - 1) + 2 * H(i + 1, j) + H(i + 1, j + 1)) - (H(i - 1, j - 1) + 2 * H(i - 1, j) + H(i - 1, j + 1));
      const dy = (H(i - 1, j + 1) + 2 * H(i, j + 1) + H(i + 1, j + 1)) - (H(i - 1, j - 1) + 2 * H(i, j - 1) + H(i + 1, j - 1));
      let nx = -dx * strength, ny = dy * strength, nz = 1;
      const l = Math.hypot(nx, ny, nz);
      const o = (j * w + i) * 4;
      out.data[o] = (nx / l * 0.5 + 0.5) * 255;
      out.data[o + 1] = (ny / l * 0.5 + 0.5) * 255;
      out.data[o + 2] = (nz / l * 0.5 + 0.5) * 255;
      out.data[o + 3] = 255;
    }
  }
  x.putImageData(out, 0, 0);
  return c;
}

// grey height canvas -> roughness canvas (pores and low spots are rougher, polished ridges are smoother)
function roughnessFromHeight(src, lo = 0.32, hi = 0.72) {
  const w = src.width, h = src.height;
  const d = src.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const [c, x] = canvas(w, h);
  const out = x.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const v = lo + (1 - d[i * 4] / 255) * (hi - lo);
    const g = v * 255;
    out.data[i * 4] = out.data[i * 4 + 1] = out.data[i * 4 + 2] = g;
    out.data[i * 4 + 3] = 255;
  }
  x.putImageData(out, 0, 0);
  return c;
}

/* ---------- walnut desk ---------- */
export function woodMaps() {
  const W = 1024, H = 512;
  const [cc, x] = canvas(W, H);
  const [hc, h] = canvas(W, H);
  x.fillStyle = "#5a3f2b";
  x.fillRect(0, 0, W, H);
  h.fillStyle = "#808080";
  h.fillRect(0, 0, W, H);
  const r = rng(11);
  for (let i = 0; i < 260; i++) {
    const y = r() * H, a = r() * 0.16, dark = r() > 0.5, lw = 0.6 + r() * 2.2, amp = 2 + r() * 4;
    x.strokeStyle = dark ? `rgba(20,10,4,${a})` : `rgba(210,160,110,${a * 0.7})`;
    h.strokeStyle = dark ? `rgba(0,0,0,${Math.min(1, a * 3.2)})` : `rgba(255,255,255,${Math.min(1, a * 2.4)})`;
    x.lineWidth = h.lineWidth = lw;
    x.beginPath();
    h.beginPath();
    x.moveTo(0, y);
    h.moveTo(0, y);
    for (let px = 0; px <= W; px += 64) {
      const yy = y + Math.sin(px * 0.01 + i) * amp;
      x.lineTo(px, yy);
      h.lineTo(px, yy);
    }
    x.stroke();
    h.stroke();
  }
  // open pores: tiny dark dashes along the grain
  for (let i = 0; i < 5200; i++) {
    const px = r() * W, py = r() * H, l = 2 + r() * 7;
    h.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.4})`;
    h.fillRect(px, py, l, 1);
    x.fillStyle = "rgba(20,10,4,0.10)";
    x.fillRect(px, py, l, 1);
  }
  // a few knots: concentric rings in both colour and height
  for (let k = 0; k < 4; k++) {
    const kx = 80 + r() * (W - 160), ky = 60 + r() * (H - 120), rr = 14 + r() * 22;
    for (let ring = 6; ring > 0; ring--) {
      const f = ring / 6;
      x.fillStyle = `rgba(35,18,8,${0.10 + (1 - f) * 0.07})`;
      h.fillStyle = `rgba(${ring % 2 ? 0 : 255},${ring % 2 ? 0 : 255},${ring % 2 ? 0 : 255},0.22)`;
      for (const g of [x, h]) { g.beginPath(); g.ellipse(kx, ky, rr * f * 2.2, rr * f * 0.8, 0, 0, 7); g.fill(); }
    }
  }
  const rough = roughnessFromHeight(hc, 0.3, 0.7);
  const [sc, s] = canvas(512, 256); // clearcoat roughness: the lacquer is smudged where hands rest
  s.fillStyle = "#1c1c1c";
  s.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 90; i++) {
    const g = s.createRadialGradient(0, 0, 0, 0, 0, 1);
    const cx = r() * 512, cy = r() * 256, rad = 14 + r() * 50;
    s.save();
    s.translate(cx, cy);
    s.scale(rad, rad * (0.5 + r() * 0.6));
    g.addColorStop(0, `rgba(190,190,190,${0.12 + r() * 0.2})`);
    g.addColorStop(1, "rgba(190,190,190,0)");
    s.fillStyle = g;
    s.beginPath();
    s.arc(0, 0, 1, 0, 7);
    s.fill();
    s.restore();
  }
  return {
    map: tex(cc, true),
    height: tex(hc),
    normal: tex(normalFromHeight(hc, 2.4)),
    roughness: tex(rough),
    smudge: tex(sc),
  };
}

/* ---------- painted plaster wall ---------- */
export function plasterMaps() {
  const W = 512, H = 256;
  const [hc, h] = canvas(W, H);
  h.fillStyle = "#808080";
  h.fillRect(0, 0, W, H);
  const r = rng(5);
  for (let i = 0; i < 700; i++) {
    const cx = r() * W, cy = r() * H, rad = 6 + r() * 38;
    const g = h.createRadialGradient(cx, cy, 0, cx, cy, rad);
    const v = r() > 0.5 ? 255 : 0;
    g.addColorStop(0, `rgba(${v},${v},${v},${0.05 + r() * 0.07})`);
    g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    h.fillStyle = g;
    h.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 9000; i++) {
    h.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.12)";
    h.fillRect(r() * W, r() * H, 1.5, 1.5);
  }
  return { height: tex(hc), normal: tex(normalFromHeight(hc, 1.1)), roughness: tex(roughnessFromHeight(hc, 0.82, 1.0)) };
}

/* ---------- polished concrete floor (tiles seamlessly) ---------- */
export function floorMaps() {
  const S = 256;
  const [hc, h] = canvas(S, S);
  h.fillStyle = "#808080";
  h.fillRect(0, 0, S, S);
  const r = rng(23);
  for (let i = 0; i < 1400; i++) {
    const cx = r() * S, cy = r() * S, rad = 2 + r() * 14;
    const g = h.createRadialGradient(cx, cy, 0, cx, cy, rad);
    const v = r() > 0.5 ? 255 : 0;
    g.addColorStop(0, `rgba(${v},${v},${v},${0.08 + r() * 0.1})`);
    g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    h.fillStyle = g;
    h.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  return { normal: tex(normalFromHeight(hc, 0.7), false, [14, 14]), roughness: tex(roughnessFromHeight(hc, 0.3, 0.75), false, [14, 14]) };
}
