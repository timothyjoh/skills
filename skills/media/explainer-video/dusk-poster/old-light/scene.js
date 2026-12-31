// The Old Light: a test film for the dusk-poster look. Every frame depends on its number alone.
import { THREE, at, beatRange, captions, clamp, hash, lerp, prog, rng, sec, seconds, fps, show, smootherstep, smoothstep, easeOutCubic, three3D } from "./kit/kit.js";
import { finish, flat, ink, sea, sky, world } from "./look.js";
import { gait, person, stride } from "./figure.js";

const DARK = at("dark", { beat: 1 }), LIT = at("lit", { beat: 3 });
const CUT2 = beatRange(1).from, CUT3 = beatRange(2).from - 6, CUT4 = beatRange(3).from - sec(0.62), CUT5 = LIT + sec(1.75);
const END = Math.round(seconds * fps);

const STONE = [["#1d1630", "#322e52", "#535577", "#ee8547", "#ffb972"], ["#061824", "#0e2e3e", "#1c4c57", "#4f9b8b", "#b4e2b4"]];
const DARKS = [["#0d0614", "#170a1c", "#2a1226", "#d4602f", "#ff9c55"], ["#020b13", "#04141d", "#0a242c", "#357c74", "#93d3ae"]];
const COAT = [["#8c4a14", "#c98212", "#f0b01c", "#ffd02e", "#ffe88a"], ["#7d5a12", "#b98b14", "#e6b41f", "#ffd63a", "#fff0a0"]];

const box = (x, y, z, c = 0.06) => { // a box with a cut edge all round: the edge is what catches the light
  const s = new THREE.Shape(); const [w, h] = [x / 2 - c, y / 2 - c];
  s.moveTo(-w, -h).lineTo(w, -h).lineTo(w, h).lineTo(-w, h).closePath();
  return new THREE.ExtrudeGeometry(s, { depth: z - 2 * c, bevelEnabled: true, bevelSize: c, bevelThickness: c, bevelSegments: 1 }).translate(0, 0, -z / 2 + c);
};
const lathe = (pts, n = 24) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
const seeded = (geo, n, k) => { geo.setAttribute("seed", new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => hash(k, i)), 1)); return geo; };

