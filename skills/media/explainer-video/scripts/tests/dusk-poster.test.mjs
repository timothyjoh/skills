import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { LOOKS } from "../new-scene.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), SKILL = path.resolve(HERE, "../.."), LOOK = path.join(SKILL, "dusk-poster");

// three.js is not installed here. The walk needs only a few vector sums, so a small stand-in is enough.
const VECTOR = `export class Vector3 { constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); }
  clone() { return new Vector3(this.x, this.y, this.z); } sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; } length() { return Math.hypot(this.x, this.y, this.z); }
  addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; } normalize() { const l = this.length() || 1; this.x /= l; this.y /= l; this.z /= l; return this; } }`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dusk-poster-"));
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
fs.writeFileSync(path.join(dir, "three.mjs"), VECTOR);
fs.writeFileSync(path.join(dir, "figure.mjs"), fs.readFileSync(path.join(LOOK, "figure.js"), "utf8").replace('from "three"', 'from "./three.mjs"'));
const { bend, gait, SIZE, stride } = await import(pathToFileURL(path.join(dir, "figure.mjs")));
const { Vector3 } = await import(pathToFileURL(path.join(dir, "three.mjs")));
const V = (x, y, z) => new Vector3(x, y, z), far = (a, b) => a.clone().sub(b).length();

test("a planted foot does not slide, and one foot is always down", () => {
  const at = (n, i) => V(i ? 0.09 : -0.09, 0, n * 0.7);
  for (let p = 3; p < 9; p += 0.01) {
    const feet = stride(p, at);
    assert.ok(feet.some((f) => f.down), `both feet are in the air at ${p}`);
    feet.forEach((f, i) => { if (f.down) assert.equal(far(f.at, at(Math.round(f.at.z / 0.7), i)), 0); });
  }
});

test("a foot moves without a jump", () => {
  let last = stride(3, (n, i) => V(i, n * 0.2, n * 0.4));
  for (let p = 3.01; p < 9; p += 0.01) {
    const feet = stride(p, (n, i) => V(i, n * 0.2, n * 0.4));
    feet.forEach((f, i) => assert.ok(far(f.at, last[i].at) < 0.04, `foot ${i} jumps at ${p}`));
    last = feet;
  }
});

test("on stairs a foot clears the tread it passes", () => {
  // Treads as in old-light, in the figure's scale: rise 0.197, run 0.34, 0.41 long; the sole reaches 0.075 back and 0.19 forward.
  const rise = 0.197, run = 0.34, half = 0.205;
  for (let p = 3; p < 9; p += 0.01) for (const [i, f] of stride(p, (n, k) => V(k, n * rise, (n - 0.14) * run), { lift: 0.14 }).entries()) {
    if (f.down) continue;
    const next = Math.ceil((f.at.z / run + 0.14 - i) / 2) * 2 + i - 1, front = next * run - half; // the tread between the two it uses
    if (f.at.z > front && f.at.z < next * run + half) assert.ok(f.at.y >= next * rise - 1e-6, `foot ${i} is inside tread ${next} at ${p}`);
  }
});

test("a limb keeps its two lengths, also when the target is out of reach", () => {
  for (const to of [V(0.1, -0.6, 0.2), V(0, -3, 0), V(0.05, -0.1, 0)]) {
    const a = V(0, 0, 0), [mid, end] = bend(a, to, SIZE.thigh, SIZE.shin, V(0, 0, 1));
    assert.ok(Math.abs(far(a, mid) - SIZE.thigh) < 1e-3 && Math.abs(far(mid, end) - SIZE.shin) < 1e-3);
    assert.ok(mid.z >= 0, "the knee points forward");
  }
});

test("the arms swing against the legs", () => {
  const p = 4.5, feet = stride(p, (n, i) => V(i ? 0.09 : -0.09, 0, (n - p) * 0.7)), { hands } = gait(p, feet);
  assert.ok((feet[0].at.z - feet[1].at.z) * (hands[0][2] - hands[1][2]) < 0);
});

test("every file of a look is there, and the example keeps its words", () => {
  for (const [look, files] of Object.entries(LOOKS)) for (const f of files) assert.ok(fs.existsSync(path.join(SKILL, look, f)), `${look}/${f}`);
  const scene = fs.readFileSync(path.join(LOOK, "old-light/scene.js"), "utf8"), { lines } = JSON.parse(fs.readFileSync(path.join(LOOK, "old-light/script.json"), "utf8"));
  for (const [, word, beat] of scene.matchAll(/at\("(\w+)", \{ beat: (\d) \}\)/g)) assert.match(lines[beat].say, new RegExp(`\\b${word}\\b`));
});

test("an unknown look is refused before anything is made", () => {
  const to = path.join(dir, "none"), r = spawnSync(process.execPath, [path.join(HERE, "../new-scene.mjs"), "--dir", to, "--narration", dir, "--look", "nope"], { encoding: "utf8" });
  assert.equal(r.status, 1); assert.match(r.stderr, /--look takes dusk-poster/); assert.ok(!fs.existsSync(to));
});
