import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { settings, seedFor, jobsFor, layout, overlap, GAPS, isShort, inworldText, extraWords, isCurrent, settle, enginesUsed, staysOnChatterbox } from "../render-story.mjs";

const TOOL = fileURLToPath(new URL("../render-story.mjs", import.meta.url));
const story = () => ({
  characters: [{ id: "NARRATOR", slug: "narrator" }, { id: "ROSA", slug: "rosa" }],
  scenes: [
    { id: "S01", lines: [
      { id: "L0010", kind: "visual", text: "Rosa counts coins." },
      { id: "L0020", kind: "narration", speaker: "NARRATOR", text: "One dollar.", emotion: "warm" },
      { id: "L0030", kind: "dialogue", speaker: "ROSA", text: "Not enough.", emotion: "sad", intensity: "heightened" },
      { id: "L0040", kind: "visual", text: "Rosa at the window." },
      { id: "L0050", kind: "dialogue", speaker: "ROSA", text: "Theo!", emotion: "angry", pause: 2 },
    ] },
    { id: "S02", lines: [
      { id: "L0060", kind: "visual", text: "The street." },
      { id: "L0070", kind: "narration", speaker: "NARRATOR", text: "Later.", exaggeration: 0.9 },
    ] },
  ],
});
const kits = {
  NARRATOR: { dir: "/v/narrator", references: { neutral: { file: "neutral.wav" }, warm: { file: "warm.wav" } } },
  ROSA: { dir: "/v/rosa", references: { neutral: { file: "neutral.wav" }, sad: { file: "sad.wav" } } },
};

test("intensity sets exaggeration and cfg; an explicit exaggeration wins", () => {
  assert.deepEqual(settings({}), { emotion: "neutral", exaggeration: 0.5, cfg_weight: 0.5 });
  assert.deepEqual(settings({ emotion: "sad", intensity: "intense" }), { emotion: "sad", exaggeration: 1.0, cfg_weight: 0.3 });
  assert.equal(settings({ intensity: "calm", exaggeration: 0.8 }).cfg_weight, 0.3);
});

test("jobs pick the reference by emotion and fall back to neutral", () => {
  const { jobs, missing } = jobsFor(story(), kits, { audioDir: "/a" });
  assert.deepEqual(missing, []);
  const by = Object.fromEntries(jobs.map((j) => [j.id, j]));
  assert.equal(by.L0020.ref, join("/v/narrator", "warm.wav"));
  assert.equal(by.L0030.ref, join("/v/rosa", "sad.wav"));
  assert.equal(by.L0050.ref, join("/v/rosa", "neutral.wav"));
  assert.equal(by.L0050.emotion, "neutral");
  assert.equal(by.L0030.out, join("/a", "lines", "L0030.wav"));
  assert.equal(jobs.length, 4);
});

test("a redo changes the seed and so the hash", () => {
  const a = jobsFor(story(), kits, { audioDir: "/a" }).jobs.find((j) => j.id === "L0030");
  const b = jobsFor(story(), kits, { audioDir: "/a", takes: { L0030: 1 } }).jobs.find((j) => j.id === "L0030");
  assert.equal(a.seed, seedFor("L0030"));
  assert.notEqual(a.seed, b.seed);
  assert.notEqual(a.hash, b.hash);
});

test("missing kits are reported unless a fallback is given", () => {
  assert.deepEqual(jobsFor(story(), { NARRATOR: kits.NARRATOR }, { audioDir: "/a" }).missing, ["ROSA"]);
  const { jobs } = jobsFor(story(), { NARRATOR: kits.NARRATOR }, { audioDir: "/a", fallback: "default" });
  assert.equal(jobs.find((j) => j.id === "L0030").ref, undefined);
});

test("layout spaces lines by speaker and scene, honours pause, and times panels", () => {
  const d = { L0020: 1, L0030: 2, L0050: 1, L0070: 1 };
  const t = layout(story(), { id: "C01", first_line: "L0010", last_line: "L0070" }, d);
  const at = Object.fromEntries(t.lines.map((l) => [l.id, l.start]));
  assert.equal(at.L0020, GAPS.lead);
  assert.equal(at.L0030, GAPS.lead + 1 + GAPS.newSpeaker);
  assert.equal(at.L0050, at.L0030 + 2 + GAPS.sameSpeaker);
  assert.equal(at.L0070, at.L0050 + 1 + 2, "pause overrides the scene gap");
  const v = Object.fromEntries(t.visuals.map((x) => [x.id, x.start]));
  assert.equal(v.L0010, 0);
  assert.equal(v.L0040, at.L0050);
  assert.equal(v.L0060, at.L0070);
  assert.equal(t.seconds, Math.round((at.L0070 + 1 + GAPS.tail) * 1000) / 1000);
});

