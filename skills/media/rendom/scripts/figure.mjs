#!/usr/bin/env node
// Write a small jointed person and one whole performance as a rigged .glb that rendom plays.
//
//   node figure.mjs acts.json --out meshes/figure.glb
//
// The feet are placed first and the body follows, so a planted foot never slides. The clip runs for the whole
// film and holds its last pose: it is not a loop, and the walk across the ground is inside it.
//
// acts.json (times in seconds of the film, metres, degrees):
//   { "seconds": 8, "wind": 0.12, "acts": [
//     { "do": "walk",  "from": -0.8, "steps": 9, "rate": 1.8, "step": 0.7 },
//     { "do": "look",  "from": 4.6, "to": 8, "pitch": -16, "turn": 0 },
//     { "do": "raise", "from": 5.4, "to": 8, "hand": "right", "at": [-0.3, 1.75, 0.3] } ] }
//
// "from" below 0 starts a walk before the film, so frame 0 is already moving. "at" is a point in the person's own
// space: x to its left, y up, z ahead, from the ground between the feet. It walks along its own front.

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { add, ball, between, blend, clamp, cross, dot, euler, glb, join, lathe, len, loft, mix, move, mul, smooth, spin, sub, surface, turnAbout, unit } from "./glb.mjs";

export const SIZE = { thigh: 0.42, shin: 0.42, ankle: 0.09, upper: 0.29, fore: 0.29, spine: 0.52, hip: 0.09, shoulder: 0.185, stand: 0.935, walk: 0.875 };
const DOWN = [0, -1, 0], STANCE = 0.6, ROWS = 5, COLS = 12, HEM = 0.5;

