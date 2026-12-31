import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { bend, figure, names, pose, SIZE } from "../figure.mjs";
import { cross, dot, len, spin, sub } from "../glb.mjs";
import { bank, ring, sun } from "../models.mjs";
import { flashes, patch, refigure, surroundings } from "../rendom.mjs";
import { writeStarter } from "../starter.mjs";

const TOOL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../rendom.mjs");
const FILM = { seconds: 7, wind: 0.12, acts: [{ do: "walk", from: -0.8, steps: 8 }, { do: "look", from: 4.4, pitch: -16 }, { do: "raise", from: 5.2, hand: "right", at: [-0.3, 1.6, 0.32] }] };
const FRAMES = Array.from({ length: 169 }, (_, f) => pose(FILM, f / 24));
const tmp = (t) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "rendom-test-")); t.after(() => fs.rmSync(d, { recursive: true, force: true })); return d; };
const read = (b) => { const n = b.readUInt32LE(12), doc = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n); return { doc, floats: (i) => { const a = doc.accessors[i], v = doc.bufferViews[a.bufferView]; return new Float32Array(bin.buffer.slice(bin.byteOffset + v.byteOffset, bin.byteOffset + v.byteOffset + v.byteLength)); } }; };

test("a planted foot stays exactly where it was put", () => {
  let planted = 0;
  for (let f = 1; f < FRAMES.length; f++) for (const i of [0, 1]) {
    const a = FRAMES[f - 1].feet[i], b = FRAMES[f].feet[i];
    if (a.down && b.down && a.step === b.step) { planted++; assert.ok(len(sub(a.at, b.at)) < 1e-9, `frame ${f}, foot ${i}`); }
  }
  assert.ok(planted > 100);
});

test("no part of a boot goes under the ground, and one foot is always down", () => {
  const boot = names().indexOf("foot_R");
  FRAMES.forEach((p, f) => {
    assert.ok(p.feet.some((x) => x.down), `frame ${f}`);
    for (const i of [0, 1]) for (const z of [-0.075, 0.185]) { const y = p.at[boot + i * 3][1] + spin(p.turn[boot + i * 3], [0, -SIZE.ankle, z])[1]; assert.ok(y > -0.004, `frame ${f}, foot ${i}: ${y}`); }
  });
});

test("legs keep their length and reach the boots, and knees bend forward", () => {
  FRAMES.forEach((p, f) => { for (const i of [0, 1]) { const [hip, knee, ankle] = [2, 3, 4].map((n) => p.at[n + i * 3]); assert.ok(Math.abs(len(sub(knee, hip)) - SIZE.thigh) < 1e-6 && Math.abs(len(sub(ankle, knee)) - SIZE.shin) < 1e-6, `frame ${f}`); assert.ok(cross(sub(knee, hip), sub(ankle, knee))[0] > -1e-6, `knee, frame ${f}`); const aim = p.feet[i].at; assert.ok(Math.hypot(ankle[0] - aim[0], ankle[2] - aim[2]) < 0.2, `boot left its place, frame ${f}`); } });
});

test("nothing jumps between two frames", () => {
  for (let f = 1; f < FRAMES.length; f++) for (let b = 0; b < names().length; b++) { const d = len(sub(FRAMES[f].at[b], FRAMES[f - 1].at[b])); assert.ok(d < 0.21, `${names()[b]} moves ${d.toFixed(3)} m at frame ${f}`); assert.ok(FRAMES[f].at[b].every(Number.isFinite)); }
});

test("the walk ends with both feet side by side, and a second walk goes on from there", () => {
  const end = pose(FILM, 7); assert.ok(Math.abs(end.feet[0].at[2] - end.feet[1].at[2]) < 1e-9); assert.ok(Math.abs(end.z - 5.6) < 1e-9);
  const two = { seconds: 12, acts: [{ do: "walk", from: 0, steps: 3 }, { do: "walk", from: 4, steps: 4 }] };
  assert.ok(Math.abs(pose(two, 3.9).z - 2.1) < 1e-6); assert.ok(Math.abs(pose(two, 11).z - 4.9) < 1e-6);
  for (let f = 1; f < 288; f++) assert.ok(len(sub(pose(two, f / 24).at[0], pose(two, (f - 1) / 24).at[0])) < 0.09, `frame ${f}`);
});

test("a raised hand reaches the point", () => { const p = pose(FILM, 7), hand = p.at[names().indexOf("hand_R")]; assert.ok(len(sub(hand, [-0.3, 1.6, 0.32 + p.z])) < 0.03); });
test("a limb that is too short stretches straight toward the point", () => { const [, end] = bend([0, 1, 0], [0, -5, 0], 0.4, 0.4, [0, 0, 1]); assert.ok(Math.abs(len(sub(end, [0, 1, 0])) - 0.8) < 0.01); });

test("the clip is the whole film and holds its last pose", () => {
  const { bytes } = figure(FILM), { doc, floats } = read(bytes), times = floats(doc.animations[0].samplers[0].input);
  assert.equal(bytes.readUInt32LE(8), bytes.length); assert.equal(doc.skins[0].joints.length, names().length); assert.ok(Math.abs(times.at(-1) - 8) < 1e-5);
  const at = floats(doc.animations[0].samplers[0].output); assert.deepEqual([...at.slice(-3)], [...at.slice(-6, -3)]);
  for (const p of doc.meshes[0].primitives) { const w = floats(p.attributes.WEIGHTS_0); for (let i = 0; i < w.length; i += 4) assert.ok(Math.abs(w[i] + w[i + 1] + w[i + 2] + w[i + 3] - 1) < 1e-5); }
});

