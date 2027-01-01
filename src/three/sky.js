import * as THREE from "three";

/* A procedural HDR sky: a warm golden-hour gradient, a sun that drifts slowly, and soft clouds that move with the wind.
 * Nothing is downloaded (no .hdr file): it is computed on the GPU, so it can animate, and the same function draws both
 * the view through the window and the reflections on the glossy surfaces. Values above 1.0 are real HDR (the sun). */
export const sky = {
  uTime: { value: 0 },
  uSunDir: { value: new THREE.Vector3(-0.35, 0.16, -1).normalize() },
  uGain: { value: 1 },
};

// a full 24-hour cycle is overkill for a desk; the sun just breathes between late afternoon and golden hour
export function tickSky(t) {
  sky.uTime.value = t;
  sky.uSunDir.value.set(-0.35 + Math.sin(t * 0.03) * 0.12, 0.14 + Math.sin(t * 0.021 + 1.0) * 0.07, -1).normalize();
}

const VERT = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uSunDir;
uniform float uGain;
varying vec3 vWorld;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + vec2(17.3, 9.1); a *= 0.5; }
  return s;
}

vec3 skyColor(vec3 d) {
  float h = clamp(d.y, -0.1, 1.0);
  vec3 zenith = vec3(0.05, 0.14, 0.40);
  vec3 mid = vec3(0.30, 0.50, 0.80);
  vec3 horizon = vec3(1.05, 0.62, 0.34);
  vec3 col = mix(horizon, mid, smoothstep(0.0, 0.32, h));
  col = mix(col, zenith, smoothstep(0.25, 0.95, h));
  float sd = max(dot(d, normalize(uSunDir)), 0.0);
  col += vec3(1.0, 0.55, 0.22) * pow(sd, 6.0) * 0.55;          // wide warm glow
  col += vec3(1.0, 0.8, 0.5) * pow(sd, 64.0) * 1.6;            // tight halo
  col += vec3(1.0, 0.92, 0.75) * smoothstep(0.9993, 0.9998, sd) * 40.0; // the sun itself (HDR)
  // clouds: project the view ray onto a layer overhead and drift it with the wind
  if (d.y > 0.01) {
    vec2 uv = d.xz / (d.y + 0.18) * 1.1 + vec2(uTime * 0.012, uTime * 0.004);
    float c = smoothstep(0.48, 0.78, fbm(uv));
    float lit = pow(sd, 3.0);
    vec3 cloud = mix(vec3(0.55, 0.58, 0.72), vec3(1.25, 0.82, 0.55), clamp(lit * 1.6 + (1.0 - h) * 0.6, 0.0, 1.0));
    col = mix(col, cloud, c * smoothstep(0.0, 0.18, d.y) * 0.85);
  }
  // ground below the horizon
  col = mix(col, vec3(0.05, 0.05, 0.06), smoothstep(0.0, -0.08, d.y));
  return col;
}

void main() {
  vec3 d = normalize(vWorld - cameraPosition);
  gl_FragColor = vec4(skyColor(d) * uGain, 1.0);
}`;

export function skyMaterial(gain = 1) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: sky.uTime, uSunDir: sky.uSunDir, uGain: { value: gain } },
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.DoubleSide,
    toneMapped: false,
    depthWrite: true,
  });
  return m;
}
