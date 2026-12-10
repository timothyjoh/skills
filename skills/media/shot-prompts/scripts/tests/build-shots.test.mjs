import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { load, validate, videoPrompt, framePrompt, manifest, deliveryFrom } from "../build-shots.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(HERE, "..", "build-shots.mjs");
const EXAMPLE = join(HERE, "..", "..", "references", "example");
const ctx = () => load(EXAMPLE);
const has = (list, re) => list.some((m) => re.test(m));
const shot = (c, id) => c.shots.shots.find((s) => s.id === id);

const STORY = {
  version: 1, title: "The Last Lamp", source: { file: "source.md", kind: "other" }, adaptation: "dramatized",
  characters: [],
  scenes: [{ id: "S01", heading: "EXT. GALLERY - DAY", summary: "x", cast: {}, lines: [
    { id: "L0010", kind: "visual", text: "Teo bolts the lamp." },
    { id: "L0020", kind: "dialogue", speaker: "TEO", text: "It runs itself. That's the whole point.", emotion: "happy", intensity: "normal", origin: "invented" },
    { id: "L0030", kind: "dialogue", speaker: "MARA", text: "Then they'll see this.", emotion: "neutral", intensity: "calm", origin: "invented" },
  ] }],
};

test("the worked example has no errors and no warnings", () => {
  const { errors, warnings, total } = validate(ctx());
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, []);
  assert.equal(total, 120);
});

test("video prompt follows the pack's shape", () => {
  const c = ctx();
  const p = videoPrompt(c, shot(c, "SH04"));
  assert.match(p, /^One continuous 15 second piece in three beats, no cuts, no music, no score\./);
  assert.match(p, /Beat two: He turns/);
  assert.match(p, /The man with round wire-rimmed glasses and a short grey beard says, brightly, trying to be kind:\n\n"It runs itself\. That's the whole point\."/);
  assert.match(p, /Sound: Strong wind on the gallery, a ratchet clicking\. No music\. No score\./);
  assert.match(p, /^The woman in the long navy oilskin coat: same woman, about 30/m);
  assert.doesNotMatch(p, /^Mara:/m);
  assert.match(p, /No brands, no logos/);
});

test("a one-moment shot has no beat label; music shots drop the music ban", () => {
  const c = ctx();
  const p5 = videoPrompt(c, shot(c, "SH05"));
  assert.match(p5, /^One continuous 15 second shot, no cuts, no music, no score\./);
  assert.doesNotMatch(p5, /Beat one/);
  const p7 = videoPrompt(c, shot(c, "SH07"));
  assert.doesNotMatch(p7, /No music/);
});

test("frame prompt carries style, aspect, cast constants and the no-text rule", () => {
  const c = ctx();
  const f = framePrompt(c, shot(c, "SH02"));
  assert.match(f, /^Photorealistic film still.*16:9 frame\. By a black iron stove/);
  assert.match(f, /The old grey sheepdog with one white ear: same old grey sheepdog/);
  assert.match(f, /One single frame, no text and no labels\./);
});

test("manifest gives each speaker's first speaking clip as a later voice reference", () => {
  const m = manifest(ctx());
  const by = Object.fromEntries(m.shots.map((s) => [s.id, s.references.video.map((r) => r.path)]));
  assert.deepEqual(by.SH04, []);
  assert.deepEqual(by.SH06, ["shots/clips/SH04.mp4"]);
  assert.deepEqual(by.SH08, ["shots/clips/SH04.mp4", "shots/clips/SH07.mp4"]);
  assert.equal(m.shots[0].references.images[0].path, "shots/frames/SH01.png");
});

test("dialogue comes from story.json by line id, with delivery from emotion and intensity", () => {
  const c = ctx();
  c.story = STORY;
  const s4 = shot(c, "SH04");
  s4.moments[1] = { action: "He turns to her.", line: "L0020" };
  const s7 = shot(c, "SH07");
  s7.moments[0] = { action: "She winds the crank.", line: "L0030" };
  const { errors, warnings } = validate(c);
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, []);
  assert.match(videoPrompt(c, s4), /says, brightly:\n\n"It runs itself/);
  assert.match(videoPrompt(c, s7), /says, quietly, evenly:\n\n"Then they'll see this\."/);
  assert.equal(deliveryFrom("sad", "intense"), "with full force, sadly");
});

test("errors: shot over the engine limit, untagged cast, speaker not on screen, unknown line", () => {
  const c = ctx();
  c.story = STORY;
  shot(c, "SH01").seconds = 20;
  delete c.shots.tags.PIP;
  shot(c, "SH03").moments.push({ action: "x", line: "L0030" });
  shot(c, "SH05").moments.push({ action: "y", line: "L9999" });
  const { errors } = validate(c);
  assert.ok(has(errors, /SH01: 20 s is over the engine's 15 s/));
  assert.ok(has(errors, /PIP is on screen but has no entry in "tags"/));
  assert.ok(has(errors, /MARA speaks L0030 but is not in this shot's cast/));
  assert.ok(has(errors, /line L9999 is not in story.json/));
});

test("warnings: a name in an action, rushed dialogue, an uncovered beat, a violent word", () => {
  const c = ctx();
  shot(c, "SH01").moments[0].action = "Mara polishes the lens.";
  c.shots.tags.TEO = "the tall stooped man of about forty with round wire-rimmed glasses and a short grey beard";
  shot(c, "SH04").seconds = 2;
  c.shots.shots = c.shots.shots.filter((s) => s.id !== "SH05");
  shot(c, "SH06").moments[0].action = "The storm could kill them.";
  const { warnings } = validate(c);
  assert.ok(has(warnings, /action names "Mara"/));
  assert.ok(has(warnings, /tags: TEO is \d+ words/));
  assert.ok(has(warnings, /SH04: \d+ spoken words in 2 s/));
  assert.ok(has(warnings, /bible beat B05 is in no shot/));
  assert.ok(has(warnings, /SH06: uses "kill"/));
});

test("CLI writes prompts, manifest and shots.md; writes nothing on an error", () => {
  const dir = mkdtempSync(join(tmpdir(), "shot-prompts-"));
  cpSync(EXAMPLE, dir, { recursive: true });
  const ok = spawnSync(process.execPath, [SCRIPT, dir], { encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  for (const f of ["prompts/SH01.frame.txt", "prompts/SH08.video.txt", "manifest.json", "shots.md"]) assert.ok(existsSync(join(dir, "shots", f)), f);
  assert.match(ok.stdout, /Reference sheets not made yet/);

  const bad = mkdtempSync(join(tmpdir(), "shot-prompts-"));
  cpSync(EXAMPLE, bad, { recursive: true });
  const s = JSON.parse(readFileSync(join(bad, "shots", "shots.json"), "utf8"));
  s.engine.speech = "loud";
  writeFileSync(join(bad, "shots", "shots.json"), JSON.stringify(s));
  const r = spawnSync(process.execPath, [SCRIPT, bad], { encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /engine.speech must be one of/);
  assert.ok(!existsSync(join(bad, "shots", "manifest.json")));
});