test("mistakes in acts.json are named", () => {
  for (const [acts, say] of [[[{ do: "dance", from: 0 }], /unknown act "dance"/], [[{ do: "walk", from: 0 }], /needs "steps"/], [[{ do: "walk", from: 0, steps: 9 }, { do: "walk", from: 1, steps: 2 }], /before the last one ends/]]) assert.throws(() => figure({ seconds: 4, acts }), say);
  assert.throws(() => figure({ acts: [] }), /seconds/);
});

test("every model is closed and faces outward", () => {
  for (const [name, m] of Object.entries({ ring: ring(), sun: sun(), bank: bank(), figure: figure({ seconds: 1, acts: [] }) })) {
    const { doc, floats } = read(m.bytes), n = m.bytes.readUInt32LE(12), bin = m.bytes.subarray(28 + n);
    for (const p of doc.meshes[0].primitives) {
      const at = floats(p.attributes.POSITION), v = doc.bufferViews[doc.accessors[p.indices].bufferView], idx = new Uint32Array(bin.buffer.slice(bin.byteOffset + v.byteOffset, bin.byteOffset + v.byteOffset + v.byteLength));
      const pt = (i) => [at[i * 3], at[i * 3 + 1], at[i * 3 + 2]], key = (i) => pt(i).map((x) => Math.round(x * 2e4)).join(), edges = new Map(); let volume = 0;
      for (let i = 0; i < idx.length; i += 3) { const t = [idx[i], idx[i + 1], idx[i + 2]]; volume += dot(pt(t[0]), cross(pt(t[1]), pt(t[2]))) / 6; for (let e = 0; e < 3; e++) { const a = key(t[e]), b = key(t[(e + 1) % 3]); if (a !== b) { edges.set(`${a}>${b}`, (edges.get(`${a}>${b}`) ?? 0) + 1); } } }
      assert.ok(volume > 0, `${name}: inside out`); const open = [...edges].filter(([k, c]) => { const [a, b] = k.split(">"); return edges.get(`${b}>${a}`) !== c; }); assert.equal(open.length, 0, `${name}: ${open.length} open edges of ${edges.size}`);
    }
  }
});

test("a new film names its files by content, and figure keeps the scene in step", (t) => {
  const dir = path.join(tmp(t), "film"), scene = () => JSON.parse(fs.readFileSync(path.join(dir, "scene.json"), "utf8")), sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(path.join(dir, f))).digest("hex");
  writeStarter(dir, { seconds: 4 });
  const good = () => { for (const o of scene().objects.filter((x) => x.build.file)) assert.equal(o.build.digest, sha(o.build.file), o.name); }; good();
  for (const o of scene().objects) for (const look of [o.look, ...Object.values(o.build.parts ?? {})]) assert.ok(scene().looks[look], `${o.name}: ${look}`);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, "time.json"))).end, 192000);
  const before = scene().objects.at(-1).build.digest, acts = JSON.parse(fs.readFileSync(path.join(dir, "acts.json"))); acts.acts[0].steps = 2; fs.writeFileSync(path.join(dir, "acts.json"), JSON.stringify(acts));
  refigure(dir); good(); assert.notEqual(scene().objects.at(-1).build.digest, before);
  const again = spawnSync(process.execPath, [TOOL, "new", dir], { encoding: "utf8" }); assert.equal(again.status, 1); assert.match(again.stderr, /already holds a film/);
});

test("the flash check finds a strobe and passes a slow change", () => {
  const film = (f) => Uint8Array.from({ length: 48 * 48 }, (_, i) => f(Math.floor(i / 48), i % 48));
  assert.ok(flashes(film((f) => (f % 4 < 2 ? 20 : 220)), 24).length); assert.equal(flashes(film((f) => 20 + f * 4), 24).length, 0); assert.equal(flashes(film((f, c) => (c < 6 && f % 4 < 2 ? 20 : 220)), 24).length, 0);
});

test("the patch goes on once, on either line ending", (t) => {
  for (const end of ["\n", "\r\n"]) {
    const dir = tmp(t), file = path.join(dir, "a.rs"); spawnSync("git", ["init", "-q", dir]); fs.writeFileSync(file, ["one", "two", "three", ""].join(end));
    const text = "diff --git a/a.rs b/a.rs\n--- a/a.rs\n+++ b/a.rs\n@@ -1,3 +1,3 @@\n one\n-two\n+zwei\n three\n";
    assert.equal(patch(dir, text), "applied"); assert.equal(patch(dir, text), "already there"); assert.match(fs.readFileSync(file, "utf8"), /zwei/);
  }
});

test("setup says what the user has to agree to, and where the engine runs", { skip: process.platform === "win32" }, () => { const r = spawnSync(process.execPath, [TOOL, "setup"], { encoding: "utf8" }); assert.equal(r.status, 1); assert.match(r.stderr, /Windows only/); });
test("the tools folder follows the engine and can be named", () => { assert.equal(surroundings({ RENDOM_HOME: "/x/rendom", PATH: "/bin" }).RENDOM_TOOLS, path.resolve("/x/rendom-tools")); assert.equal(surroundings({ RENDOM_TOOLS: "/t", PATH: "/bin" }).RENDOM_TOOLS, path.resolve("/t")); });
