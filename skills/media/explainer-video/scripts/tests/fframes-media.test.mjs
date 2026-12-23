import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { toFframesCaptions } from "../fframes-media.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "..", "fframes-media.mjs");

function assertValid({ cues }) {
  let prevStart = -1;
  for (const cue of cues) {
    assert.ok(cue.end > cue.start, "cue has a positive duration");
    assert.ok(cue.start >= prevStart, "cues ordered by start");
    prevStart = cue.start;
    assert.deepEqual(Object.keys(cue).sort(), ["end", "start", "words"]);
    let prevEnd = cue.start;
    for (const w of cue.words) {
      assert.deepEqual(Object.keys(w).sort(), ["end", "start", "text"]);
      assert.ok(w.start >= prevEnd, `word "${w.text}" does not overlap the one before`);
      assert.ok(w.end > w.start, `word "${w.text}" has a duration`);
      assert.ok(w.end <= cue.end, `word "${w.text}" ends inside its cue`);
      prevEnd = w.end;
    }
  }
}

test("renames tokens to words and keeps narrate's times", () => {
  const out = toFframesCaptions([
    { start: 0, end: 1.2, tokens: [{ text: "Most", start: 0, end: 0.3 }, { text: "demos", start: 0.3, end: 0.8 }] },
  ]);
  assert.deepEqual(out, { cues: [{ start: 0, end: 1.2, words: [{ text: "Most", start: 0, end: 0.3 }, { text: "demos", start: 0.3, end: 0.8 }] }] });
});

test("divides a heard word shared by several shown tokens", () => {
  // say "twelve percent", show "12 %" over one heard word: narrate gives both tokens one span.
  const out = toFframesCaptions([
    { start: 1, end: 1.9, tokens: [{ text: "12", start: 1, end: 1.6 }, { text: "%", start: 1, end: 1.6 }] },
  ]);
  assert.deepEqual(out.cues[0].words, [{ text: "12", start: 1, end: 1.3 }, { text: "%", start: 1.3, end: 1.6 }]);
  assertValid(out);
});

test("widens a cue cut short by the next page and keeps words apart across pages", () => {
  const out = toFframesCaptions([
    { start: 0, end: 0.5, tokens: [{ text: "Yes,", start: 0, end: 0.7 }] },
    { start: 0.5, end: 1.4, tokens: [{ text: "really", start: 0.5, end: 1.0 }] },
  ]);
  assert.equal(out.cues[0].end, 0.7);
  assert.equal(out.cues[1].words[0].start, 0.7);
  assertValid(out);
});

test("CLI writes narration.captions.json and copies the voice", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "fframes-media-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const narration = join(dir, "narration");
  mkdirSync(narration);
  writeFileSync(join(narration, "captions.json"), JSON.stringify([{ start: 0, end: 1, tokens: [{ text: "Hi", start: 0, end: 0.4 }] }]));
  writeFileSync(join(narration, "narration.wav"), "RIFF");
  const media = join(dir, "video", "media");
  const r = spawnSync(process.execPath, [script, "--narration", narration, "--media", media], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const track = JSON.parse(readFileSync(join(media, "narration.captions.json"), "utf8"));
  assertValid(track);
  assert.equal(readFileSync(join(media, "narration.wav"), "utf8"), "RIFF");
  assert.equal(existsSync(join(media, "captions.json")), false);
});

test("CLI fails with a clear message when narrate has not run", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "fframes-media-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const r = spawnSync(process.execPath, [script, "--narration", dir, "--media", join(dir, "media")], { encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /run narrate first/);
});
