import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { audit, contrast } from "../flat-type-3d.mjs";
import { all, arrive, at, chunks, fold, letter, makeFilm, project, ry } from "../../flat-type-3d/space.mjs";
import { film, COLOR } from "../../flat-type-3d/film.mjs";

const letters = JSON.parse(fs.readFileSync(new URL("../../flat-type-3d/letters.json", import.meta.url)));
const say = (text, pace = 0.32) => { let t = 0.2; return text.split(" ").map((w) => { const o = { text: w, start: +t.toFixed(3), end: +(t + pace * 0.9).toFixed(3), beat: 0 }; t += pace + (/[.?!]$/.test(w) ? 0.4 : 0); return o; }); };
const make = (text, shape = {}, build = film) => { const words = say(text), data = { words, beats: [], letters, width: 1920, height: 1080, fps: 30, seconds: words.at(-1).end + 0.6, ...shape }, F = makeFilm(data); build(F); return { F, project, data, COLOR }; };
/** One black scene seen from the front. */
const plain = (rows, view = [0, 0, 0]) => (F) => { const s = F.scene(0, 9, "black", "white"); rows(s); s.look(0, [0, 0, 0], 20, ...view); };
const why = (rows, view) => audit(make("one two", {}, plain(rows, view))).problems.map((b) => b.why).join("; ");
const both = (s, o = {}) => s.row([0, 1], { size: 2, align: "mid", y: -1, ...o });
const TEXT = "Every claim costs $1,200. It's paid in 5 steps, and nobody can say why the process takes so long for the people who wait. Should it? No. Café owners pay less.";

test("the starter shows every word, whole, facing the viewer and in strong contrast, in three shapes", () => {
  for (const shape of [{}, { width: 1080, height: 1920 }, { width: 1080, height: 1080 }]) for (const pace of [0.27, 0.32, 0.6]) {
    const words = say(TEXT, pace), r = audit(make(TEXT, { ...shape, words, seconds: words.at(-1).end + 0.6 }));
    assert.deepEqual(r.problems, []); assert.ok(r.turn.most <= 15 && r.contrast >= 15);
  }
});

test("audit finds words that are missing, outside, small, turned away, faint, covered or on top of each other", () => {
  assert.equal(why(both), "");
  assert.match(why((s) => s.row([0], { size: 2 })), /not in the picture's scene/);
  assert.match(why((s) => both(s, { x: 14 })), /leaves the picture/);
  assert.match(why((s) => both(s, { size: 0.5 })), /px high, under 54/);
  assert.match(why(both, [40, 0, 0]), /turned (39|40) degrees away/);
  assert.match(why((s) => both(s, { sheet: ry(180) })), /turned 180 degrees away/);
  assert.match(why((s) => { s.sheet({ color: "white", wide: 20, high: 9, z: -0.05 }); both(s, { color: "yellow" }); }), /yellow on white, 1\.\d to 1/);
  assert.match(why((s) => { both(s); s.sheet({ color: "black", wide: 20, high: 9, z: 1 }); }), /behind a sheet/);
  assert.match(why((s) => { both(s); s.door(0.5, "left", "white"); }), /behind a sheet/);
  assert.match(why((s) => { s.row([0], { size: 2, x: -3, y: -1 }); s.row([1], { size: 2, x: -2.6, y: -1 }); }), /on top of each other/);
});

test("contrast is measured as in WCAG", () => {
  assert.ok(Math.abs(contrast(0xffffff, 0x000000) - 21) < 1e-6); assert.ok(contrast(COLOR.yellow, COLOR.black) > 14);
});

test("every way to arrive gives real numbers and ends face-on, and audit refuses ones that do not", () => {
  const words = { still: arrive.still(), fly: arrive.fly(), swing: arrive.swing(), top: arrive.swing("top"), foot: arrive.swing("foot"), right: arrive.swing("right"), mid: arrive.swing("mid") }, each = { flip: letter.flip(), spin: letter.spin(1.5), part: letter.part(0.02), away: letter.away(1.5, 3) };
  assert.deepEqual(Object.keys(letter).filter((k) => !each[k]), []);
  const run = (o) => make("one two", {}, plain((s) => both(s, o)));
  for (const [name, o] of [...Object.entries(words).map(([k, act]) => [k, { act }]), ...Object.entries(each).map(([k, e]) => [k, { each: e }]), ["fold", { also: fold(2) }]]) {
    const it = run(o); for (let t = 0; t < 4; t += 0.1) for (const s of it.F.frame(t).shapes) assert.ok(s.m.every(Number.isFinite), `${name} at ${t}`);
    assert.deepEqual(audit(it).problems, [], name);
  }
  assert.equal(run({ also: fold(2) }).F.frame(2.5).shapes.length, 0);
  assert.match(audit(run({ act: () => at(NaN) })).problems[0].why, /not a number/);
});

test("fit frames words on any wall, and keeps the bottom of a tall film free", () => {
  for (const [width, height, low] of [[1920, 1080, 1], [1080, 1920, 0.85]]) for (const wall of [at(0), all(at(19, 0, 9), ry(-90))]) {
    const { F } = make("alpha beta gamma", { width, height }, (F) => { const s = F.scene(0, 9, "black", "white"); s.fit(0, s.block([[[0]], [[1, 2]]], { wide: 15, sheet: wall }), { yaw: 8 }); }), fr = F.frame(3);
    assert.equal(fr.shapes.length, 14);
    for (const o of fr.shapes) for (const y of [0, 1]) { const [px, py, z] = project(fr.cam, [0, 1, 2].map((r) => o.m[9 + r] + y * o.m[3 + r]), width, height); assert.ok(z > 0 && px > 0 && px < width && py > 0 && py < height * low, `${o.g} at ${px}, ${py}`); }
  }
});

test("fit frames a sheet too", () => {
  const { F } = make("one two", {}, (F) => { const s = F.scene(0, 9, "yellow", "white"); s.fit(0, [s.sheet({ color: "black", wide: 30, high: 4, x: 3, wall: true }), both(s, { x: 3 })], { yaw: 8 }); }), fr = F.frame(1), m = fr.shapes.find((s) => s.g === "sheet").m;
  for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) { const [px, py] = project(fr.cam, [0, 1, 2].map((r) => m[9 + r] + x * m[r] + y * m[3 + r]), 1920, 1080); assert.ok(px > 0 && px < 1920 && py > 0 && py < 1080); }
});