/** The middle joint of a two-bone limb from a to b that bends toward pole. b is pulled in when it is out of reach. */
export function bend(a, b, l1, l2, pole) {
  const way = unit(sub(b, a)), d = clamp(len(sub(b, a)), Math.abs(l1 - l2) + 1e-3, (l1 + l2) * 0.999), x = (d * d + l1 * l1 - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const side = unit(sub(pole, mul(way, dot(pole, way))));
  return [add(add(a, mul(way, x)), mul(side, h)), add(a, mul(way, d))];
}

/** Both feet at step count p. at(n) is how far step n is along the path. Foot i stands on steps i, i + 2, i + 4 ... */
function stride(p, at, lift = 0.1) {
  return [0, 1].map((i) => {
    const q = p - i + STANCE, k = Math.floor(q / 2), u = q - 2 * k, n = 2 * k + i, from = at(n), to = at(n + 2), x = i ? 0.09 : -0.09;
    const land = u < 0.16 && from > at(n - 2) ? -0.22 * (1 - u / 0.16) : 0;
    if (to - from < 1e-6) return { at: [x, 0, from], pitch: land, down: true, step: n };
    if (u < 2 * STANCE) { const off = clamp((u - 1.25 * STANCE) / (0.75 * STANCE)); return { at: [x, 0, from], pitch: land || 0.62 * off * off, down: true, step: n }; }
    const v = (u - 2 * STANCE) / (2 - 2 * STANCE), half = clamp((to - from) / 1.4 + 0.3);
    return { at: [x, Math.sin(Math.PI * v ** 0.8) * lift * half, mix(from, to, smooth(v))], pitch: v < 0.5 ? 0.62 * (1 - smooth(v * 2)) : -0.22 * smooth(v * 2 - 1), down: false, step: n };
  });
}

/** Where the walk has come to at time t: { p, z, go, at } with go from 0 (standing) to 1 (walking). */
function walked(walks, t) {
  let done = 0, z = 0, now = { p: 0, z: 0, go: 0, at: () => 0 };
  for (const w of walks) {
    if (t < w.from) break;
    const rate = w.rate ?? 1.8, step = w.step ?? 0.7, a = done, b = done + w.steps, base = z;
    const p = Math.min(a - 0.4 + (t - w.from) * rate, b + 0.6), ease = (x) => (x <= -0.5 ? 0 : x >= 0.5 ? x : (x + 0.5) ** 2 / 2); // speeds up over one step, slows over one
    const went = w.steps - ease(b - (a + ease(p - a)));
    now = { p, z: base + clamp(went, 0, w.steps) * step, go: smooth((p - a + 0.4) / 0.9) * smooth((b + 0.6 - p) / 0.9), at: (n) => base + clamp(n - a, 0, w.steps) * step, step };
    done = b; z = base + w.steps * step;
  }
  return now;
}

const during = (act, t, ramp) => smooth((t - act.from) / ramp) * (act.to === undefined ? 1 : smooth((act.to - t) / ramp));
const DEG = Math.PI / 180;

/** Every bone at time t: { at: [], turn: [], feet, z } in the order of names(). */
export function pose(film, t) {
  const acts = film.acts ?? [], walk = walked(acts.filter((a) => a.do === "walk").sort((a, b) => a.from - b.from), t), { p, go } = walk;
  const feet = stride(p, walk.at).map((f) => ({ ...f, at: [f.at[0], f.at[1], f.at[2] - walk.z] }));
  const c = Math.cos(Math.PI * 2 * p), sway = -Math.cos(Math.PI * p), ahead = feet.map((f) => f.at[2]);
  let look = [0, 0], reach = 0;
  for (const a of acts.filter((x) => x.do === "look")) look = add([...look, 0], mul([(a.pitch ?? 0) * DEG, (a.turn ?? 0) * DEG, 0], during(a, t, a.ramp ?? 0.55))).slice(0, 2);
  const raised = [null, null];
  for (const a of acts.filter((x) => x.do === "raise")) {
    const i = a.hand === "left" ? 1 : 0, ramp = a.ramp ?? 0.6, w = during(a, t, ramp), dip = Math.sin(Math.PI * clamp((t - a.from + 0.25) / 0.4)) * 0.03;
    if (w > 0) raised[i] = { to: a.at, w }; reach = Math.max(reach, w) - dip;
  }
  const breath = Math.sin(t * 1.9) * 0.004, twist = (ahead[0] - ahead[1]) * -0.16 * go, lean = mix(0.02, film.lean ?? 0.06, go) - reach * 0.05, tilt = sway * 0.03 * go;
  const hip = [sway * 0.022 * go, mix(SIZE.stand, SIZE.walk, go) + 0.016 * c * go + breath + Math.min(0, reach) * 0.6, 0];
  const spine = euler(lean, twist, tilt), pelvis = euler(0, twist * 0.35, tilt * 0.4), at = [], turn = [], put = (a, q) => { at.push([a[0], a[1], a[2] + walk.z]); turn.push(q); };
  put(hip, spine);
  put(add(hip, spin(spine, [0, SIZE.spine + 0.075, 0])), euler(look[0], look[1] + twist * 0.2, 0));
  const swings = feet.map((f, i) => {
    const s = i ? 1 : -1, yaw = s * 0.12, q = euler(f.pitch, yaw, 0), toe = add(spin(turnAbout([0, 1, 0], yaw), [0, 0, 0.185]), f.at), heel = add(spin(turnAbout([0, 1, 0], yaw), [0, 0, -0.075]), f.at);
    // A lifted heel turns about the tip of the boot, a lifted toe about the heel: neither goes through the ground.
    const ankle = f.pitch > 0 ? add(spin(q, [0, SIZE.ankle, -0.185]), toe) : add(spin(q, [0, SIZE.ankle, 0.075]), heel);
    const root = add(hip, spin(pelvis, [s * SIZE.hip, -0.02, 0])), [knee, end] = bend(root, ankle, SIZE.thigh, SIZE.shin, [s * 0.08, 0, 1]);
    put(root, between(DOWN, unit(sub(knee, root)))); put(knee, between(DOWN, unit(sub(end, knee)))); put(end, q);
    const back = blend(knee, end, 0.25); // a bent knee sends the shin further back than the thigh: the back of the coat follows that
    return [knee, back].map((x) => Math.atan2(x[2] - root[2], root[1] - x[1]));
  });
  for (const i of [0, 1]) {
    const s = i ? 1 : -1, root = add(hip, spin(spine, [s * SIZE.shoulder, SIZE.spine - 0.09, 0])), w = clamp(ahead[1 - i] * 0.62, -0.3, 0.34);
    const hang = add(hip, spin(pelvis, [s * 0.26, -0.135, 0.05])), swung = [s * (0.27 - 0.05 * Math.max(0, w)), hip[1] - 0.12 + 0.55 * w * w + 0.12 * Math.max(0, w), w + 0.07 + lean * 0.4];
    let to = blend(hang, swung, go), pole = [s * mix(0.2, 0.5, go), -0.5, -1];
    if (raised[i]) { to = add(blend(to, raised[i].to, raised[i].w), [s * 0.10 * Math.sin(Math.PI * raised[i].w), 0, 0.12 * Math.sin(Math.PI * raised[i].w)]); pole = [s * 0.5, -0.5, mix(-1, -0.3, raised[i].w)]; }
    const [elbow, end] = bend(root, to, SIZE.upper, SIZE.fore, spin(pelvis, pole));
    put(root, between(DOWN, unit(sub(elbow, root)))); put(elbow, between(DOWN, unit(sub(end, elbow)))); put(end, between(DOWN, unit(sub(end, elbow))));
  }
  const wind = film.wind ?? 0.1;
  for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) { const [a, q] = cloth(r / (ROWS - 1), k / COLS * Math.PI * 2, swings, wind, t); const frame = r ? pelvis : spine; put(add(hip, spin(frame, a)), join(frame, q)); }
  return { at, turn, feet: feet.map((f) => ({ ...f, at: [f.at[0], f.at[1], f.at[2] + walk.z] })), z: walk.z };
}

