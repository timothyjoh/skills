import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { bloodshotHome, times } from "../bloodshot-media.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "..", "bloodshot-media.mjs");
const ffmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;

test("times land on whole frames and the film is never shorter than the voice", () => {
  const out = times({ seconds: 4.01, fps: 30, beats: [{ index: 0, start: 0, show: "It cost $6." }], words: [{ text: "It", start: 0.18, beat: 0 }, { text: "six.", start: 1.21, beat: 0 }] });
  assert.equal(out.long, 4.033);
  assert.deepEqual(out.beats, [{ beat: 0, at: 0, line: "It cost $6.", words: "It 0.167, six. 1.2" }]);
});

test("the skill beside this one is the default, and EXPLAINER_BLOODSHOT replaces it", () => {
  assert.ok(existsSync(join(bloodshotHome({}), "scripts/film.mjs")));
  assert.equal(bloodshotHome({ EXPLAINER_BLOODSHOT: "/elsewhere/bloodshot" }), resolve("/elsewhere/bloodshot"));
});

const project = (t, summary) => {
  const dir = mkdtempSync(join(tmpdir(), "bloodshot-media-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const narration = join(dir, "narration");
  const film = join(dir, "film");
  mkdirSync(narration);
  mkdirSync(film);
  writeFileSync(join(film, "main.blood"), "namespace bloodshot.film\n");
  writeFileSync(join(narration, "narration.json"), JSON.stringify(summary));
  writeFileSync(join(narration, "beats.json"), JSON.stringify([{ index: 0, start: 0, end: 2, show: "It cost $6." }]));
  writeFileSync(join(narration, "words.json"), JSON.stringify([{ text: "It", start: 0.1, end: 0.4, beat: 0 }]));
  writeFileSync(join(narration, "captions.json"), JSON.stringify([{ start: 0.1, end: 1.9, tokens: [{ text: "It", start: 0.1, end: 0.4 }, { text: "$6.", start: 1, end: 1.9 }] }]));
  return { dir, narration, film };
};
const tone = (file) => assert.equal(spawnSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "sine=frequency=220:duration=2", "-ar", "48000", file]).status, 0);
const run = (args) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });

test("voice, captions and bed reach the film", { skip: !ffmpeg }, (t) => {
  const { dir, narration, film } = project(t, { seconds: 2, narration: true, timing: "voice model" });
  tone(join(narration, "narration.wav"));
  tone(join(dir, "bed.wav"));
  const r = run(["--narration", narration, "--film", film, "--bed", join(dir, "bed.wav")]);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout).written, ["media/narration.wav", "words.blood", "media/bed.wav"]);
  assert.ok(existsSync(join(film, "media/narration.wav")) && existsSync(join(film, "media/bed.wav")));
  assert.match(readFileSync(join(film, "words.blood"), "utf8"), /text: "\$\$6\."/);
});

test("a silent run needs no voice and leaves the captions alone", (t) => {
  const { narration, film } = project(t, { seconds: 2, narration: false, timing: "silent" });
  const r = run(["--narration", narration, "--film", film]);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout).written, []);
  assert.ok(!existsSync(join(film, "words.blood")));
});

test("missing pieces are named", (t) => {
  const { dir, narration, film } = project(t, { seconds: 2, narration: true, timing: "estimate" });
  assert.match(run(["--narration", narration, "--film", film]).stderr, /missing .*narration\.wav/);
  assert.match(run(["--narration", narration, "--film", dir]).stderr, /not a Bloodshot film/);
  assert.match(spawnSync(process.execPath, [script, "--narration", narration, "--film", film], { encoding: "utf8", env: { ...process.env, EXPLAINER_BLOODSHOT: dir } }).stderr, /EXPLAINER_BLOODSHOT/);
});
