// three.js drawing of film.mjs. You should not need to change this file.
// Each frame is the average of SUB pictures. Every one has its own moment in the shutter, point on the lens,
// pixel offset, sun position and sky direction, which gives motion blur, soft focus, soft shadows and shading
// in the corners.
import * as THREE from "./three.module.min.js";
import { makeSet, FOV } from "./set.mjs";
import { film, COLOR } from "./film.mjs";
import { DATA } from "./data.js";

const { width: W, height: H, fps, letters } = DATA, SUB = 32, SHUTTER = 0.5 / fps;
const set = makeSet(DATA); film(set);
const color = (name) => new THREE.Color([COLOR[name]].flat()[0]);
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("stage"), antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = false;

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, W / H, 1, 600), FLOOR = color("floor");
// ---- what shiny things reflect: a dim room in the floor's colour with soft boxes
{
  const room = new THREE.Scene(), pane = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  room.background = FLOOR.clone().multiplyScalar(0.25);
  pane(-9, 9, 6, 8, 8, 0xfff2dd, 9); pane(10, 5, 5, 3, 9, 0xcfe0ff, 5); pane(0, 12, -6, 14, 4, 0xffffff, 4); pane(0, -8, 0, 40, 40, FLOOR, 1.1); pane(2, 4, 13, 18, 7, 0xffe2b0, 1.7);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(room, 0.03).texture;
}
// ---- light
const sun = new THREE.DirectionalLight(0xffedd2, 2.75), sky = new THREE.DirectionalLight(0xd4e0ff, 0.95);
for (const [l, size, reach] of [[sun, 2048, 1], [sky, 1024, 1.25]]) { l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.userData.reach = reach; l.shadow.radius = 1.5; scene.add(l, l.target); }
scene.add(new THREE.HemisphereLight(0xc8d6ff, FLOOR.clone().multiplyScalar(1.8), 0.26));
const SUN = new THREE.Vector3(-0.78, 1, 1).normalize();

// ---- solids: one instanced mesh for each shape and finish
const BEVEL = 0.022, DEPTH = 0.42, geo = {};
for (const c of set.letters()) {
  const g = letters.glyphs[c]; if (!g.p.length) continue;
  const pts = (r) => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new THREE.Vector2(r[i], r[i + 1])); return o; };
  const shapes = g.p.map((rings) => { const s = new THREE.Shape(pts(rings[0])); s.holes = rings.slice(1).map((r) => new THREE.Path(pts(r))); return s; });
  geo[c] = new THREE.ExtrudeGeometry(shapes, { depth: DEPTH - 2 * BEVEL, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelOffset: -BEVEL, bevelSegments: 3, curveSegments: 1 }).translate(0, 0, -DEPTH / 2 + BEVEL);
}
geo.box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); geo.ball = new THREE.SphereGeometry(1, 48, 32); geo.coin = new THREE.CylinderGeometry(1, 1, 0.3, 40);
// Real metal mostly mirrors the floor and turns dark, so the metal finish is only half metal.
const FINISH = [new THREE.MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.25, envMapIntensity: 0.2 }), new THREE.MeshStandardMaterial({ metalness: 0.45, roughness: 0.22, envMapIntensity: 0.9 }), new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.6 })];
const MAX = 160, pool = {}, paints = Object.fromEntries(Object.keys(COLOR).map((k) => [k, color(k)]));
const bucket = (g, mat) => (pool[g + mat] ??= (() => { const m = new THREE.InstancedMesh(geo[g], FINISH[mat], MAX); m.setColorAt(0, paints.white); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return m; })());
const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: FLOOR, roughness: 0.75, envMapIntensity: 0.12 }));
floor.scale.set(600, 1, 600); floor.receiveShadow = true; scene.add(floor);
const M = new THREE.Matrix4();
function stand(items) {
  for (const m of Object.values(pool)) m.count = 0;
  for (const o of items) {
    if (!paints[o.color]) throw new Error(`COLOR has no "${o.color}"`);
    const m = bucket(o.g, o.mat), a = o.ax, b = o.ay, c = o.az, p = o.o;
    if (m.count >= MAX) throw new Error(`more than ${MAX} of ${o.g} on screen`);
    M.set(a[0], b[0], c[0], p[0], a[1], b[1], c[1], p[1], a[2], b[2], c[2], p[2], 0, 0, 0, 1);
    m.setMatrixAt(m.count, M); m.setColorAt(m.count++, paints[o.color]);
  }
  for (const m of Object.values(pool)) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
}