/** The coat below the belt: v down it, a round it (0 is the front). The front goes with the leading thigh, the back with the trailing one. */
function cloth(v, a, swings, wind, t, fold = 1) {
  const least = swings.map((s) => Math.min(...s)), lead = Math.max(...swings.map((s) => s[0])), trail = Math.min(...least, 0.12), sx = Math.sin(a), cz = Math.cos(a), i = sx > 0 ? 1 : 0, own = Math.abs(sx) * 0.75;
  const front = mix(lead, Math.max(swings[i][0], 0), own), rear = mix(trail, Math.min(least[i], 0.12), own);
  const angle = mix(rear, front, smooth(0.5 + 0.5 * cz)) * 0.95 * smooth(v * 2.2) + wind * mix(0.3, 1, smooth(0.5 + 0.5 * cz)) * v * v * (0.7 + 0.5 * Math.sin(t * 5.2 + a * 2 - v * 2.4));
  const wide = mix(0.179, 0.266, v ** 0.7) * fold, deep = mix(0.127, 0.175, v ** 0.6) * fold, s = v * HEM - 0.05;
  return [[sx * wide, -s * Math.cos(angle) + cz * deep * Math.sin(angle) * 0.8, cz * deep * (1 - 0.45 * clamp(Math.abs(angle))) + s * Math.sin(angle)], turnAbout([1, 0, 0], -angle)];
}

export const names = () => ["torso", "head", ...["R", "L"].flatMap((s) => [`thigh_${s}`, `shin_${s}`, `foot_${s}`]), ...["R", "L"].flatMap((s) => [`arm_${s}`, `forearm_${s}`, `hand_${s}`]),
  ...Array.from({ length: ROWS * COLS }, (_, i) => `coat_${Math.floor(i / COLS)}_${i % COLS}`)];