test("overlap scores how much of the text was heard", () => {
  assert.equal(overlap("It is not enough.", "it is not enough"), 1);
  assert.ok(overlap("Rosa counted the coins in the jar.", "Rosa") < 0.8);
  assert.equal(overlap("Two dollars and forty cents. That was all.", "$2.40. That was all."), 1);
  assert.equal(overlap("Twenty dollars.", "$20."), 1);
});

test("a remade reference changes the hash of the lines that use it", () => {
  const a = jobsFor(story(), kits, { audioDir: "/a", stamp: () => "100:1" }).jobs.find((j) => j.id === "L0020");
  const b = jobsFor(story(), kits, { audioDir: "/a", stamp: () => "120:2" }).jobs.find((j) => j.id === "L0020");
  assert.notEqual(a.hash, b.hash);
});

test("a render stopped partway keeps the clips it finished", async () => {
  const { mkdtempSync, writeFileSync, readFileSync, existsSync, readdirSync, chmodSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { spawnSync } = await import("node:child_process");
  const dir = mkdtempSync(join(tmpdir(), "storytime-stop-"));
  writeFileSync(join(dir, "story.json"), JSON.stringify(story()));
  writeFileSync(join(dir, "chapters.json"), JSON.stringify({ chapters: [{ id: "C01", first_line: "L0010", last_line: "L0070" }] }));
  // A stand-in for tts-voice: writes the first clip, then stops as if killed.
  const tts = join(dir, "fake-tts.cjs");
  writeFileSync(tts, `#!/usr/bin/env node
const fs = require("node:fs");
const jobs = fs.readFileSync(process.argv[3], "utf8").trim().split("\\n").map((x) => JSON.parse(x));
fs.appendFileSync(${JSON.stringify(join(dir, "calls.log"))}, jobs.length + "\\n");
if (process.env.WRITE_ONE) { fs.mkdirSync(require("node:path").dirname(jobs[0].out), { recursive: true }); fs.writeFileSync(jobs[0].out, "clip"); }
process.exit(1);
`);
  chmodSync(tts, 0o755);
  const run = (env) => spawnSync(process.execPath, [TOOL, dir, "--fallback-voice", "default", "--cpu"],
    { env: { ...process.env, STORYTIME_TTS: tts, ...env }, encoding: "utf8" });
  run({ WRITE_ONE: "1" });
  const clips = readdirSync(join(dir, "audio", "lines"));
  assert.equal(clips.length, 1);
  run({});
  assert.ok(existsSync(join(dir, "audio", "lines", clips[0])), "the finished clip was deleted as changed");
  assert.deepEqual(readFileSync(join(dir, "calls.log"), "utf8").trim().split("\n").map(Number), [4, 3]);
});

test("lines of four words or fewer are short", () => {
  assert.equal(isShort("Theo!"), true);
  assert.equal(isShort("Don't go."), true);
  assert.equal(isShort("Open the damn door!"), true);
  assert.equal(isShort("I counted the coins twice."), false);
  assert.equal(isShort("..."), false);
});

test("extra words count what whisper heard beyond the text", () => {
  assert.equal(extraWords("I know.", "Keen King, I know."), 2);
  assert.equal(extraWords("What the hell?", "What the hell?"), 0);
  assert.equal(extraWords("Wait.", ""), -1);
});

test("short lines carry their mode in the hash and an Inworld route when the kit is Inworld", () => {
  const inworldKits = {
    NARRATOR: kits.NARRATOR,
    ROSA: { ...kits.ROSA, engine: "inworld", voice: "Luna", model: "inworld-tts-2",
      references: { neutral: { file: "neutral.wav", steering: null, delivery: "stable" },
        sad: { file: "sad.wav", steering: "[say sadly]", delivery: "balanced" } } },
  };
  const stamp = () => "";
  const auto = Object.fromEntries(jobsFor(story(), inworldKits, { audioDir: "/a", stamp }).jobs.map((j) => [j.id, j]));
  assert.equal(auto.L0030.short, "auto");
  assert.deepEqual(auto.L0030.inworld, { voice: "Luna", model: "inworld-tts-2", steering: "[say sadly]", delivery: "balanced" });
  assert.equal(inworldText(auto.L0030), "[say sadly] Not enough.");
  assert.equal(auto.L0050.inworld.steering, null);
  assert.equal(auto.L0020.inworld, undefined, "the narrator kit is not from Inworld");
  const iw = Object.fromEntries(jobsFor(story(), inworldKits, { audioDir: "/a", stamp, short: "inworld" }).jobs.map((j) => [j.id, j]));
  assert.equal(iw.L0030.short, "inworld");
  assert.equal(iw.L0020.short, "auto", "no Inworld voice to fall back on");
  assert.notEqual(iw.L0030.hash, auto.L0030.hash);
});

test("a short line with no clean carrier cut goes to the cast Inworld voice", async () => {
  const { mkdtempSync, mkdirSync, writeFileSync, readFileSync, chmodSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { spawnSync } = await import("node:child_process");
  const dir = mkdtempSync(join(tmpdir(), "storytime-short-"));
  const st = { characters: [{ id: "ROSA", slug: "rosa" }], scenes: [{ id: "S01", lines: [
    { id: "L0010", kind: "dialogue", speaker: "ROSA", text: "Theo!", emotion: "sad" },
    { id: "L0020", kind: "dialogue", speaker: "ROSA", text: "I counted the coins three times.", emotion: "sad" },
  ] }] };
  writeFileSync(join(dir, "story.json"), JSON.stringify(st));
  writeFileSync(join(dir, "chapters.json"), JSON.stringify({ chapters: [{ id: "C01", first_line: "L0010", last_line: "L0020" }] }));
  mkdirSync(join(dir, "voices", "rosa"), { recursive: true });
  writeFileSync(join(dir, "voices", "rosa", "sad.wav"), "ref");
  writeFileSync(join(dir, "voices", "rosa", "voice-kit.json"), JSON.stringify({ engine: "inworld", voice: "Luna", model: "inworld-tts-2",
    references: { neutral: { file: "sad.wav" }, sad: { file: "sad.wav", steering: "[say sadly]", delivery: "balanced" } } }));
  const tone = (out, lead) => `require("node:child_process").spawnSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", "sine=f=440:d=0.4",
    "-af", "adelay=${lead}|${lead},apad=pad_dur=0.5", "-ar", "24000", "-ac", "1", ${out}]);`;
  // tts-voice stand-in: renders the long line, reports the carrier cut failing on the short one.
  const tts = join(dir, "fake-tts.cjs");
  writeFileSync(tts, `#!/usr/bin/env node
const fs = require("node:fs");
for (const j of fs.readFileSync(process.argv[3], "utf8").trim().split("\\n").map((x) => JSON.parse(x))) {
  if (j.text === "Theo!") { console.log(JSON.stringify({ out: j.out, status: "error", error: "RuntimeError: short line: no pause before 'Theo!' in 3 carrier takes" })); continue; }
  fs.mkdirSync(require("node:path").dirname(j.out), { recursive: true });
  ${tone("j.out", 0)}
  console.log(JSON.stringify({ out: j.out, status: "done" }));
}
process.exit(1);
`);
  // inworld-tts stand-in: logs its arguments, writes a tone with half a second of silence each side.
  const inworld = join(dir, "fake-inworld.cjs");
  writeFileSync(inworld, `#!/usr/bin/env node
const a = process.argv.slice(2);
require("node:fs").appendFileSync(${JSON.stringify(join(dir, "inworld.log"))}, JSON.stringify(a) + "\\n");
const out = a[a.indexOf("-o") + 1];
${tone("out", 500)}
`);
  chmodSync(tts, 0o755);
  chmodSync(inworld, 0o755);
  const r = spawnSync(process.execPath, [TOOL, dir, "--cpu"],
    { env: { ...process.env, STORYTIME_TTS: tts, STORYTIME_INWORLD: inworld }, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const calls = readFileSync(join(dir, "inworld.log"), "utf8").trim().split("\n").map((x) => JSON.parse(x));
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].slice(0, 5), ["[say sadly] Theo!", "--voice", "Luna", "--model", "inworld-tts-2"]);
  assert.ok(calls[0].includes("balanced"));
  const seconds = Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
    join(dir, "audio", "lines", "L0010.wav")], { encoding: "utf8" }).stdout);
  assert.ok(seconds > 0.4 && seconds < 0.6, `Inworld's silence was not trimmed: ${seconds} s`);
});

