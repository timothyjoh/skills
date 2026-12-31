// Starter for the dusk-poster look: a small figure walks toward a huge ring of stone; on the last beat the mood flips.
// It runs with any narration. Replace the place, the figure's goal and the shots with your own story.
// Every frame depends on its number alone.
import { THREE, beatRange, beats, captions, fps, hash, height, lerp, prog, rng, sec, seconds, show, smootherstep, three3D, width } from "./kit/kit.js";
import { finish, flat, ink, sky, world } from "./look.js";
import { gait, person, stride } from "./figure.js";

// Each ink list is [deep, shade, mid, lit, edge], once for the warm mood and once for the cold one.
const STONE = [["#1d1630", "#322e52", "#535577", "#ee8547", "#ffb972"], ["#061824", "#0e2e3e", "#1c4c57", "#4f9b8b", "#b4e2b4"]];
const DARKS = [["#0d0614", "#170a1c", "#2a1226", "#d4602f", "#ff9c55"], ["#020b13", "#04141d", "#0a242c", "#357c74", "#93d3ae"]];
const COAT = [["#8c4a14", "#c98212", "#f0b01c", "#ffd02e", "#ffe88a"], ["#7d5a12", "#b98b14", "#e6b41f", "#ffd63a", "#fff0a0"]];
const V = (x, y, z) => new THREE.Vector3(x, y, z), END = Math.round(seconds * fps), FLIP = beatRange(beats.length - 1).from, TALL = height > width;

const world3d = three3D(({ scene, camera }) => {
  const key = new THREE.DirectionalLight("#fff", 1); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05; scene.add(key, key.target);
  const shine = (at, size) => { key.target.position.copy(at); key.position.copy(at).addScaledVector(world.uKey.value, 120); Object.assign(key.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 260 }); key.shadow.camera.updateProjectionMatrix(); };
  scene.add(sky([[-0.30, 0.44, 0.24, 0.012], [0.27, 0.36, 0.20, 0.010], [0.34, 0.60, 0.25, 0.013]]));
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const stone = ink(...STONE, { rough: 0.6, grain: 0.9 }), ground = ink(...DARKS, { rough: 0.5, grain: 0.3 });
  add(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), ground);

  // The giant: a broken ring of blocks round the sun.
  const N = 22, R = 17, blocks = Array.from({ length: N }, (_, i) => {
    const s = new THREE.Shape(), h = Math.PI / N - 0.012; for (let k = 0; k <= 4; k++) { const a = -h + h * k / 2; s[k ? "lineTo" : "moveTo"](Math.sin(a) * R, Math.cos(a) * R); } for (let k = 4; k >= 0; k -= 4) { const a = -h + h * k / 2; s.lineTo(Math.sin(a) * (R - 4.4), Math.cos(a) * (R - 4.4)); }
    const m = add(new THREE.ExtrudeGeometry(s, { depth: 4, bevelSize: 0.14, bevelThickness: 0.14, bevelOffset: -0.14, bevelSegments: 1 }), stone, 0, 13.5, -62); m.rotation.z = (i / N) * Math.PI * 2; return m;
  });
  for (let i = 0; i < 26; i++) { const r = 0.4 + hash(i, 1) * 1.7, side = i % 2 ? 1 : -1, g = new THREE.DodecahedronGeometry(r).scale(1.2, 0.7, 1); add(g, stone, side * (4 + hash(i, 2) * 26), r * 0.2, -8 - hash(i, 3) * 60).rotation.y = i; }

  // Black land in front: it frames the picture and carries the captions.
  const edge = new THREE.Shape(), r = rng(3); edge.moveTo(-9, -40); for (let x = -9; x <= 9; x += 0.22) { const y = -1.0 + 0.075 * x * x * (x < 0 ? 1.25 : 0.6), t = 0.08 + Math.pow(r(), 3) * 0.5; edge.lineTo(x, y); edge.lineTo(x + 0.1, y + t); edge.lineTo(x + 0.14, y); } edge.lineTo(9, -40);
  const front = new THREE.Mesh(new THREE.ShapeGeometry(edge), flat("#0c0412", "#020a11")); front.material.depthTest = false; front.renderOrder = 6; scene.add(front);

  const coat = { rough: 0.35, grain: 3, rim: 0.7 }, hero = person({ coat: ink(...COAT, coat), skirt: ink(...COAT, { ...coat, rough: 0.12 }), dark: ink(...DARKS, { rough: 0.3, grain: 4, rim: 1 }) }); scene.add(hero.g);
  const STEP = 0.72, SIZE = 1.5, START = TALL ? 6 : -8;

  return (frame) => {
    const t = frame / fps, u = prog(frame, 0, END), p = t * 1.8, z = START - p * STEP * SIZE, gone = prog(frame, FLIP, sec(1.1)), loose = smootherstep(prog(frame, FLIP + 4, sec(1.8)));
    world.uTime.value = t; world.uSun.value.set(0, 0.155, -1).normalize(); world.uKey.value.set(-0.66, 0.44, -0.6).normalize(); world.uCentre.value.set(0, 0, -62); world.uWave.value = gone * gone * 420; world.uWaveSky.value = gone * 3.3;
    blocks.forEach((m, i) => { const k = hash(i, 5) * loose, a = -m.rotation.z; m.position.set(Math.sin(a) * k * 5, 13.5 + Math.cos(a) * k * 5, -62 + k * 3); m.rotation.y = (hash(i, 6) - 0.5) * 0.5 * loose; });
    hero.g.scale.setScalar(SIZE); hero.g.position.set(0, 0, z); hero.g.rotation.y = Math.PI; hero.g.updateMatrixWorld(true);
    const feet = stride(p, (n, i) => V(i ? -0.13 : 0.13, 0, START - n * STEP * SIZE)).map((f) => ({ ...f, at: hero.local(f.at) }));
    hero.pose({ ...gait(p, feet), feet, look: [-0.12, 0], wind: [0.10, t] });
    camera.fov = TALL ? 44 : 30; camera.position.set(0, 2.6, lerp(20, 15, u)); camera.lookAt(0, TALL ? 6.8 : 6.2, -62 + 40); front.position.set(0, TALL ? 1.75 : 2.7, camera.position.z - 9); shine(V(0, 8, -34), 75);
    return { glow: 0.34 };
  };
}, { fov: 40, near: 0.3, far: 1600, shadows: THREE.PCFShadowMap, render: (r) => finish(r, width, height) });

show(world3d, captions({ size: 74, highlight: "#ffd21f", outline: "#14081c", bottom: TALL ? 0.155 : 0.08 }));
