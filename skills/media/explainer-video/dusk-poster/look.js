// The dusk-poster look for three.js. Light picks one of a few flat inks for every surface; nothing has an outline.
// Colours are the screen's own (sRGB) from end to end, so a hex written here is the hex in the film.
import * as THREE from "three";

const v3 = (hex) => { const n = parseInt(hex.slice(1), 16); return new THREE.Vector3(n >> 16 & 255, n >> 8 & 255, n & 255).divideScalar(255); };
const pair = (a, b = a) => [v3(a), v3(b)];

// Shared by every material. Two moods live side by side; uWave is where the second one ends.
export const world = {
  uTime: { value: 0 },
  uSun: { value: new THREE.Vector3(0, 0.3, -1).normalize() },       // where the disc hangs
  uKey: { value: new THREE.Vector3(-0.66, 0.55, 0.1).normalize() }, // where the light comes from; not the same place
  uCentre: { value: new THREE.Vector3() },
  uWave: { value: -1 },                                             // metres from uCentre painted in mood B
  uWaveSky: { value: -1 },                                          // the same for the sky, in radians from the sun
  uLampPos: { value: new THREE.Vector3() },
  uLampPower: { value: 0 },
  uHaze: { value: new THREE.Vector4(60, 420, 9, 0.85) },            // starts at, full at, height of the mist, most
  uSky: { value: [...["#f6e3b1", "#eba95a", "#e5723c", "#c9462f", "#8f2a41", "#5c1a3a"].map(v3), ...["#b9e0a6", "#74bd97", "#43948a", "#28706f", "#185156", "#0c3543"].map(v3)] },
  uRing: { value: [0.112, 0.152, 0.198, 0.255, 0.335] },
};

const NOISE = /* glsl */ `
float h31(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float cut(float edge, float x){ float w = max(fwidth(x), 1e-4) * 0.75; return smoothstep(edge - w, edge + w, x); }
`;
// Flat rings round the sun. rough shifts the ring edges, which is how the sea breaks them up.
const SKY = /* glsl */ `
uniform vec3 uSky[12]; uniform float uRing[5]; uniform vec3 uSun; uniform float uWaveSky;
vec3 skyInk(vec3 d, float rough){
  float a = acos(clamp(dot(normalize(d), uSun), -1.0, 1.0)) + rough;
  float w = max(fwidth(a), 1e-5) * 0.8;
  vec3 A = uSky[0], B = uSky[6];
  for (int i = 0; i < 5; i++) { float k = smoothstep(uRing[i] - w, uRing[i] + w, a); A = mix(A, uSky[i + 1], k); B = mix(B, uSky[i + 7], k); }
  float deep = smoothstep(0.33, 0.95, a) * 0.55;
  return mix(A, B, 1.0 - smoothstep(uWaveSky - w, uWaveSky + w, a)) * (1.0 - deep);
}`;
const HAZE = /* glsl */ `
uniform vec4 uHaze;
vec3 haze(vec3 col, vec3 pos, vec3 cam){
  float d = distance(pos, cam);
  float far = clamp((d - uHaze.x) / (uHaze.y - uHaze.x), 0.0, 1.0);
  float low = exp(-max(pos.y, 0.0) / uHaze.z) * smoothstep(uHaze.x * 0.4, uHaze.x * 1.4, d);
  vec3 way = normalize(vec3(pos.x - cam.x, max(pos.y - cam.y, 0.0) * 0.2 + d * 0.05, pos.z - cam.z));
  float out_ = max(0.10, 0.36 - acos(clamp(dot(way, uSun), -1.0, 1.0)));   // always the sky's outer ink: never the edge of a ring on the ground
  return mix(col, skyInk(way, out_), min(max(floor(far * 4.0 + 0.5) / 4.0, low * 0.62), uHaze.w));
}`;