test("the hash of a Chatterbox clip is what it was before Drama 3, so old stories keep their clips", () => {
  const by = Object.fromEntries(jobsFor(story(), kits, { audioDir: "/a", stamp: () => "1:2" }).jobs.map((j) => [j.id, j]));
  // Taken from the version before engines existed. The reference's path counts, so Windows has its own.
  const before = process.platform === "win32" ? ["de5c172a9905", "974591718c10"] : ["ef5bd7b8cbc7", "4d2f7ab2b2bd"];
  assert.deepEqual([by.L0020.hash, by.L0030.hash], before);
  assert.ok(isCurrent(by.L0030, { hash: by.L0030.hash, take: 0 }));
});

test("each engine has its own hash, and only a named engine puts the other's clips out of date", () => {
  const j = jobsFor(story(), kits, { audioDir: "/a" }).jobs.find((x) => x.id === "L0030");
  assert.notEqual(j.hash, j.dramaHash);
  const drama = { hash: j.dramaHash, engine: "drama3" };
  const chatter = { hash: j.hash, engine: "chatterbox" };
  assert.deepEqual([drama, chatter].map((e) => isCurrent(j, e)), [true, true]);
  assert.deepEqual([drama, chatter].map((e) => isCurrent(j, e, "drama3")), [true, false]);
  assert.deepEqual([drama, chatter].map((e) => isCurrent(j, e, "chatterbox")), [false, true]);
  assert.equal(isCurrent(j, { hash: j.hash, engine: "drama3" }), false, "the engines' hashes are not mixed up");
  assert.equal(isCurrent(j, { pending: { chatterbox: j.hash } }), false);
});