/** The parts of the body, each point in the space of its own bone. */
function body() {
  const cap = (r0, r1, l) => { const p = []; for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; p.push([r1 * Math.sin(a), -l - r1 * Math.cos(a)]); } for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; p.push([i === 5 ? 0 : r0 * Math.cos(a), r0 * Math.sin(a)]); } return lathe(p, 14); };
  const side = [[-0.075, -0.09], [0.185, -0.09], [0.19, -0.045], [0.10, 0.005], [0.052, 0.07], [-0.056, 0.07]], mid = [0.05, -0.02];
  const boot = loft([[-0.06, 0.86], [-0.042, 1], [0.042, 1], [0.06, 0.86]].map(([x, k]) => side.map(([z, y]) => [x, y === -0.09 ? y : mix(mid[1], y, k), mix(mid[0], z, k)]).reverse()));
  const hat = lathe([[0, 0.12], [0.10, 0.12], [0.228, 0.062], [0.235, 0.075], [0.128, 0.145], [0.118, 0.2], [0.075, 0.275], [0, 0.29]], 28, [0.95, 1, 1.12]).map((t) => t.map((p) => add(p, [0, 0, -0.025])));
  const torso = lathe([[0, -0.06], [0.165, -0.06], [0.16, 0.05], [0.175, 0.2], [0.205, 0.38], [0.19, 0.47], [0.12, 0.545], [0.116, 0.64], [0, 0.64]], 28, [1.06, 1, 0.74]);
  const limb = (i, s) => [["dark", 2 + i * 3, cap(0.076, 0.072, SIZE.thigh)], ["dark", 3 + i * 3, cap(0.076, 0.05, SIZE.shin)], ["dark", 4 + i * 3, boot], ["coat", 8 + i * 3, cap(0.068, 0.055, SIZE.upper)], ["coat", 9 + i * 3, cap(0.055, 0.058, SIZE.fore - 0.04)], ["dark", 10 + i * 3, ball(0.047, [1, 1.25, 0.9], 14)]];
  return [["coat", 0, torso], ["dark", 1, move(ball(0.105, [0.92, 1.12, 1]), (p) => add(p, [0, 0.11, 0.01]))], ["coat", 1, hat], ...limb(0, -1), ...limb(1, 1)];
}

/** Read, check and fill in the acts. */
export function readActs(film) {
  if (!(film.seconds > 0)) throw new Error('acts need "seconds": the length of the film');
  const known = { walk: ["steps"], look: [], raise: ["at"] };
  let free = -Infinity;
  for (const a of [...(film.acts ?? [])].sort((x, y) => x.from - y.from)) {
    if (!known[a.do]) throw new Error(`unknown act "${a.do}"; use ${Object.keys(known).join(", ")}`);
    if (!Number.isFinite(a.from)) throw new Error(`${a.do} needs "from" in seconds`);
    for (const k of known[a.do]) if (a[k] === undefined) throw new Error(`${a.do} needs "${k}"`);
    if (a.do === "walk") {
      if (!Number.isInteger(a.steps) || a.steps < 1) throw new Error('walk needs "steps", a whole number from 1');
      if (a.from < free) throw new Error(`a walk starts at ${a.from} s, before the last one ends at ${free.toFixed(2)} s`);
      free = a.from + (a.steps + 1) / (a.rate ?? 1.8);
    }
  }
  return film;
}