const COATS = { rough: 0.35, grain: 3, rim: 0.7 };
const keeper = () => person({ coat: ink(...COAT, COATS), skirt: ink(...COAT, { ...COATS, rough: 0.12 }), dark: ink(...DARKS, { rough: 0.3, grain: 4, rim: 1 }) });
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const world3d = three3D(({ scene, camera, renderer }) => {
  const sunLight = new THREE.DirectionalLight("#fff", 1); sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(4096, 4096); sunLight.shadow.bias = -0.0006; sunLight.shadow.normalBias = 0.05;
  scene.add(sunLight, sunLight.target);
  const shine = (target, size) => { sunLight.target.position.copy(target); sunLight.position.copy(target).addScaledVector(world.uKey.value, 120); const c = sunLight.shadow.camera; Object.assign(c, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 260 }); c.updateProjectionMatrix(); };

  scene.add(sky([[-0.30, 0.44, 0.24, 0.012], [0.27, 0.36, 0.20, 0.010], [-0.21, 0.17, 0.15, 0.008], [0.34, 0.60, 0.25, 0.013], [0.18, 0.115, 0.13, 0.006]]));
  const water = sea({ x: 0, z: 0, r: 6, h: 50 }); scene.add(water);
  const outside = new THREE.Group(), lens = new THREE.Group(); scene.add(outside, lens);

  // The tower: rings of cut blocks that can drift apart.
  const stone = ink(...STONE, { rough: 0.62, grain: 0.9 }), trim = ink(...STONE, { rough: 0.4, grain: 1.6 }), dark = ink(...DARKS, { rough: 0.4, grain: 1.5, rim: 0.5 });
  const COURSES = 17, H = 2.3, BLOCKS = 11, radius = (y) => 6.1 - 2.5 * Math.pow(y / 39, 0.8);
  const rings = Array.from({ length: COURSES }, (_, c) => {
    const r = radius(c * H), half = Math.PI / BLOCKS - 0.012, s = new THREE.Shape();
    for (let i = 0; i <= 5; i++) { const a = -half + (2 * half * i) / 5; s[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r); }
    for (let i = 5; i >= 0; i -= 5) { const a = -half + (2 * half * i) / 5; s.lineTo(Math.sin(a) * (r - 1.5), Math.cos(a) * (r - 1.5)); }
    const geo = new THREE.ExtrudeGeometry(s, { depth: H - 0.2, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelOffset: -0.09, bevelSegments: 1 }).rotateX(-Math.PI / 2);
    const m = new THREE.InstancedMesh(seeded(geo, BLOCKS, c), stone, BLOCKS); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; outside.add(m); return m;
  });
  const placeTower = (split, frame) => rings.forEach((m, c) => {
    for (let i = 0; i < BLOCKS; i++) {
      const k = hash(c, i, 5), loose = split * smoothstep(clamp((hash(c, i, 6) * 0.7 + c / COURSES * 0.6 - 0.15) * 1.3)), a = ((i + (c % 2) * 0.5) / BLOCKS) * Math.PI * 2, sway = Math.sin(frame * 0.05 + k * 9) * 0.12 * loose;
      Q.setFromEuler(E.set((hash(c, i, 1) - 0.5) * 0.7 * loose, a + (hash(c, i, 2) - 0.5) * 0.35 * loose, (hash(c, i, 3) - 0.5) * 0.5 * loose));
      const out = loose * (0.5 + 2.6 * k); P.set(Math.sin(a) * -out, c * H + 0.09 + loose * (hash(c, i, 4) - 0.3) * 1.6 + sway, Math.cos(a) * -out);
      m.setMatrixAt(i, M.compose(P, Q, S));
    } m.instanceMatrix.needsUpdate = true; });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 4.2, 38, 24).translate(0, 19, 0), dark); outside.add(core);

  // Steps that wind up the outside.
  const STEPS = 118, TURNS = 1.9, stepAt = (u) => { const y = lerp(1.4, 38.2, u), a = -0.9 + u * TURNS * Math.PI * 2; return { y, a, r: radius(y) + 0.62 }; };
  const steps = new THREE.InstancedMesh(seeded(box(0.66, 0.26, 1.7, 0.05), STEPS, 77), trim, STEPS); steps.castShadow = steps.receiveShadow = true; steps.frustumCulled = false; outside.add(steps);
  for (let i = 0; i < STEPS; i++) { const { y, a, r } = stepAt(i / (STEPS - 1)); steps.setMatrixAt(i, M.compose(P.set(Math.sin(a) * r, y - 0.13, Math.cos(a) * r), Q.setFromEuler(E.set(0, a, 0)), S)); }

  // Gallery, lantern room, roof.
  const top = COURSES * H, headG = new THREE.Group(); headG.position.y = top; outside.add(headG);
  const put = (geo, mat, parent = headG) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  put(lathe([[0, 0], [3.7, 0], [4.9, 0.7], [5.0, 0.8], [5.0, 1.15], [4.9, 1.25], [0, 1.25]], 26), trim);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; put(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 6).translate(Math.sin(a) * 4.75, 1.85, Math.cos(a) * 4.75), dark); }
  for (const y of [1.95, 2.45]) put(new THREE.TorusGeometry(4.75, 0.06, 6, 60).rotateX(Math.PI / 2).translate(0, y, 0), dark);
  put(lathe([[0, 1.25], [2.6, 1.25], [2.6, 2.2], [2.3, 2.3], [0, 2.3]], 12), trim);
  const glassOn = ink(["#ffe9b0", "#ffe9b0", "#ffe9b0", "#ffe9b0", "#fff0c4"], undefined, { glow: 1 }), glassOff = ink(...DARKS, { rough: 0.3, rim: 1 });
  const glass = put(new THREE.CylinderGeometry(1.95, 1.95, 3.6, 12).translate(0, 4.1, 0), glassOn); glass.castShadow = false;
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * Math.PI * 2; put(new THREE.CylinderGeometry(0.08, 0.08, 3.7, 6).translate(Math.sin(a) * 2.1, 4.1, Math.cos(a) * 2.1), dark); }
  put(lathe([[2.9, 5.85], [2.95, 6.05], [1.5, 7.3], [0.35, 7.9], [0.35, 8.3], [0, 8.6]], 12), dark);
  put(new THREE.CylinderGeometry(0.04, 0.04, 2).translate(0, 9.4, 0), dark);

  // Two flat beams, a wide faint one with a narrow one inside it.
  const beams = new THREE.Group(); beams.position.y = top + 4.1; outside.add(beams);
  for (const side of [1, -1]) for (const [w, o] of [[0.105, 0.20], [0.052, 0.30]]) { const L = 130; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0, -0.8, 0, 0, 0.8, 0, side * L, L * w, 0, 0, -0.8, 0, side * L, L * w, 0, side * L, -L * w, 0], 3)); const b = new THREE.Mesh(g, flat("#ffdf9a", "#ffe9b8", { opacity: o })); b.renderOrder = 5; beams.add(b); }

  // Rocks, near and far; black shore in front.
  const rock = (r, k, sy = 0.6) => { const g = new THREE.IcosahedronGeometry(r, 1).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const key = [0, 1, 2].map((j) => Math.round(p.getComponent(i, j) * 50)); const f = 0.72 + 0.5 * hash(k, ...key); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * sy, p.getZ(i) * f); } g.computeVertexNormals(); return g; };
  [[-6, 0, 3, 4.2], [5.5, 0, 4, 3.6], [0, -0.6, 6.5, 4.4], [-10, -0.6, -2, 3.4], [9.5, -0.4, 0, 3.4], [3, -0.4, 9.5, 2.2], [-13.5, -0.5, 4, 1.7], [13.4, -0.4, 5, 1.5]].forEach(([x, y, z, r], i) => put(rock(r, i), dark, outside).position.set(x, y, z));
  const far = flat("#4a1836", "#0f4450", { air: 0.55 });
  [[-150, -330, 60], [130, -380, 80], [-60, -420, 70], [215, -300, 46]].forEach(([x, z, r], i) => { const m = new THREE.Mesh(rock(r, i + 40, 0.24), far); m.position.set(x, 0, z); outside.add(m); });
  const black = flat("#0c0412", "#020a11"); black.depthTest = false; const shore = new THREE.Group(); outside.add(shore);
  const edge = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => s[i ? "lineTo" : "moveTo"](x, y)); return new THREE.ShapeGeometry(s); };
  const line = (k, x0, x1, f) => { const r = rng(k), pts = [[x0, -40]]; for (let x = x0; x <= x1; x += 0.22) { const y = f(x); pts.push([x, y + r() * 0.12]); for (let j = 0; j < 3; j++) { const b = x + j * 0.06, tall = 0.08 + Math.pow(r(), 3) * 0.5; pts.push([b, y + 0.02], [b + 0.02 + (r() - 0.4) * tall * 0.5, y + tall], [b + 0.045, y + 0.02]); } } pts.push([x1, -40]); return edge(pts); };
  shore.add(new THREE.Mesh(line(3, -9, 9, (x) => -1.0 + 0.085 * x * x * (x < 0 ? 1.25 : 0.55) + 0.12 * Math.sin(x * 2.1)), black)); shore.children[0].renderOrder = 6;

  // The boat, about twice life size for the picture: a small thing must still read on a phone.
  const boat = new THREE.Group(); outside.add(boat);
  { const n = 18, pos = [], idx = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, w = 0.72 * Math.pow(1 - Math.pow(Math.abs(u), 2.4), 0.7), sheer = 0.42 + 0.34 * u * u; for (const [a, y] of [[-1, sheer], [-0.72, 0.02], [0, -0.16], [0.72, 0.02], [1, sheer], [0.86, sheer], [0, 0.10], [-0.86, sheer]]) pos.push(a * w, y, u * 2.3); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { const a = i * 8 + j, b = i * 8 + (j + 1) % 8; idx.push(a, a + 8, b, b, a + 8, b + 8); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); put(f, ink(...DARKS, { rough: 0.3, rim: 0.8, side: THREE.DoubleSide }), boat); }
  const oars = [-1, 1].map((s) => { const j = new THREE.Group(); j.position.set(s * 0.68, 0.62, 0.42); put(new THREE.CylinderGeometry(0.035, 0.035, 3.1).rotateZ(Math.PI / 2).translate(s * 0.75, 0, 0), dark, j); put(box(0.7, 0.05, 0.24, 0.02).translate(s * 2.4, 0, 0), dark, j); boat.add(j); return [j, s]; });
  put(box(1.15, 0.07, 0.34, 0.02).translate(0, 0.24, -0.12), dark, boat);
  const rower = keeper(), hero = keeper(); boat.add(rower.g); outside.add(hero.g);

  // Shot 4 set: the great lens, a set of glass rings that repeats the rings of the sun.
  const LX = 600; lens.position.set(LX, 60, 0);
  const slab = put(box(26, 0.6, 16, 0.08).translate(0, -0.3, 2), dark, lens); slab.receiveShadow = true;
  const RINGS = 8, glows = Array.from({ length: RINGS }, (_, i) => { const r0 = i ? 0.38 + i * 0.36 : 0, r1 = 0.62 + i * 0.36; const s = new THREE.Shape().absarc(0, 0, r1 + 0.06, 0, Math.PI * 2); if (i) s.holes.push(new THREE.Path().absarc(0, 0, r0 + 0.06, 0, Math.PI * 2)); const m = put(new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelSize: 0.05, bevelThickness: 0.1, bevelSegments: 1, curveSegments: 64 }).translate(0, 4.1, -2 - i * 0.05), null, lens);
    const on = ink(["#fff3cf", "#fff3cf", "#fff3cf", "#fff3cf", ["#fff4d2", "#ffe39c", "#ffcf74", "#ffb955", "#f9a045", "#f0883b", "#e67236", "#d95f33"][i]], undefined, { glow: 1 }); m.castShadow = false; return { m, on, off: ink(...STONE, { rough: 0.3, grain: 1.2 }) }; });
  put(new THREE.TorusGeometry(3.6, 0.17, 8, 90).translate(0, 4.1, -2.1), dark, lens);
  put(lathe([[0, 0], [1.5, 0], [1.5, 0.25], [0.7, 0.45], [0.55, 0.8], [0, 0.8]], 10).translate(0, 0, -2.1), dark, lens);
  for (const x of [-6.6, -4.5, 4.5, 6.6]) put(box(0.34, 13, 0.34, 0.05).translate(x, 6, -3.6 + Math.abs(x) * 0.5), dark, lens);
  put(box(17, 0.5, 0.4, 0.05).translate(0, 9.3, -2.2), dark, lens);
  const hero2 = keeper(); lens.add(hero2.g);
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), glassOn); lens.add(spark);

  // Light from the left, above and a little behind, whatever way the camera looks: most of what we see is in shade.
  const back = new THREE.Vector3(), left = new THREE.Vector3(), keyFrom = (l, u, b) => { back.subVectors(look, eye).setY(0).normalize(); left.set(back.z, 0, -back.x); world.uKey.value.set(0, u, 0).addScaledVector(left, l).addScaledVector(back, b).normalize(); };
  const eye = V(), look = V();
  const glide = (a, b, u) => { eye.lerpVectors(a[0], b[0], u); look.lerpVectors(a[1], b[1], u); camera.position.copy(eye); camera.lookAt(look); };
  // One stroke: the blades go in with the arms straight, the back opens, the arms finish; then the hands go away first and the body follows.
  const STROKE = 2.1, HANDLE = 0.47;
  const row = (z, x, yaw, t, size, stop = 0) => { // she sits with her back to the bow; stop = 1 when she has let the oars trail
    const c = (t / STROKE) % 1, D = 0.42, drive = c < D, u = drive ? c / D : (c - D) / (1 - D), pull = drive ? smootherstep(u) : 1 - smootherstep(u);
    const back = drive ? smootherstep(clamp(u * 1.25)) : 1 - smootherstep(clamp(u * 1.35 - 0.35)), dip = drive ? Math.min(1, u * 7, (1 - u) * 7) : 0;
    const surge = Math.sin(c * Math.PI * 2 - 0.6) * 0.10 * (1 - stop), sweep = lerp(lerp(0.72, -0.42, pull), 0.05, stop), drop = lerp(lerp(0.02, -0.20, dip), -0.13, stop);
    boat.position.set(x + Math.sin(yaw) * surge, 0.05 + Math.sin(t * 1.7) * 0.05, z + Math.cos(yaw) * surge); boat.rotation.set(Math.sin(t * 1.3) * 0.02 + (pull - 0.5) * 0.02 * (1 - stop), yaw, Math.sin(t * 1.9) * 0.03); boat.scale.setScalar(size);
    const grips = oars.map(([j, s]) => { j.rotation.set(0, s * sweep, s * drop); j.updateMatrix(); return V(-s * HANDLE, 0.02, 0).applyMatrix4(j.matrix); }); boat.updateMatrixWorld(true);
    const lean = lerp(lerp(0.46, -0.24, back), 0.02, stop);
    rower.pose({ hips: [0, 0.36, -0.12], lean, twist: 0.75 * stop, look: [lerp(0.05 - lean * 0.3, -0.42, stop), 2.0 * stop], hands: grips, elbows: [[-0.7, -0.7, -0.6], [0.7, -0.7, -0.6]],
      feet: [-1, 1].map((s) => ({ at: [s * 0.15, 0.10, 0.60], turn: s * 0.1 })), knees: [[-0.15, 1, 0.3], [0.15, 1, 0.3]], wind: [0.03, t] });
  };

  return (frame) => {
    const t = frame / fps, inLens = frame >= CUT4 && frame < CUT5; world.uTime.value = t;
    outside.visible = !inLens; lens.visible = inLens; water.visible = !inLens; beams.visible = false; boat.visible = rower.g.visible = true; hero.g.visible = false; shore.visible = false;
    world.uSun.value.set(0.03, 0.31, -1).normalize(); world.uCentre.value.set(0, 0, 0); world.uLampPower.value = 0; camera.fov = 38;
    water.material.uniforms.uBoat.value.set(0, 0, 0);
    const lampOn = frame < DARK || frame >= CUT5; glass.material = lampOn ? glassOn : glassOff;
    // The cold mood spreads from the lamp on "dark" and is pushed out again on "lit".
    const gone = prog(frame, DARK, sec(1.1)); world.uWave.value = gone * gone * 420; world.uWaveSky.value = gone * 3.3;
    let settings = { glow: 0.34 };
    if (frame < CUT2) {
      const u = prog(frame, 0, CUT2); placeTower(0, frame); beams.visible = true; beams.rotation.y = 0.25 + t * 0.1; shore.visible = true; shore.position.set(0, 2.75, 84);
      camera.fov = 42; row(lerp(43, 37, u), lerp(3.4, 2.2, u), 0.42, t + 0.5, 1.9); water.material.uniforms.uBoat.value.set(boat.position.x, boat.position.z, 0);
      glide([V(0, 4, 98), V(0, 10.6, 0)], [V(0, 4, 95), V(0, 11, 0)], u); keyFrom(0.8, 0.5, 0.42); shine(V(0, 18, 0), 55);
    } else if (frame < CUT3) {
      const u = prog(frame, CUT2, CUT3 - CUT2), split = easeOutCubic(prog(frame, DARK + 4, sec(1.7))); placeTower(split, frame); headG.position.y = top + split * 0.8;
      if (frame < DARK) { beams.visible = true; beams.rotation.y = 0.55 + t * 0.1; }
      row(lerp(41, 39.6, u), lerp(-2.6, -2.2, u), 0.3, t + 0.5, 1.35, smootherstep(prog(frame, DARK + 5, sec(0.6))));
      world.uSun.value.set(0.08, 0.50, -1).normalize(); camera.fov = 59;
      glide([V(-3.4, 3, 61), V(0, 11.6, 0)], [V(-3, 2.8, 58), V(0, 12.2, 0)], smootherstep(u)); keyFrom(0.8, 0.5, 0.42); shine(V(0, 18, 0), 55);
    } else if (frame < CUT4) {
      const split = 0.32, size = 1.6; placeTower(split, frame); headG.position.y = top; boat.visible = water.visible = false; hero.g.visible = true; world.uWave.value = 900; world.uWaveSky.value = 4;
      // Two steps a second, one foot to each step. p counts steps; the tread she stands on is where stepAt puts it.
      const p = 60.3 + (frame - CUT3) / fps * 2.1, on = (n) => stepAt(n / (STEPS - 1)), tread = (n, i) => { const s = on(n), r = s.r + (i ? -1 : 1) * 0.15; s.a = on(n - 0.14).a; return V(Math.sin(s.a) * r, s.y, Math.cos(s.a) * r); };
      const s = on(p); hero.g.scale.setScalar(size); hero.g.position.set(Math.sin(s.a) * s.r, s.y, Math.cos(s.a) * s.r); hero.g.rotation.set(0, s.a + Math.PI / 2, 0); hero.g.updateMatrixWorld(true);
      const feet = stride(p, tread, { lift: 0.22 }).map((f) => ({ ...f, at: hero.local(f.at) }));
      hero.pose({ ...gait(p, feet, { lean: 0.17, height: 0.815, arms: 0.85 }), feet, look: [-0.22, 0], wind: [0.10, t] });
      const u = prog(frame, CUT3, CUT4 - CUT3), a = s.a - lerp(0.66, 0.74, u), q = hero.g.position; camera.fov = 36;
      eye.set(Math.sin(a) * lerp(21, 19.5, u), q.y + 3.4, Math.cos(a) * lerp(21, 19.5, u)); look.set(q.x * 0.80, q.y + 0.6, q.z * 0.80); camera.position.copy(eye); camera.lookAt(look);
      back.subVectors(look, eye).setY(0).normalize(); world.uSun.value.copy(back).applyAxisAngle(P.set(0, 1, 0), -0.12).setY(0.03).normalize(); keyFrom(-0.86, 0.42, 0.05); shine(V(0, q.y, 0), 22);
    } else if (inLens) {
      const on = prog(frame, LIT, sec(0.8)), reach = smootherstep(prog(frame, LIT - 13, 13)); world.uCentre.value.set(LX, 0, -2);
      glows.forEach(({ m, on: a, off: b }, i) => { m.material = frame >= LIT + i * 2 ? a : b; });
      world.uWave.value = frame < LIT ? 900 : -1; world.uWaveSky.value = lerp(3.3, -0.2, on); world.uLampPos.value.set(LX, 64.1, -1.4); world.uLampPower.value = 1.25 * easeOutCubic(on);
      // She takes the last step, dips, reaches up on her toes; the light comes on, she gives way a little and lowers her hand.
      const e = (frame - CUT4) / fps, after = (frame - LIT) / fps, size = 1.35, p = Math.min(2.4, 1.05 + e * 2.8), dip2 = Math.sin(Math.PI * prog(frame, CUT4 + 2, 9)), up = easeOutCubic(prog(frame, LIT - 9, 9)) * (1 - smootherstep(clamp(after / 0.7 - 0.25)));
      const rest = smootherstep(clamp(after / 0.9 - 0.25)), jolt = after > 0 ? Math.exp(-after * 5) * Math.sin(Math.min(after * 16, Math.PI)) : 0;
      const zAt = (n) => -0.56 * (Math.min(n, 2) - 2) + 0.35, place = (n, i) => V((i ? -1 : 1) * 0.13 - 0.25, 0, zAt(n) + (n > 2 ? (i ? 0.02 : 0) : 0));
      hero2.g.scale.setScalar(size); hero2.g.position.set(-0.25, 0, zAt(p)); hero2.g.rotation.set(0, Math.PI, 0); hero2.g.updateMatrixWorld(true);
      const steps2 = stride(p, place, { lift: 0.08 }).map((f, i) => ({ at: hero2.local(lens.localToWorld(V().copy(f.at)).sub(lens.position)), pitch: f.pitch * (1 - prog(frame, LIT - 9, 5)) + up * 0.42 })), walk = gait(p, steps2, { lean: 0.05 });
      const high = V(-0.19, 1.98, 0.30), low = V(-0.29, 0.765, 0.10), hang = V(-0.28, 0.755, 0.05), hand = low.clone().lerp(high, reach).lerp(hang, rest), out = reach * (1 - rest);
      hero2.pose({ ...walk, hips: [0.02, 0.875 - 0.055 * dip2 + 0.055 * up - 0.03 * jolt, 0], lean: 0.05 + 0.10 * dip2 - 0.05 * up - 0.13 * jolt, twist: 0.20 * up, tilt: 0.07 * up, feet: steps2, hands: [hand, walk.hands[1]], look: [lerp(0.02, -0.38, reach) - 0.1 * jolt + 0.16 * rest, 0], elbows: [[lerp(-0.4, -0.9, out), -0.4, lerp(-1, -0.2, out)], [0.5, -0.5, -1]], wind: [0.02 - 0.28 * jolt - 0.05 * rest, t] });
      hero2.g.updateMatrixWorld(true); spark.position.copy(hero2.handAt(0)).sub(lens.position); spark.position.y += 0.1; spark.visible = frame < LIT + 6;
      world.uSun.value.set(0.0, 0.16, -1).normalize(); const u = prog(frame, CUT4, CUT5 - CUT4); camera.fov = 40;
      glide([V(LX, 62.0, 14.2), V(LX, 62.9, -2)], [V(LX, 61.9, 16), V(LX, 62.9, -2)], smootherstep(u)); keyFrom(0.70, 0.10, 0.70); shine(V(LX, 62, 0), 16); settings = { glow: 0.34 + 0.2 * on };
    } else {
      const u = prog(frame, CUT5, END - CUT5), back = 1 - easeOutCubic(prog(frame, CUT5, sec(0.75))); placeTower(back * 0.8, frame); headG.position.y = top; world.uWave.value = -1; world.uWaveSky.value = -1; beams.visible = true; beams.rotation.y = -0.5 + (frame - CUT5) / fps * 0.42;
      boat.visible = true; row(10.5, 5.8, 1.2, 0, 1.2, 1); rower.g.visible = false; hero.g.visible = true; hero.g.position.set(-1.6, top + 1.25, 4.05); hero.g.rotation.set(0, -0.3, 0); hero.g.scale.setScalar(1.5);
      const sway = Math.sin(t * 1.4) * 0.012; hero.pose({ hips: [sway, 0.885, 0], lean: 0.10 + sway, look: [0.06, 0.35 * smootherstep(u * 1.6)], hands: [[-0.24, 0.84, 0.40], [0.24, 0.84, 0.40]], feet: [{ at: [-0.11, 0, 0.02] }, { at: [0.13, 0, -0.06] }], wind: [0.16, t] });
      camera.fov = 42; glide([V(-5, 30, 44), V(0, 33, 0)], [V(-2, 9, 96), V(0, 15.5, 0)], smootherstep(u)); shore.visible = true; shore.position.set(0, 5.2, 80); keyFrom(0.8, 0.5, 0.42); world.uSun.value.set(0.03, 0.30, -1).normalize(); shine(V(0, 18, 0), 48);
    }
    return settings;
  };
}, { fov: 38, near: 0.3, far: 1600, shadows: THREE.PCFShadowMap, render: (r) => finish(r, 1080, 1920) });

show(world3d, captions({ size: 74, highlight: "#ffd21f", outline: "#14081c", bottom: 0.155 }));