test("a Drama 3 clip depends on the mood and the take, and not on Chatterbox's exaggeration", () => {
  const at = (change, opts) => { const s = story(); Object.assign(s.scenes[0].lines[2], change); return jobsFor(s, kits, { audioDir: "/a", ...opts }).jobs.find((j) => j.id === "L0030"); };
  const a = at({});
  assert.equal(at({ intensity: "calm" }).dramaHash, a.dramaHash);
  assert.notEqual(at({ intensity: "calm" }).hash, a.hash);
  assert.notEqual(at({ emotion: "angry" }).dramaHash, at({ emotion: "afraid" }).dramaHash, "both use the neutral file, with a different cue");
  assert.notEqual(at({}, { takes: { L0030: 1 } }).dramaHash, a.dramaHash);
});

test("pending clips are settled by the engine the batch reports", () => {
  const lines = { L1: { pending: { chatterbox: "c", drama3: "d" }, take: 0 }, L2: { pending: { chatterbox: "c", drama3: "d" } }, L3: { pending: { chatterbox: "c", drama3: "d" } }, L4: { pending: { chatterbox: "c" } } };
  settle(lines, [{ out: "/a/L1.wav", status: "done", engine: "drama3" }, { out: "/a/L2.wav", status: "done" }, { out: "/a/L3.wav", status: "error", engine: "drama3" }]);
  assert.deepEqual(lines.L1, { take: 0, hash: "d", engine: "drama3" });
  assert.deepEqual(lines.L2, { hash: "c", engine: "chatterbox" }, "a tts-voice that names no engine is Chatterbox");
  assert.ok(lines.L3.pending);
  assert.deepEqual(lines.L4, { hash: "c", engine: "chatterbox" });
});

test("a speaker stays with the engine that made most of their clips", () => {
  const jobs = [["A", "1"], ["A", "2"], ["A", "3"], ["B", "4"], ["C", "5"]].map(([speaker, id]) => ({ speaker, id, ref: "r" }));
  const used = enginesUsed(jobs, (j) => j.id !== "5", { 1: {}, 2: { engine: "chatterbox" }, 3: { engine: "drama3" }, 4: { engine: "drama3" } });
  assert.deepEqual(used, { A: { chatterbox: ["1", "2"], drama3: ["3"] }, B: { drama3: ["4"] } });
  assert.deepEqual(staysOnChatterbox(used), ["A"]);
});