const VERT = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
attribute float seed;
varying vec3 vPos, vNor, vHome;
void main(){
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <worldpos_vertex>
  vec4 wp = vec4(position, 1.0); vec3 n = normal;
  #ifdef USE_INSTANCING
    wp = instanceMatrix * wp; n = mat3(instanceMatrix) * n;
  #endif
  wp = modelMatrix * wp; vNor = normalize(mat3(modelMatrix) * n);
  vPos = wp.xyz; vHome = position + seed * 37.0;
  #include <shadowmap_vertex>
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAG = /* glsl */ `
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec3 vPos, vNor, vHome;
uniform vec3 uInk[10]; uniform float uRough, uGrainScale, uRim, uGlow, uTime, uWave, uLampPower; uniform vec3 uKey, uCentre, uLampPos;
${NOISE}${SKY}${HAZE}
void main(){
  vec3 N = normalize(vNor) * (gl_FrontFacing ? 1.0 : -1.0), V = normalize(cameraPosition - vPos);
  // Two sizes of noise: large ones bend the edge of the shadow, small ones chip it.
  float big = noise(vHome * uGrainScale) - 0.5, small = noise(vHome * uGrainScale * vec3(3.1, 6.0, 3.1) + 9.0) - 0.5;
  float torn = (big * 0.95 + small * 0.16) * uRough;
  float ndl = dot(N, uKey);
  float shadow = step(0.5, getShadowMask());
  float sun = cut(0.34, ndl + torn * 0.5) * shadow;
  float soft = ndl * 0.5 + 0.5 + torn * 0.32 + N.y * 0.10;       // the shape inside the shadow side
  float b = 1.0 - smoothstep(-0.4, 0.4, distance(vPos.xz, uCentre.xz) + (noise(vPos * 0.35) - 0.5) * 5.0 - uWave);
  #define INK(i) mix(uInk[i], uInk[i + 5], b)
  vec3 col = mix(INK(0), INK(1), cut(0.36, soft));
  col = mix(col, INK(2), cut(0.62, soft));
  col = mix(col, INK(3), sun);
  col = mix(col, INK(4), sun * cut(0.80, ndl + torn * 0.45));
  // Thin rim on the side of the light, for figures that are otherwise one dark shape.
  float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.0);
  col = mix(col, INK(4), uRim * cut(0.42, rim * clamp(ndl * 0.8 + 0.45, 0.0, 1.0)));
  // A lamp paints two more steps of warm ink.
  vec3 L = uLampPos - vPos; float ld = length(L);
  float lamp = uLampPower * clamp(dot(N, L / ld), 0.0, 1.0) / (1.0 + ld * ld * 0.02) + torn * 0.12 * step(0.001, uLampPower);
  col = mix(col, mix(col, vec3(0.93, 0.47, 0.18), 0.62), cut(0.28, lamp));
  col = mix(col, vec3(1.0, 0.75, 0.38), cut(0.62, lamp) * 0.9);
  col = mix(col, INK(4), uGlow);
  gl_FragColor = vec4(mix(haze(col, vPos, cameraPosition), INK(4) * 1.25, uGlow), 1.0);
}`;

/** ink([deep, shade, mid, lit, edge], the same five for mood B, options): a surface that is always one of five flat colours. */
export function ink(a, b = a, { rough = 0.55, grain = 1, rim = 0, glow = 0, side = THREE.FrontSide } = {}) {
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, {}]);
  Object.assign(uniforms, world, { uInk: { value: [...a.map(v3), ...b.map(v3)] }, uRough: { value: rough }, uGrainScale: { value: grain }, uRim: { value: rim }, uGlow: { value: glow } });
  return new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, lights: true, side });
}

/** One flat colour: the black foreground, far silhouettes. air = 0 keeps it free of haze. */
export function flat(a, b = a, { air = 0, opacity = 1, blending = THREE.NormalBlending } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...world, uA: { value: v3(a) }, uB: { value: v3(b) }, uAir: { value: air }, uOpacity: { value: opacity } }, side: THREE.DoubleSide, transparent: opacity < 1, depthWrite: opacity >= 1, blending,
    vertexShader: `varying vec3 vPos; void main(){ vec4 p = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        p = instanceMatrix * p;
      #endif
      p = modelMatrix * p; vPos = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec3 vPos; uniform vec3 uA, uB, uCentre; uniform float uAir, uWave, uOpacity; ${SKY}${HAZE}
      void main(){ vec3 c = mix(uA, uB, 1.0 - smoothstep(-0.4, 0.4, distance(vPos.xz, uCentre.xz) - uWave)); gl_FragColor = vec4(mix(c, haze(c, vPos, cameraPosition), uAir), uOpacity); }`,
  });
}

