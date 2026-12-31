// The film look for a three.js scene. The scene is drawn to an HDR target with a depth texture, then
// one shader adds bloom, depth of field, colour fringes, a colour grade, vignette, grain and an
// optional letterbox. For a pass of your own (ink edges from depth, streaks, god rays), copy this
// file beside the scene, add to FRAG and its uniforms, and hand it to three3D as `render`.
import * as THREE from "three";

const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform sampler2D tDepth;
uniform vec2 uRes; uniform float uFrame;
uniform float uBloom, uThresh, uFocus, uAperture, uAberr, uVignette, uGrain, uSat, uExposure, uLetterbox;
uniform vec3 uShadow, uHigh;
uniform float uNear, uFar;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
float linDepth(vec2 uv){ float z = texture2D(tDepth, uv).x * 2.0 - 1.0; return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear)); }
vec3 tex(vec2 uv){
  vec2 c = uv - 0.5; float r = dot(c, c);
  vec2 o = c * r * uAberr / uRes.x * 4.0;
  return vec3(texture2D(tColor, uv + o).r, texture2D(tColor, uv).g, texture2D(tColor, uv - o).b);
}
void main(){
  vec2 uv = vUv;
  vec3 col = tex(uv);
  // depth of field: blur radius grows with distance from the focus plane
  if (uAperture > 0.0) {
    float d = linDepth(uv);
    float coc = clamp(abs(d - uFocus) / max(uFocus, 0.001), 0.0, 1.0) * uAperture;
    vec3 acc = col; float n = 1.0;
    for (int i = 0; i < 24; i++) {
      float a = float(i) * 2.39996; float rr = sqrt(float(i) / 24.0);
      vec2 o = vec2(cos(a), sin(a)) * rr * coc / uRes;
      acc += tex(uv + o); n += 1.0;
    }
    col = acc / n;
  }
  // bloom: bright parts, blurred wide
  if (uBloom > 0.0) {
    vec3 b = vec3(0.0); float n = 0.0;
    for (int i = 0; i < 32; i++) {
      float a = float(i) * 2.39996; float rr = sqrt(float(i) / 32.0) * 0.06;
      vec2 o = vec2(cos(a), sin(a)) * rr * vec2(uRes.y / uRes.x, 1.0);
      vec3 s = texture2D(tColor, uv + o).rgb;
      b += max(s - uThresh, 0.0); n += 1.0;
    }
    col += uBloom * b / n * 4.0;
  }
  col *= uExposure;
  col = col / (1.0 + col * 0.15); // gentle shoulder
  // The render target is linear; encode to sRGB, then grade in display space.
  col = mix(col * 12.92, 1.055 * pow(max(col, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, uSat);
  col += uShadow * (1.0 - smoothstep(0.0, 0.5, l)) * 0.12 + uHigh * smoothstep(0.5, 1.0, l) * 0.12;
  vec2 c = uv - 0.5;
  col *= 1.0 - uVignette * smoothstep(0.25, 0.8, length(c * vec2(uRes.x / uRes.y, 1.0)) / max(1.0, uRes.x / uRes.y) * 1.2);
  col += (h(uv * uRes + uFrame * 17.0) - 0.5) * uGrain * 0.12;
  if (uLetterbox > 0.0) {
    float visible = (uRes.x / uLetterbox) / uRes.y;
    if (abs(uv.y - 0.5) > visible * 0.5) col = vec3(0.0);
  }
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
const VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** Returns draw(scene, camera, frame, settings, out) for this renderer; out is a render target, or null for the screen. Settings are in references/kit.md. */
export function filmPass(renderer, width, height) {
  const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4 });
  target.depthTexture = new THREE.DepthTexture(width, height);
  const u = Object.fromEntries(
    Object.entries({
      tColor: target.texture, tDepth: target.depthTexture, uRes: new THREE.Vector2(width, height), uFrame: 0,
      uBloom: 0, uThresh: 0, uFocus: 0, uAperture: 0, uAberr: 0, uVignette: 0, uGrain: 0, uSat: 1, uExposure: 1, uLetterbox: 0,
      uShadow: new THREE.Vector3(), uHigh: new THREE.Vector3(), uNear: 0.1, uFar: 100,
    }).map(([k, value]) => [k, { value }]),
  );
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, depthTest: false, depthWrite: false }));
  quad.frustumCulled = false;
  const screen = new THREE.Scene().add(quad);
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  return (scene, camera, frame, s = {}, out = null) => {
    u.uFrame.value = frame;
    u.uBloom.value = s.bloom ?? 0;
    u.uThresh.value = s.bloomThreshold ?? 0.8;
    u.uFocus.value = s.focus ?? 5;
    u.uAperture.value = s.aperture ?? 0;
    u.uAberr.value = s.aberration ?? 0;
    u.uVignette.value = s.vignette ?? 0;
    u.uGrain.value = s.grain ?? 0;
    u.uSat.value = s.saturation ?? 1;
    u.uExposure.value = s.exposure ?? 1;
    u.uLetterbox.value = s.letterbox ?? 0;
    u.uShadow.value.set(...(s.shadowTint ?? [0, 0, 0]));
    u.uHigh.value.set(...(s.highlightTint ?? [0, 0, 0]));
    u.uNear.value = camera.near;
    u.uFar.value = camera.far;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(out);
    renderer.render(screen, flat);
  };
}
