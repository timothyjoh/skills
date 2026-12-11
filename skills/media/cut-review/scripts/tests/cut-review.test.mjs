import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { tc, parseTc, shotRanges, shotAt, parseSrt, tidyWords, coverage, matchLines, expectedLines } from "../prepare-cut.mjs";
import { validate, fixList, notesMarkdown, versionsMarkdown } from "../build-review.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const BUILD = join(HERE, "..", "build-review.mjs");
const EXAMPLE = join(HERE, "..", "..", "references", "example");
const read = (p) => JSON.parse(readFileSync(join(EXAMPLE, p), "utf8"));
const notes = () => read("review/v2/notes.json");
const versions = () => read("review/versions.json");
const has = (list, re) => list.some((m) => re.test(m));
const MANIFEST = { shots: ["SH01", "SH02", "SH03", "SH04", "SH05", "SH06", "SH07", "SH08"].map((id) => ({ id, seconds: 15 })) };

test("timecodes round-trip", () => {
  assert.equal(tc(0), "0:00.0");
  assert.equal(tc(72.04), "1:12.0");
  assert.equal(parseTc("1:12.0"), 72);
  assert.equal(parseTc("0:05"), 5);
  assert.equal(parseTc("1:75.0"), null);
  assert.equal(parseTc("72"), null);
});

test("shots map to detected cuts when the counts agree, else to their lengths", () => {
  const shots = [{ id: "A", seconds: 4 }, { id: "B", seconds: 4 }, { id: "C", seconds: 4 }];
  const byCuts = shotRanges(shots, [3, 7], 11);
  assert.equal(byCuts.method, "cuts");
  assert.equal(shotAt(byCuts.ranges, 3.5), "B");
  assert.equal(shotAt(byCuts.ranges, 10.9), "C");
  const byLengths = shotRanges(shots, [5], 12);
  assert.equal(byLengths.method, "lengths");
  assert.equal(shotAt(byLengths.ranges, 5), "B");
  assert.equal(shotAt(byLengths.ranges, 13), "C");
});

test("srt parses and lines match across segments", () => {
  const srt = "1\n00:00:01,000 --> 00:00:03,500\nIt runs itself.\n\n2\n00:00:03,500 --> 00:00:05,000\nThat's the whole point.\n\n3\n00:00:09,000 --> 00:00:10,000\nThen they see it.\n";
  const segs = parseSrt(srt);
  assert.equal(segs.length, 3);
  assert.equal(segs[1].start, 3.5);
  const got = matchLines([
    { id: "L1", speaker: "TEO", text: "It runs itself. That's the whole point." },
    { id: "L2", speaker: "MARA", text: "Then they'll see this." },
    { id: "L3", speaker: "MARA", text: "Bring the dog." },
  ], segs);
  assert.deepEqual(got.map((l) => l.status), ["ok", "partial", "missing"]);
  assert.equal(got[0].at, "0:01.0");
  assert.equal(coverage(["a", "b"], ["x", "a", "y", "b"]), 1);
});

test("word-level transcripts give each line its real start", () => {
  const srt = "1\n00:00:00,000 --> 00:00:00,000\n\n\n2\n00:00:00,000 --> 00:00:16,560\n then\n\n3\n00:00:16,560 --> 00:00:16,880\n they'll\n\n4\n00:00:16,880 --> 00:00:17,030\n see\n\n5\n00:00:17,030 --> 00:00:17,240\n this\n\n6\n00:00:17,240 --> 00:00:27,240\n [BLANK_AUDIO]\n";
  const words = tidyWords(parseSrt(srt));
  assert.equal(words.length, 4);
  const [line] = matchLines([{ id: "L1", speaker: "MARA", text: "Then they'll see this." }], words);
  assert.equal(line.status, "ok");
  assert.equal(line.at, "0:16.1");
  assert.equal(line.heard, "then they'll see this");
});

test("several stretched words in a row are packed in before the line's first real word", () => {
  // From a real cut: the line starts at about 5.9 s, the shot at 5.2 s.
  const srt = "1\n00:00:00,030 --> 00:00:02,340\n 40\n\n2\n00:00:02,340 --> 00:00:04,290\n years\n\n3\n00:00:04,290 --> 00:00:06,150\n of\n\n4\n00:00:06,150 --> 00:00:07,540\n nights,\n\n5\n00:00:07,540 --> 00:00:07,730\n every\n";
  const words = tidyWords(parseSrt(srt));
  assert.deepEqual(words.map((w) => Number(w.start.toFixed(2))), [5.05, 5.35, 5.65, 6.15, 7.54]);
  const [line] = matchLines([{ id: "L1", speaker: "MARA", text: "Forty years of nights. Every one." }], words);
  assert.equal(line.at, "0:05.4");
});

test("expected lines come from shots.json when there is no story.json", () => {
  const dir = mkdtempSync(join(tmpdir(), "cut-review-"));
  mkdirSync(join(dir, "shots"));
  writeFileSync(join(dir, "shots", "shots.json"), JSON.stringify({ shots: [
    { id: "SH01", moments: [{ action: "She polishes the lens." }] },
    { id: "SH02", moments: [{ action: "He bolts the lamp." }, { say: { speaker: "TEO", text: "It runs itself.", delivery: "proudly" } }] },
  ] }));
  assert.deepEqual(expectedLines(dir), [{ id: "SH02.2", speaker: "TEO", text: "It runs itself.", shot: "SH02" }]);
  assert.deepEqual(expectedLines(dir, new Set(["SH01"])), []);
});