test("a drum shows its faces in turn and hides no word that swings on them", () => {
  const it = make("Approvals. two", {}, (F) => { const s = F.scene(0, 9, "yellow", "black"), face = s.drum({ rolls: [[0.82, 0.96]], colors: ["yellow", "white"] }); [0, 1].forEach((k) => s.row([k], { size: 2.4, align: "mid", y: -1.2, sheet: face(k), act: arrive.swing(k ? "top" : "left", k ? -110 : 110) })); s.look(0, [0, 0, 0], 20); });
  assert.deepEqual(audit(it).problems, []);
});

test("a burst and a door end with their colour over the whole picture", () => {
  const sway = (t) => ry(9 * Math.sin(3 * t));
  for (const cover of [(s, w) => s.burst(2, w.at(-1)), (s) => s.door(2, "right", "yellow")]) for (const sheet of [at(0), sway]) {
    const { F } = make("one two.", {}, plain((s) => cover(s, both(s, { sheet })))), fr = F.frame(1.999), q = fr.shapes.filter((s) => s.g === "sheet").at(-1).m;
    const c = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([x, y]) => project(fr.cam, [0, 1, 2].map((r) => q[9 + r] + x * q[r] + y * q[3 + r]), 1920, 1080));
    assert.ok(Math.min(...c.map((p) => p[0])) <= 0 && Math.max(...c.map((p) => p[0])) >= 1920 && Math.min(...c.map((p) => p[1])) <= 0 && Math.max(...c.map((p) => p[1])) >= 1080);
  }
});

test("a dive ends inside the dot, also on a wall that moves", () => {
  for (const sheet of [at(0), (t) => all(ry(9 * Math.sin(3 * t)), at(0, 1))]) {
    const { F } = make("one two?", {}, (F) => { const s = F.scene(0, 2, "white", "black"), w = both(s, { sheet }); s.look(0, [0, 0, 0], 20); s.dive(2, w.at(-1)); }), fr = F.frame(1.999), q = fr.shapes.at(-1);
    // The dot of the question mark is its lowest outline: the middle of the picture lies in it, and the picture is no wider than it.
    const dot = F.glyphs["?"].p.map((r) => r[0]).sort((a, b) => Math.min(...a.filter((_, i) => i % 2)) - Math.min(...b.filter((_, i) => i % 2)))[0], xy = dot.flatMap((v, i) => (i % 2 ? [] : [project(fr.cam, [0, 1, 2].map((r) => q.m[9 + r] + v * q.m[r] + dot[i + 1] * q.m[3 + r]), 1920, 1080)]));
    assert.ok(Math.min(...xy.map((p) => p[0])) <= 0 && Math.max(...xy.map((p) => p[0])) >= 1920 && Math.min(...xy.map((p) => p[1])) <= 0 && Math.max(...xy.map((p) => p[1])) >= 1080);
  }
});

test("a row keeps to its own largest size", () => {
  make("one two", {}, (F) => { const s = F.scene(0, 9, "black", "white"), w = s.block([[[0], { most: 2 }], [[1]]], { wide: 20, most: 4 }); assert.deepEqual(w.map((x) => x.size), [2, 4]); });
});

test("a frame depends only on its time", () => {
  const { F } = make(TEXT), pick = (t) => JSON.stringify(F.frame(t).shapes.map(({ w, ...o }) => o)), first = pick(2);
  F.frame(5); F.frame(0); assert.equal(pick(2), first);
});

test("mistakes in a film are named", () => {
  assert.throws(() => make("hi 漢"), /no "漢"/);
  assert.throws(() => make("hi there", {}, (F) => F.find("bye")), /"bye" is not spoken/);
  assert.throws(() => make("hi there", {}, (F) => F.scene(0, 9, "black", "white")).F.frame(0), /no camera/);
  assert.throws(() => make("hi there", {}, () => {}).F.frame(0), /no scenes/);
  assert.throws(() => make("hi there", {}, (F) => { const s = F.scene(0, 9, "black", "white"); s.fit(0.5, s.row([0], { size: 2, sheet: (t) => (t < 1 ? null : at(0)) })); }), /the wall of "hi" is not there at 0.50 s/);
  assert.throws(() => audit(make("one two", {}, plain((s) => both(s, { color: "pink" })))), /COLOR has no "pink"/);
});

test("groups of words end at sentences, and long ones are split at a natural place", () => {
  const words = say(TEXT), c = chunks(words, 11);
  assert.equal(c[0][0], 0); assert.equal(c.at(-1)[1], words.length - 1);
  c.forEach(([a, b], i) => { assert.ok(b - a < 11); if (i) assert.equal(a, c[i - 1][1] + 1); });
  assert.ok(c.some(([, b]) => words[b].text === "steps,"));
});