test("a story moves between engines only when told, and says who is voiced by two", async () => {
  const { mkdtempSync, mkdirSync, writeFileSync, readFileSync, chmodSync, existsSync, readdirSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { spawnSync } = await import("node:child_process");
  const dir = mkdtempSync(join(tmpdir(), "storytime-engine-"));
  const st = (more = []) => ({ characters: [{ id: "ROSA", slug: "rosa" }, { id: "BEN", slug: "ben" }], scenes: [{ id: "S01", lines: [
    { id: "L0010", kind: "dialogue", speaker: "ROSA", text: "I counted the coins three times.", emotion: "sad" },
    { id: "L0020", kind: "dialogue", speaker: "ROSA", text: "It is still not enough for us." },
    { id: "L0030", kind: "dialogue", speaker: "BEN", text: "Then we will find another way." }, ...more] }] });
  const save = (s, last) => {
    writeFileSync(join(dir, "story.json"), JSON.stringify(s));
    writeFileSync(join(dir, "chapters.json"), JSON.stringify({ chapters: [{ id: "C01", first_line: "L0010", last_line: last }] }));
  };
  save(st(), "L0030");
  for (const c of ["rosa", "ben"]) {
    mkdirSync(join(dir, "voices", c), { recursive: true });
    writeFileSync(join(dir, "voices", c, "neutral.wav"), "ref");
    writeFileSync(join(dir, "voices", c, "voice-kit.json"), JSON.stringify({ engine: "inworld", voice: c, references: { neutral: { file: "neutral.wav" } } }));
  }
  // tts-voice stand-in: DRAMA says whether it has Drama 3, FAIL names a line Drama 3 cannot say.
  const tts = join(dir, "fake-tts.cjs");
  writeFileSync(tts, `#!/usr/bin/env node
const fs = require("node:fs"), a = process.argv.slice(2);
if (a[0] === "--which-engine") { console.log(process.env.DRAMA ? "drama3" : "chatterbox\\ttest reason"); process.exit(0); }
fs.appendFileSync(${JSON.stringify(join(dir, "calls.log"))}, fs.readFileSync(a[1], "utf8"));
const named = a.includes("--engine") ? a[a.indexOf("--engine") + 1] : null;
for (const j of fs.readFileSync(a[1], "utf8").trim().split("\\n").map((x) => JSON.parse(x))) {
  const engine = (named || j.engine) === "chatterbox" || !process.env.DRAMA || j.out.includes(process.env.FAIL || "none") ? "chatterbox" : "drama3";
  require("node:child_process").spawnSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", "sine=f=440:d=0.2", "-ar", "24000", "-ac", "1", j.out]);
  console.log(JSON.stringify({ out: j.out, status: "done", engine }));
}
`);
  chmodSync(tts, 0o755);
  const run = (args = [], env = {}) => {
    const r = spawnSync(process.execPath, [TOOL, dir, ...args], { env: { ...process.env, STORYTIME_TTS: tts, DRAMA: "", ...env }, encoding: "utf8" });
    const lines = JSON.parse(readFileSync(join(dir, "audio", "manifest.json"), "utf8")).lines;
    return { ...r, engines: Object.values(lines).map((l) => l.engine) };
  };
  let r = run();
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /engine: Chatterbox \(test reason\)/);
  assert.deepEqual(r.engines, ["chatterbox", "chatterbox", "chatterbox"]);
  // Drama 3 is there now: nothing is rendered again, and Rosa's new line keeps her engine.
  assert.match(run([], { DRAMA: "1" }).stdout, /0 to render/);
  save(st([{ id: "L0040", kind: "dialogue", speaker: "ROSA", text: "You always say that to me." }]), "L0040");
  r = run([], { DRAMA: "1" });
  assert.match(r.stdout, /Chatterbox for ROSA, to match/);
  assert.equal(r.engines[3], "chatterbox");
  // A dry run deletes nothing, whatever it would render.
  assert.match(run(["--engine", "drama3", "--dry-run"], { DRAMA: "1" }).stdout, /4 to render/);
  assert.equal(readdirSync(join(dir, "audio", "lines")).length, 4);
  // Named but not available: an error, and the clips are still there.
  r = run(["--engine", "drama3"]);
  assert.equal(r.status, 3);
  assert.match(r.stderr, /cannot run: test reason/);
  assert.ok(existsSync(join(dir, "audio", "lines", "L0010.wav")));
  // Named and available: everything moves. One clip falls back, and the mix is reported.
  r = run(["--engine", "drama3"], { DRAMA: "1" });
  assert.deepEqual(r.engines, ["drama3", "drama3", "drama3", "drama3"]);
  r = run(["--redo", "L0020"], { DRAMA: "1", FAIL: "L0020" });
  assert.deepEqual(r.engines, ["drama3", "chatterbox", "drama3", "drama3"]);
  assert.match(r.stdout, /two engines voice ROSA: Chatterbox made L0020/);
  const first = JSON.parse(readFileSync(join(dir, "calls.log"), "utf8").split("\n")[0]);
  assert.deepEqual([first.speaker, first.emotion], ["ROSA", "sad"], "tts-voice is told the line's mood even with no reference for it");
});
