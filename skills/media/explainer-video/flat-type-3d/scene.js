// three.js drawing of film.mjs: flat, unlit shapes. You should not need to change this file.
// Each frame is the average of SUB moments, for motion blur and clean edges.
import * as THREE from "./three.module.min.js";
import { makeFilm, FOV } from "./space.mjs";
import { film, COLOR } from "./film.mjs";
import { DATA } from "./data.js";
const { width: W, height: H, fps } = DATA, SUB = 24, SHUTTER = 0.5 / fps, F = makeFilm(DATA); film(F);
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("stage"), antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, W / H, 0.05, 400); camera.matrixAutoUpdate = false;
const paint = Object.fromEntries(Object.entries(COLOR).map(([k, v]) => [k, new THREE.Color(v)])), geo = { sheet: new THREE.PlaneGeometry(1, 1) }, pool = {}, MAX = 200, mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
const pts = (r) => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new THREE.Vector2(r[i], r[i + 1])); return o; };
const shape = (g) => (geo[g] ??= new THREE.ShapeGeometry(F.glyphs[g].p.map((rings) => { const s = new THREE.Shape(pts(rings[0])); s.holes = rings.slice(1).map((r) => new THREE.Path(pts(r))); return s; }), 1));
const bucket = (g) => (pool[g] ??= (() => { const m = new THREE.InstancedMesh(shape(g), mat, MAX); m.setColorAt(0, new THREE.Color()); m.frustumCulled = false; m.count = 0; scene.add(m); return m; })());
const M = new THREE.Matrix4(), set = (m) => M.set(m[0], m[3], m[6], m[9], m[1], m[4], m[7], m[10], m[2], m[5], m[8], m[11], 0, 0, 0, 1);
const target = (type) => new THREE.WebGLRenderTarget(W, H, { type, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const one = target(THREE.HalfFloatType), sum = target(THREE.FloatType), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = (o) => { const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", ...o })); q.frustumCulled = false; s.add(q); return s; };
const add = quad({ uniforms: { a: { value: one.texture } }, fragmentShader: `varying vec2 v; uniform sampler2D a; void main() { gl_FragColor = vec4(texture2D(a, v).rgb / ${SUB}.0, 1.0); }`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
const show = quad({ uniforms: { a: { value: sum.texture } }, fragmentShader: "varying vec2 v; uniform sampler2D a; void main() { vec3 c = texture2D(a, v).rgb; gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)), 1.0); }" });
export function render(t) {
  renderer.setRenderTarget(sum); renderer.setClearColor(0, 1); renderer.clear();
  for (let i = 0; i < SUB; i++) {
    const { cam, ground, shapes } = F.frame(t + (SHUTTER * (i + 0.5)) / SUB);
    for (const m of Object.values(pool)) m.count = 0;
    for (const s of shapes) { if (!F.glyphs[s.g]?.p.length && s.g !== "sheet") continue; const b = bucket(s.g); if (b.count >= MAX) throw new Error("more than 200 on screen of " + s.g); b.setMatrixAt(b.count, set(s.m)); if (!paint[s.color]) throw new Error(`COLOR has no "${s.color}"`); b.setColorAt(b.count++, paint[s.color]); }
    for (const m of Object.values(pool)) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
    camera.matrix.copy(set(cam)); camera.matrixWorldNeedsUpdate = true;
    camera.setViewOffset(W, H, ((0.5 + i * 0.7548776662466927) % 1) - 0.5, ((0.5 + i * 0.5698402909980532) % 1) - 0.5, W, H);
    renderer.setRenderTarget(one); renderer.setClearColor(paint[ground], 1); renderer.clear(); renderer.render(scene, camera);
    renderer.setRenderTarget(sum); renderer.render(add, flat);
  }
  renderer.setRenderTarget(null); renderer.render(show, flat); renderer.getContext().finish();
}
window.__film.render = render; render(window.__film.t); window.__film.ready();
