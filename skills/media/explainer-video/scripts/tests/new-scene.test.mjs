import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { kitPage, parseFonts } from "../new-scene.mjs";

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

// The kit has no package.json beside it (it runs in a page), so load its two plain modules as .mjs copies.
const copies = fs.mkdtempSync(path.join(os.tmpdir(), "scene-kit-"));
test.after(() => fs.rmSync(copies, { recursive: true, force: true }));
const load = (name) => {
  const to = path.join(copies, `${name}.mjs`);
  fs.copyFileSync(path.join(SKILL, "kit", `${name}.js`), to);
  return import(pathToFileURL(to));
};

const STORY = {
  fps: 30,
  words: [
    { text: "One", start: 0.5, end: 0.8, beat: 0 }, { text: "server,", start: 1, end: 1.4, beat: 0 },
    { text: "one", start: 2.5, end: 2.7, beat: 1 }, { text: "It's", start: 3, end: 3.2, beat: 1 },
  ],
  beats: [{ start: 0, end: 2 }, { start: 2, end: 4 }],
  captions: [{ start: 0.5, end: 2, words: [{ text: "1", start: 0.5, end: 0.8 }, { text: "server,", start: 1, end: 1.4 }] }],
};

test("timeline returns the frames of words and beats", async () => {
  const t = (await load("timeline")).timeline(STORY);
  assert.equal(t.at("server"), 30);
  assert.equal(t.atEnd("server"), 42);
  assert.equal(t.at("ONE"), 15);
  assert.equal(t.at("one", { nth: 1 }), 75);
  assert.equal(t.at("one", { beat: 1 }), 75);
  assert.equal(t.at("it's"), 90);
  assert.deepEqual(t.beatRange(1), { from: 60, to: 120, dur: 60 });
  assert.deepEqual(t.beatAt(90), { index: 1, local: 30, progress: 0.5 });
  assert.equal(t.beatAt(500).progress, 1);
});

test("a word or beat that is not there stops the film", async () => {
  const t = (await load("timeline")).timeline(STORY);
  assert.throws(() => t.at("servers"), /"servers" is not in the narration/);
  assert.throws(() => t.at("server", { beat: 1 }), /in beat 1/);
  assert.throws(() => t.beatRange(2), /no beat 2/);
});

test("pageAt gives the caption page and the word being spoken", async () => {
  const t = (await load("timeline")).timeline(STORY);
  assert.equal(t.pageAt(0.2), null);
  assert.equal(t.pageAt(0.6).active, 0);
  assert.equal(t.pageAt(1.9).active, 1);
});

test("motion helpers are clamped and repeatable", async () => {
  const m = await load("motion");
  assert.equal(m.prog(5, 10, 10), 0);
  assert.equal(m.prog(15, 10, 10), 0.5);
  assert.equal(m.prog(30, 10, 10), 1);
  assert.equal(m.pop(9, 10, 8), 0);
  assert.ok(Math.abs(m.pop(18, 10, 8) - 1) < 1e-9);
  assert.equal(m.onN(7, 3), m.onN(6, 3));
  assert.notEqual(m.onN(8, 3), m.onN(9, 3));
  assert.equal(m.hash(3, 4), m.hash(3, 4));
  assert.notEqual(m.hash(3, 4), m.hash(4, 3));
  const [a, b] = [m.rng(7), m.rng(7)];
  for (let i = 0; i < 5; i++) assert.equal(a(), b());
});

test("--fonts takes families, weights and italics, and refuses anything else", () => {
  assert.deepEqual(parseFonts("Poppins:700,Courier Prime:400:700i, Questrial"), [
    { family: "Poppins", weights: ["700"] }, { family: "Courier Prime", weights: ["400", "700i"] }, { family: "Questrial", weights: ["400"] },
  ]);
  assert.throws(() => parseFonts("Lora:bold"), /cannot read/);
  assert.throws(() => parseFonts('x"><script>'), /cannot read/);
});

test("the kit page has a scene in place of the canvas, and the frame rate", () => {
  // The page template is text inside new-hyperframes.mjs, so its source serves as the page.
  const html = kitPage(fs.readFileSync(path.join(SKILL, "scripts/new-hyperframes.mjs"), "utf8"), 60);
  assert.match(html, /<div id="scene" data-layout-ignore><\/div>/);
  assert.doesNotMatch(html, /<canvas id="stage"/);
  assert.match(html, /data-composition-id="main" data-fps="60"/);
  assert.match(html, /e\.detail\.time \* 60/);
  assert.match(html, /"three": "\.\/assets\/three\.module\.min\.js"/);
});

test("usage and a bad frame rate are reported", () => {
  const run = (...a) => spawnSync(process.execPath, [path.join(SKILL, "scripts/new-scene.mjs"), ...a], { encoding: "utf8" });
  assert.equal(run().status, 2);
  const bad = run("--dir", path.join(copies, "x"), "--narration", copies, "--fps", "29");
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /--fps takes/);
  assert.equal(fs.existsSync(path.join(copies, "x")), false);
});
