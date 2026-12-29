import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { audit, bakeMoves, crowded, page } from "../type-3d.mjs";
import { makeSet, chunks, project, moves } from "../../type-3d/set.mjs";
import { film, COLOR } from "../../type-3d/film.mjs";

const letters = JSON.parse(fs.readFileSync(new URL("../../type-3d/letters.json", import.meta.url)));
const say = (text, pace = 0.32) => { let t = 0.2; return text.split(" ").map((w) => { const o = { text: w, start: +t.toFixed(3), end: +(t + pace * 0.9).toFixed(3), beat: 0 }; t += pace + (/[.?!]$/.test(w) ? 0.4 : 0); return o; }); };
const make = (text, shape = {}, build = film) => { const words = say(text), data = { words, beats: [], letters, width: 1920, height: 1080, fps: 30, seconds: words.at(-1).end + 0.6, ...shape }; const set = makeSet(data); build(set); return { set, project, data, COLOR }; };
const TEXT = "Every claim costs $1,200. It's paid in 5 steps, and nobody can say why the process takes so long for the people who wait. Should it?";

test("the starter shows every word, whole, big enough and not hidden, wide and tall", () => {
  for (const shape of [{}, { width: 1080, height: 1920 }, { width: 1080, height: 1080 }]) assert.deepEqual(audit(make(TEXT, shape)), []);
});

test("audit finds words that are missing, outside, small or hidden", () => {
  const why = (rows) => audit(make("one two", {}, (s) => { rows(s); s.look(0, 0, 0, 0, 16, 40); })).map((b) => b.why).join("; ");
  assert.match(why((s) => s.row(0, 9, 0, 0, [[0, 1]])), /not on the set/);
  assert.match(why((s) => s.row(0, 9, 40, 0, [[0, 1], [1, 1]])), /leaves the picture/);
  assert.match(why((s) => s.row(0, 9, 0, 0, [[0, 0.2], [1, 0.2]])), /px high/);
  assert.match(why((s) => { s.row(0, 9, 0, 0, [[0, 1], [1, 1]]); s.put({ s: "WALL", size: 3, x: -5, z: 1.2, from: 0, to: 9, act: moves.stand }); }), /behind WALL/);
  assert.equal(why((s) => s.row(0, 9, 0, 0, [[0, 1], [1, 1]])), "");
});

test("every move gives real numbers, and audit refuses ones that do not", () => {
  const made = { fall: moves.fall, rise: moves.rise, stand: moves.stand, wake: moves.wake, stamp: moves.stamp, set: moves.set(), restless: moves.restless(), turn: moves.turn(1), bent: moves.bent(), mended: moves.bent(1), spin: moves.spin(1), swell: moves.swell([1]), hop: moves.hop([1]), wave: moves.wave(1), topple: moves.topple(1), drift: moves.drift(1), thrown: moves.thrown(1, 0, 0), sink: moves.sink(1) };
  assert.deepEqual(Object.keys(moves).filter((k) => !made[k]), []);
  const run = (act) => make("one two", {}, (s) => { s.row(0, 9, 0, 0, [[0, 1], [1, 1]], { act }); s.look(0, 0, 0, 0, 16, 40); });
  for (const [name, act] of Object.entries(made)) for (let t = 0; t < 3; t += 0.1) for (const o of run(act).set.frame(t).items) assert.ok([...o.o, ...o.ax, ...o.ay, ...o.az].every(Number.isFinite), `${name} at ${t}`);
  assert.match(audit(run((w, k, n, t, p) => { p.y = NaN; }))[0].why, /not a number/);
});

test("words that start on top of each other are pointed out", () => {
  assert.deepEqual(crowded([{ start: 8.59 }, { start: 8.59, text: "one," }, { start: 8.96 }]).map((w) => w.text), ["one,"]);
});

test("a frame depends only on its time", () => {
  const { set } = make(TEXT), pick = (t) => JSON.stringify(set.frame(t).items.map(({ w, ...o }) => o));
  const first = pick(2); set.frame(5); set.frame(0); assert.equal(pick(2), first);
});

test("fit keeps the texts inside the picture", () => {
  const { set, data } = make("alpha beta gamma", { width: 1080, height: 1920 }, (s) => { s.fit(0, [...s.row(0, 9, 3, 0, [[0, 2]], { act: moves.stand }), ...s.row(0, 9, 3, 6, [[1, 1], [2, 1]], { act: moves.stand })], { yaw: 12 }); });
  for (const o of set.frame(1).items) { const [x, y] = project(set.frame(1).cam, o.o, data.width, data.height); assert.ok(x > 0 && x < 1080 && y > 0 && y < 1920 * 0.8, `${o.g} at ${x}, ${y}`); }
});

test("mistakes in a film are named", () => {
  assert.throws(() => make("hi 漢"), /no "漢"/);
  assert.throws(() => make("hi there", {}, (s) => s.find("bye")), /"bye" is not spoken/);
  assert.throws(() => make("hi there", {}, (s) => s.row(0, 9, 0, 0, [[0, 1]])).set.frame(0), /no camera/);
});

test("scenes end at sentences, and long ones are split", () => {
  const words = say(TEXT), c = chunks(words, 12);
  assert.equal(c[0][0], 0); assert.equal(c.at(-1)[1], words.length - 1);
  c.forEach(([a, b], i) => { assert.ok(b - a < 12); if (i) assert.equal(a, c[i - 1][1] + 1); });
});

test("the baked numbers describe the same film", () => {
  const it = make("one two"), { floats, letters: used, frames } = bakeMoves(it, { voice: true, bed: false });
  assert.deepEqual([...floats.slice(0, 4)], [1920, 1080, 30, frames]); assert.deepEqual([floats[5], floats[6]], [1, 0]);
  assert.deepEqual(used, ["E", "N", "O", "T", "W"]);
  const start = 9 + floats[7] + floats[8], f = 20, at = floats[start + f], F = it.set.frame(f / 30);
  assert.equal(floats[at], Math.fround(F.cam.eye[0]));
  assert.ok(floats[at + 16] >= F.items.length);
  const last = floats[start + frames - 1]; assert.equal(floats.length, last + 17 + 28 * floats[last + 16]);
});

test("the page keeps its sound and loads the three.js scene as a module", () => {
  const out = page('<body>\n <audio id="narration"></audio>\n    <script src="assets/scene.js"></script>\n    <script>old()</script>\n  </body>\n</html>\n');
  assert.ok(out.includes('<audio id="narration">') && out.includes('<script type="module" src="assets/scene.js">') && !out.includes("old()") && out.endsWith("</html>\n"));
  assert.throws(() => page("<p>"), /new-hyperframes/);
});