test("the worked example has no errors and no warnings", () => {
  const { errors, warnings } = validate(notes(), versions(), MANIFEST);
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, []);
});

test("every note needs a time, what, should, fix and source", () => {
  const n = notes();
  n.notes[0].time = "24s";
  delete n.notes[1].should;
  n.notes[2].fix = "redo";
  n.notes[3].source = "me";
  const { errors } = validate(n, versions(), MANIFEST);
  assert.ok(has(errors, /notes\[0\]: time/));
  assert.ok(has(errors, /notes\[1\]: "should"/));
  assert.ok(has(errors, /notes\[2\]: fix/));
  assert.ok(has(errors, /notes\[3\]: source/));
});

test("exactly one top note, inside the cut, on a real shot", () => {
  const n = notes();
  n.notes[0].top = true;
  n.notes[1].time = "2:30.0";
  n.notes[3].shot = "SH99";
  const { errors } = validate(n, versions(), MANIFEST);
  assert.ok(has(errors, /exactly one note must have "top": true \(has 2\)/));
  assert.ok(has(errors, /after the end of the cut/));
  assert.ok(has(errors, /SH99 is not in shots\/manifest.json/));
});

test("warns on too many notes, no human notes, prompt talk and regenerating a colour fix", () => {
  const n = notes();
  n.notes = [...n.notes, { ...n.later[0] }, { ...n.later[0], time: "1:55.0" }];
  n.notes.forEach((x) => { x.source = "agent"; });
  n.notes[0].what = "The prompt forgot the white streak.";
  n.notes[3].rule = "world.colour";
  const { errors, warnings } = validate(n, versions(), MANIFEST);
  assert.deepEqual(errors, []);
  assert.ok(has(warnings, /6 notes this round/));
  assert.ok(has(warnings, /no human notes/));
  assert.ok(has(warnings, /talks about the prompt/));
  assert.ok(has(warnings, /colour problem can usually be transformed/));
});

test("warns on a character's name in a note and on extra notes for a regenerated shot", () => {
  const n = notes();
  n.notes[0].what = "Mara's hair has no white streak.";
  n.notes[1].shot = "SH02";
  const edits = validate(n, versions(), MANIFEST).warnings;
  assert.ok(!has(edits, /SH02 is regenerated/), "an edit note on the shot is separate work");
  n.notes[1].fix = "transform";
  const bible = { characters: [{ name: "Mara Venn" }, { name: "Teo Marsh" }, { name: "Pip" }] };
  const { errors, warnings } = validate(n, versions(), MANIFEST, bible);
  assert.deepEqual(errors, []);
  assert.ok(has(warnings, /notes\[0\]: "what" names Mara/));
  assert.ok(has(warnings, /SH02 is regenerated and has 1 other note/));
});

test("warns when the cut has not been watched cold and when an old version has no lesson", () => {
  const n = notes();
  n.watched_cold = false;
  const v = versions();
  delete v[0].lesson;
  const { warnings } = validate(n, v, MANIFEST);
  assert.ok(has(warnings, /no cold watch yet/));
  assert.ok(has(warnings, /v1: no lesson/));
});

test("the fix list is one prompt in time order, marks the top fix and skips leave", () => {
  const n = notes();
  n.notes.push({ time: "0:10.0", shot: "SH01", what: "x", should: "y", fix: "leave", source: "human" });
  const text = fixList(n);
  assert.match(text, /^Here is every change I want in this cut, in one list\. Fix only these and leave everything else exactly as it is\./);
  const items = text.split("\n").filter((l) => /^\d+\. /.test(l));
  assert.equal(items.length, 4);
  assert.match(items[0], /^1\. 0:24\.0, SH02\. Now: /);
  assert.match(items[2], /SH05 \(most important\)/);
  assert.ok(!text.includes("0:10.0"));
});

test("markdown escapes table pipes and lists the work by fix", () => {
  const n = notes();
  n.notes[0].what = "left | right swapped";
  const md = notesMarkdown(n);
  assert.match(md, /left \\\| right swapped/);
  assert.match(md, /Regenerate from the references: SH02, SH06/);
  assert.match(md, /Change in the edit: SH04, SH05/);
  assert.match(versionsMarkdown(versions()), /\| v2 \| 2026-12-10 \| 1:58 \|/);
});

test("the CLI writes the fix list and writes nothing on an error", () => {
  const dir = mkdtempSync(join(tmpdir(), "cut-review-"));
  cpSync(EXAMPLE, dir, { recursive: true });
  let r = spawnSync(process.execPath, [BUILD, dir, "--version", "v2"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(existsSync(join(dir, "review", "v2", "fix-list.txt")));
  assert.ok(existsSync(join(dir, "review", "versions.md")));
  const bad = notes();
  bad.notes.forEach((x) => { delete x.top; });
  writeFileSync(join(dir, "review", "v2", "notes.json"), JSON.stringify(bad));
  const before = readFileSync(join(dir, "review", "v2", "fix-list.txt"), "utf8");
  r = spawnSync(process.execPath, [BUILD, dir, "--version", "v2"], { encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /nothing written/);
  assert.equal(readFileSync(join(dir, "review", "v2", "fix-list.txt"), "utf8"), before);
});