/** The sky: flat rings, and lens-shaped clouds. clouds: [azimuth, height, half width, half thickness] in radians, 0 = the sun's side. */
export function sky(clouds) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.ShaderMaterial({
    uniforms: { ...world, uCloud: { value: clouds.map((c) => new THREE.Vector4(...c)) } }, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position.z = gl_Position.w * 0.9999; }`,
    fragmentShader: `varying vec3 vDir; uniform float uTime; uniform vec4 uCloud[${clouds.length}]; ${NOISE}${SKY}
      void main(){ vec3 d = normalize(vDir); vec3 col = skyInk(d, 0.0);
        float el = asin(d.y), az = atan(d.x, -d.z), k = 0.0;
        for (int i = 0; i < ${clouds.length}; i++) { vec4 c = uCloud[i]; float x = (az - c.x - uTime * 0.0012) / c.z; float y = (el - c.y) / c.w;
          float top = (1.0 - x * x) * (0.75 + 0.5 * noise(vec3(x * 3.0, float(i) * 7.0, 1.0)));
          k = max(k, (1.0 - smoothstep(-0.06, 0.06, y - top)) * smoothstep(-0.28, -0.16, y + 0.12 * x) * step(abs(x), 1.0)); }
        col = mix(col, skyInk(normalize(mix(d, uSun, 0.42)), 0.02), k * 0.9);
        gl_FragColor = vec4(col, 1.0); }`,
  }));
  m.frustumCulled = false; m.renderOrder = -10;
  return m;
}

/** Still water that mirrors the rings in torn horizontal strips, and one round tower { x, z, r, h } as a dark shape. */
export function sea(tower) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { ...world, uTower: { value: new THREE.Vector4(tower.x, tower.z, tower.r, tower.h) }, uBoat: { value: new THREE.Vector3(0, 0, 0) } },
    vertexShader: `varying vec3 vPos; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); vPos = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec3 vPos; uniform float uTime, uWave; uniform vec4 uTower; uniform vec3 uCentre, uBoat; ${NOISE}${SKY}${HAZE}
      void main(){
        vec3 I = vPos - cameraPosition; float d = length(I); I /= d;
        float s = 1.0 + d * 0.035;                                    // strips keep their size on screen
        float n = noise(vec3(vPos.x * 0.10 / s, vPos.z * 0.95 / s, uTime * 0.35)) - 0.5;
        float f = noise(vec3(vPos.x * 0.34 / s, vPos.z * 2.6 / s, uTime * 0.6 + 4.0)) - 0.5;
        float strip = floor((n * 1.3 + f * 0.7) * 6.0) / 6.0;
        vec3 R = normalize(vec3(I.x + strip * 0.05, -I.y + 0.02 + abs(strip) * 0.05, I.z));
        vec3 col = skyInk(R, strip * 0.16);
        vec2 to = uTower.xy - vPos.xz, r2 = R.xz; float t = dot(to, r2) / dot(r2, r2);
        float off = distance(vPos.xz + r2 * t, uTower.xy) + strip * 2.6, y = t * R.y;
        float b = 1.0 - smoothstep(-0.4, 0.4, distance(vPos.xz, uCentre.xz) + n * 6.0 - uWave);
        vec3 dark = mix(vec3(0.17, 0.07, 0.17), vec3(0.03, 0.13, 0.18), b);
        float tw = step(0.0, t) * (1.0 - cut(uTower.z * (1.0 - 0.3 * y / uTower.w), off)) * step(y, uTower.w);
        col = mix(col, dark, 0.26 + 0.50 * tw);
        col = mix(col, dark * 0.75, smoothstep(0.10, 0.62, -I.y) * 0.72);  // looking down you see the depth, not the sky
        float ring = abs(distance(vPos.xz * vec2(1.0, 1.0), uBoat.xy) - uBoat.z); 
        col = mix(col, skyInk(vec3(0.0, 0.32, -1.0), 0.06), (1.0 - smoothstep(0.05, 0.12, ring)) * step(0.01, uBoat.z) * 0.5);
        gl_FragColor = vec4(haze(col, vPos, cameraPosition), 1.0); }`,
  }));
  return m;
}

const QUAD = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
/** The finish: a wide soft glow from the bright inks, a paper tooth, a vignette. Settings: glow, threshold, grain, vignette. */
export function finish(renderer, w, h) {
  const type = THREE.HalfFloatType, full = new THREE.WebGLRenderTarget(w, h, { type, samples: 4 });
  const [s1, s2] = [0, 1].map(() => new THREE.WebGLRenderTarget(w >> 2, h >> 2, { type }));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const stage = (uniforms, body) => { const m = new THREE.ShaderMaterial({ uniforms, vertexShader: QUAD, fragmentShader: `varying vec2 vUv; ${body}`, depthTest: false, depthWrite: false }); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; return { scene: new THREE.Scene().add(q), u: uniforms }; };
  const bright = stage({ t: { value: full.texture }, th: { value: 0.7 } }, `uniform sampler2D t; uniform float th; void main(){ vec3 c = texture2D(t, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(th, th + 0.35, l), 1.0); }`);
  const blur = stage({ t: { value: null }, d: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 d; void main(){ vec3 s = vec3(0.0); float n = 0.0; for (int i = -12; i <= 12; i++) { float g = exp(-float(i * i) / 60.0); s += texture2D(t, vUv + d * float(i)).rgb * g; n += g; } gl_FragColor = vec4(s / n, 1.0); }`);
  const last = stage({ t: { value: full.texture }, g: { value: s1.texture }, glow: { value: 0.3 }, grain: { value: 0.3 }, vig: { value: 0.3 }, f: { value: 0 }, res: { value: new THREE.Vector2(w, h) } }, `uniform sampler2D t, g; uniform float glow, grain, vig, f; uniform vec2 res; ${NOISE}
    void main(){ vec3 c = texture2D(t, vUv).rgb, b = texture2D(g, vUv).rgb * glow; c = 1.0 - (1.0 - min(c, 1.0)) * (1.0 - min(b, 1.0));
      vec2 p = vUv * res; float tooth = noise(vec3(mat2(0.8, 0.6, -0.6, 0.8) * p / 2.3, 1.0)) * 0.7 + noise(vec3(mat2(0.94, 0.34, -0.34, 0.94) * p / vec2(90.0, 34.0), 5.0)) * 0.5 - 0.6;
      c += tooth * 0.045 * grain; c += (h31(vec3(p, f)) - 0.5) * 0.02 * grain;
      vec2 q = vUv - 0.5; c *= 1.0 - vig * smoothstep(0.3, 0.75, length(q)); gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }`);
  const run = (s, out) => { renderer.setRenderTarget(out); renderer.render(s.scene, cam); };
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  return (scene, camera, frame, s = {}, out = null) => {
    renderer.setRenderTarget(full); renderer.render(scene, camera);
    bright.u.th.value = s.threshold ?? 0.72; run(bright, s1);
    for (const k of [1, 2.2, 4.5]) { blur.u.t.value = s1.texture; blur.u.d.value.set(k / (w >> 2), 0); run(blur, s2); blur.u.t.value = s2.texture; blur.u.d.value.set(0, k / (h >> 2)); run(blur, s1); }
    last.u.glow.value = s.glow ?? 0.35; last.u.grain.value = s.grain ?? 0.6; last.u.vig.value = s.vignette ?? 0.3; last.u.f.value = frame % 97; run(last, out);
  };
}
