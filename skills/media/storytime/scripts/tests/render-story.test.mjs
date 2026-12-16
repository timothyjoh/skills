import { test } from "node:test";
import assert from "node:assert/strict";
import { settings, seedFor, jobsFor, layout, overlap, GAPS, isShort, inworldText, extraWords } from "../render-story.mjs";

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
  assert.equal(by.L0020.ref, "/v/narrator/warm.wav");
  assert.equal(by.L0030.ref, "/v/rosa/sad.wav");
  assert.equal(by.L0050.ref, "/v/rosa/neutral.wav");
  assert.equal(by.L0050.emotion, "neutral");
  assert.equal(by.L0030.out, "/a/lines/L0030.wav");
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
  const { join } = await import("node:path");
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
  const run = (env) => spawnSync(process.execPath, [new URL("../render-story.mjs", import.meta.url).pathname, dir, "--fallback-voice", "default", "--cpu"],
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
  const { join } = await import("node:path");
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
  const r = spawnSync(process.execPath, [new URL("../render-story.mjs", import.meta.url).pathname, dir, "--cpu"],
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
