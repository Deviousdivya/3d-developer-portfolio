import * as THREE from "three";
import { Effect, EffectAttribute, BlendFunction } from "postprocessing";

/* Cinematic colour grading, applied to the linear HDR image just before tone mapping.
 *  - lift / gamma / gain style slope-offset-power (ASC CDL) plus a gentle filmic contrast around mid-grey
 *  - split toning: cool teal in the shadows, warm amber in the highlights
 *  - saturation that rolls off in the very bright areas so lights bloom to white instead of going neon */
const GRADE = /* glsl */ `
uniform vec3 slope;
uniform vec3 offset;
uniform vec3 power;
uniform vec3 shadowTint;
uniform vec3 highlightTint;
uniform float split;
uniform float saturation;
uniform float contrast;

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = max(inputColor.rgb, 0.0);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c *= mix(vec3(1.0), shadowTint, (1.0 - smoothstep(0.0, 0.35, l)) * split);
  c *= mix(vec3(1.0), highlightTint, smoothstep(0.25, 1.4, l) * split);
  c = pow(max(c * slope + offset, 0.0), power);
  c = max((c - 0.18) * contrast + 0.18, 0.0);
  float l2 = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float sat = saturation * (1.0 - smoothstep(1.2, 4.0, l2) * 0.6);
  c = mix(vec3(l2), c, sat);
  outputColor = vec4(c, inputColor.a);
}`;

export class GradeEffect extends Effect {
  constructor() {
    super("GradeEffect", GRADE, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map([
        ["slope", new THREE.Uniform(new THREE.Vector3(1.04, 1.0, 0.95))],
        ["offset", new THREE.Uniform(new THREE.Vector3(0.0, 0.002, 0.006))],
        ["power", new THREE.Uniform(new THREE.Vector3(1.0, 1.0, 1.02))],
        ["shadowTint", new THREE.Uniform(new THREE.Vector3(0.9, 1.0, 1.1))],
        ["highlightTint", new THREE.Uniform(new THREE.Vector3(1.08, 1.0, 0.9))],
        ["split", new THREE.Uniform(0.85)],
        ["saturation", new THREE.Uniform(1.08)],
        ["contrast", new THREE.Uniform(1.07)],
      ]),
    });
  }
}

/* Camera motion blur. The picture is smeared along the direction the scene is sliding across the screen, by an amount
 * proportional to how fast it is sliding. When the camera is still (strength 0) the shader returns the pixel untouched,
 * so it costs almost nothing while you are reading. `shift` is the screen-space (uv) distance travelled per frame. */
const MOTION = /* glsl */ `
uniform vec2 shift;
uniform float samples;

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  float len = length(shift);
  if (len < 0.0004) { outputColor = inputColor; return; }
  vec4 acc = inputColor;
  float wsum = 1.0;
  for (int i = 1; i <= 6; i++) {
    float f = float(i) / 6.0;
    float w = 1.0 - f * 0.6;
    acc += texture2D(inputBuffer, uv + shift * f * 0.5) * w;
    acc += texture2D(inputBuffer, uv - shift * f * 0.5) * w;
    wsum += 2.0 * w;
  }
  outputColor = acc / wsum;
}`;

export class MotionBlurEffect extends Effect {
  constructor() {
    super("MotionBlurEffect", MOTION, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map([
        ["shift", new THREE.Uniform(new THREE.Vector2())],
        ["samples", new THREE.Uniform(6)],
      ]),
    });
  }
  setShift(x, y) {
    this.uniforms.get("shift").value.set(x, y);
  }
}