/** The .glb, and what the scene needs to know about it. */
export function figure(film) {
  readActs(film);
  const fps = film.fps ?? 24, count = Math.ceil(film.seconds * fps) + 1, bones = names(), rest = pose({ acts: [], wind: 0 }, 0);
  const frames = Array.from({ length: count }, (_, f) => pose(film, f / fps));
  const times = frames.map((_, f) => f / fps); times.push(times.at(-1) + 1); frames.push(frames.at(-1)); // rendom repeats a clip after its last key
  for (let f = 1; f < frames.length; f++) frames[f].turn = frames[f].turn.map((q, b) => (q.reduce((s, v, i) => s + v * frames[f - 1].turn[b][i], 0) < 0 ? q.map((v) => -v) : q));
  const parts = ["coat", "dark"].map((name) => {
    const out = { name, colour: name === "coat" ? [0.95, 0.55, 0.05] : [0.03, 0.02, 0.05], position: [], normal: [], index: [], joints: [], weights: [] };
    const take = (s, joints, weights) => { const base = out.position.length; out.position.push(...s.position); out.normal.push(...s.normal); out.index.push(...s.index.map((i) => i + base)); s.position.forEach((p, i) => { out.joints.push(joints(p, i)); out.weights.push(weights(p, i)); }); };
    for (const [m, bone, tris] of body().filter(([m]) => m === name)) take(surface(move(tris, (p) => add(spin(rest.turn[bone], p), rest.at[bone]))), () => [bone, 0, 0, 0], () => [1, 0, 0, 0]);
    if (name === "coat") {
      // The coat's cloth has an outside and an inside, 6 mm apart, so it is closed. Four bones carry every point.
      const RINGS = 13, ROUND = 60, hip = [0, SIZE.stand, 0], grid = [], stand = [0, 1].map((i) => { const b = 2 + i * 3, d = spin(rest.turn[b], DOWN), swing = Math.atan2(d[2], -d[1]); return [swing, swing]; });
      for (const inner of [0, 1]) for (let r = 0; r < RINGS; r++) for (let k = 0; k < ROUND; k++) { const v = r / (RINGS - 1), a = k / ROUND * Math.PI * 2, [p] = cloth(v, a, stand, 0, 0, (1 + 0.045 * v * Math.sin(a * 5 + 0.6)) * (inner ? 0.965 : 1)); grid.push({ p: add(hip, p), v, a }); }
      const id = (n, r, k) => n * RINGS * ROUND + r * ROUND + k % ROUND, tris = [], face = (a, b, c, d) => tris.push([a, b, c], [a, c, d]);
      for (let k = 0; k < ROUND; k++) { for (let r = 0; r < RINGS - 1; r++) { face(id(0, r + 1, k), id(0, r + 1, k + 1), id(0, r, k + 1), id(0, r, k)); face(id(1, r, k), id(1, r, k + 1), id(1, r + 1, k + 1), id(1, r + 1, k)); } face(id(1, RINGS - 1, k), id(1, RINGS - 1, k + 1), id(0, RINGS - 1, k + 1), id(0, RINGS - 1, k)); face(id(0, 0, k), id(0, 0, k + 1), id(1, 0, k + 1), id(1, 0, k)); }
      const normal = grid.map(() => [0, 0, 0]); for (const t of tris) { const n = cross(sub(grid[t[1]].p, grid[t[0]].p), sub(grid[t[2]].p, grid[t[0]].p)); for (const i of t) normal[i] = add(normal[i], n); }
      const share = ({ v, a }) => { const y = v * (ROWS - 1), r = Math.min(ROWS - 2, Math.floor(y)), x = a / (Math.PI * 2) * COLS, k = Math.floor(x), fy = y - r, fx = x - k, b = (i, j) => 14 + i * COLS + j % COLS; return [[b(r, k), b(r, k + 1), b(r + 1, k), b(r + 1, k + 1)], [(1 - fy) * (1 - fx), (1 - fy) * fx, fy * (1 - fx), fy * fx]]; };
      take({ position: grid.map((g) => g.p), normal: normal.map(unit), index: tris.flat() }, (_, i) => share(grid[i])[0], (_, i) => share(grid[i])[1]);
    }
    return out;
  });
  const all = parts.flatMap((p) => p.position), low = [0, 1, 2].map((i) => Math.min(...all.map((p) => p[i]))), high = [0, 1, 2].map((i) => Math.max(...all.map((p) => p[i])));
  const bytes = glb({ parts, bones: bones.map((name, i) => ({ name, at: rest.at[i], turn: rest.turn[i] })), clips: [{ name: "film", times, at: frames.map((f) => f.at), turn: frames.map((f) => f.turn) }] });
  const round = (v) => Math.round(v * 1e4) / 1e4;
  // rendom's own axes: x right, y away from the camera, z up. The figure's front is -y.
  return { bytes, frames, size: [high[0] - low[0], high[2] - low[2], high[1] - low[1]].map(round), centre: [(low[0] + high[0]) / 2, -(low[2] + high[2]) / 2, (low[1] + high[1]) / 2].map(round), walks: round(frames.at(-1).z), seconds: film.seconds };
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const args = process.argv.slice(2), at = args.indexOf("--out"), out = at < 0 ? undefined : args.splice(at, 2)[1];
  if (!args[0] || !out) { console.error("usage: node figure.mjs acts.json --out meshes/figure.glb"); process.exit(2); }
  try {
    const { bytes, size, centre, walks } = figure(JSON.parse(fs.readFileSync(args[0], "utf8")));
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, bytes);
    console.log(JSON.stringify({ file: path.resolve(out), size, centre, walks_m: walks, kilobytes: Math.round(bytes.length / 1024) }));
  } catch (e) { console.error(e.message); process.exit(1); }
}