// ---- averaging and the final grade
const target = (type) => new THREE.WebGLRenderTarget(W, H, { type, depthBuffer: type === THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const one = target(THREE.HalfFloatType), sum = target(THREE.FloatType), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = (m) => { const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); return s; };
const vertexShader = "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const add = quad(new THREE.ShaderMaterial({ uniforms: { a: { value: one.texture }, k: { value: 1 / SUB } }, vertexShader, fragmentShader: "varying vec2 v; uniform sampler2D a; uniform float k; void main() { gl_FragColor = vec4(min(texture2D(a, v).rgb, vec3(6.0)) * k, 1.0); }", blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false }));
const grade = quad(new THREE.ShaderMaterial({ uniforms: { a: { value: sum.texture } }, vertexShader, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 v; uniform sampler2D a;
  // Bright parts roll off toward white instead of clipping; the middle keeps its colour.
  vec3 roll(vec3 c) { return mix(c, 0.7 + 0.3 * (1.0 - exp(-(c - 0.7) / 0.3)), step(0.7, c)); }
  void main() { vec3 c = texture2D(a, v).rgb; vec2 q = v - 0.5; c *= 1.0 - 0.34 * dot(q, q); c = roll(c);
    c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; gl_FragColor = vec4(c, 1.0); }` }));
const r2 = (i) => [(0.5 + i * 0.7548776662466927) % 1, (0.5 + i * 0.5698402909980532) % 1];
const disk = ([a, b]) => [Math.sqrt(a) * Math.cos(6.28318 * b), Math.sqrt(a) * Math.sin(6.28318 * b)];
const V = () => new THREE.Vector3(), eye = V(), aim = V(), right = V(), up = V(), dir = V(), UP = new THREE.Vector3(0, 1, 0), s1 = V().crossVectors(SUN, UP).normalize(), s2 = V().crossVectors(s1, SUN);
function shine(l, d, focus, size) {
  const R = size * l.userData.reach, c = l.shadow.camera;
  l.target.position.copy(focus); l.position.copy(focus).addScaledVector(d, 60 + R); l.target.updateMatrixWorld();
  c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 130 + 2 * R; c.updateProjectionMatrix();
}
export function render(t) {
  renderer.setRenderTarget(sum); renderer.setClearColor(0, 1); renderer.clear();
  for (let i = 0; i < SUB; i++) {
    const F = set.frame(t + (SHUTTER * (i + 0.5)) / SUB); stand(F.items);
    eye.fromArray(F.cam.eye); aim.fromArray(F.cam.target); floor.position.set(aim.x, 0, aim.z);
    dir.subVectors(aim, eye).normalize(); right.crossVectors(dir, UP).normalize(); up.crossVectors(right, dir);
    const [lx, ly] = disk(r2(i * 3 + 1)), lens = 0.0042 * F.cam.focus;
    camera.position.copy(eye).addScaledVector(right, lx * lens).addScaledVector(up, ly * lens); camera.lookAt(aim);
    const [px, py] = r2(i); camera.setViewOffset(W, H, px - 0.5, py - 0.5, W, H);
    const size = F.cam.focus * 0.62, [sx, sy] = disk(r2(i * 5 + 2));
    shine(sun, dir.copy(SUN).addScaledVector(s1, sx * 0.075).addScaledVector(s2, sy * 0.075).normalize(), aim, size);
    const [a, b] = r2(i * 7 + 3), q = Math.sqrt(a) * 0.97; // more light from above: cosine weighted
    shine(sky, dir.set(q * Math.cos(6.28318 * b), Math.sqrt(1 - q * q), q * Math.sin(6.28318 * b)), aim, size);
    renderer.setRenderTarget(one); renderer.setClearColor(FLOOR, 1); renderer.clear(); renderer.render(scene, camera);
    renderer.setRenderTarget(sum); renderer.render(add, flat);
  }
  renderer.setRenderTarget(null); renderer.render(grade, flat); renderer.getContext().finish();
}
window.__film.render = render; render(window.__film.t); window.__film.ready();
