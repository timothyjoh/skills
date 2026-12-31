import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { check, readers, retime, script, voices } from "../check-story.mjs";

const FACTS = `| Id | Fact, as it may be said | Source | Sure | Who disagrees | What can show it |
|---|---|---|---|---|---|
| F1 | The bridge opened in 1930 | https://example.org/a | certain | | photo |
| F2 | 12 or 20 people crossed | https://example.org/b | disputed | the county | nothing |
`;
const STORY = `# The Bridge

| Chapter | From, to | Link | Who wants what | Attempt and result | Price | Mood | Next question | Background lands in | Facts |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 0:00 to 0:30 | | Ada wants to cross | She walks out | Her coat | +1 | Will it hold? | the gate | F1, F2 |

| Reveal | Viewer believes before | Who planted that | Hint, and where | What it changes |
|---|---|---|---|---|
| It was never tested | it is safe | the poster | the dry paint at 0:05 | everything |

| Person | We start to care | Last seen | Closing line |
|---|---|---|---|
| Ada Moss | 0:00 | 0:30 | "She kept the ticket." |

## Chapter 1: The gate

| Time | Link | Hear | See | Sound | Still open | Facts | Picture |
|---|---|---|---|---|---|---|---|
| 0:00 to 0:10 | | In 1930 the bridge opened, and Ada was first in line. | Ada at a gate | wind | who is she | F1 | rebuilt: paper figures |
| 0:10 to 0:18 | but | Nothing | wet paint | a creak | will it hold | - | rebuilt: paper figures |
| 0:18 to 0:30 | so | Some say twelve people crossed that day, others twenty.<br>Ada (archive): "I kept the ticket." | a ticket | | | F2 | document |
`;
const make = (story = STORY, facts = FACTS) => { const d = mkdtempSync(join(tmpdir(), "docstory-")); writeFileSync(join(d, "story.md"), story); writeFileSync(join(d, "facts.md"), facts); return d; };

test("a sound story passes", () => { const r = check(make()); assert.deepEqual(r.errors, []); assert.deepEqual(r.warnings, []); });
test("faults are found", () => {
  const errors = (s, f) => check(make(s, f)).errors.join("\n"), warnings = (s, f) => check(make(s, f)).warnings.join("\n");
  assert.match(errors(STORY.replace("| F2 | document", "| F9 | document")), /F9 is not in facts/);
  assert.match(errors(STORY.replace("0:18 to 0:30", "0:20 to 0:30")), /starts at 0:20, but the row before ends at 0:18/);
  assert.match(errors(STORY.replace("rebuilt: paper figures", "rebuilt")), /without its mark/);
  assert.match(errors(STORY.replace('| "She kept the ticket." |', "| |")), /Ada Moss has no closing line/);
  assert.match(errors(STORY.replace("the dry paint at 0:05", "")), /reveal without a hint/);
  assert.match(errors(STORY, FACTS.replace("https://example.org/a", "")), /F1 has no source/);
  assert.match(errors(STORY.replace("F1 | rebuilt", " | rebuilt")), /no fact id/);
  assert.match(errors(STORY.replace("| a ticket |", "| a | ticket |")), /9 cells/);
  assert.match(warnings(STORY.replace("Some say twelve people crossed that day, others twenty.", "Twelve people crossed that day.")), /F2 is disputed, and no doubt is heard/);
  assert.match(warnings(STORY.replace("| but |", "| and then |")), /list item/);
});
test("a plan is checked before any scene exists", () => {
  const plan = STORY.slice(0, STORY.indexOf("## Chapter 1")), r = check(make(plan), true);
  assert.deepEqual([r.errors, r.warnings], [[], []]); assert.match(r.info.join("\n"), /planned length: 0:30/); assert.match(r.info.join("\n"), /F2 \(disputed\)/);
  assert.match(check(make(plan)).errors.join("\n"), /use --plan/);
  const two = plan.replace("| F1, F2 |\n", "| F1, F2 |\n| 2 | 0:35 to 1:00 | then | Ada wants out | She runs | - | | | | F7 |\n"), bad = check(make(two), true);
  assert.match(bad.errors.join("\n"), /starts at 0:35, but the one before ends at 0:30/); assert.match(bad.errors.join("\n"), /F7 is not in facts/);
  assert.match(bad.warnings.join("\n"), /no link/); assert.match(bad.warnings.join("\n"), /no mood/);
});
test("a film longer than its plan is reported", () => assert.match(check(make(STORY.replace("| 1 | 0:00 to 0:30 |", "| 1 | 0:00 to 0:20 |"))).warnings.join("\n"), /runs 0:30, planned were 0:20/));
test("a label is told apart from the look", () => {
  const d = make(STORY.replace("| F1 | rebuilt: paper figures |", '| F1 | rebuilt: paper figures, label "As Ada told it" |')), out = join(d, "r"); readers(d, out);
  assert.match(readFileSync(join(out, "pictures.txt"), "utf8"), /1\. Ada at a gate \[it looks like this: paper figures\] \[words on screen: As Ada told it\]/);
});
test("times are counted anew after a cut", () => {
  const d = make(STORY.replace(/\| 0:10 to 0:18 .*\n/, "")); assert.equal(retime(d), 22);
  const md = readFileSync(join(d, "story.md"), "utf8"); assert.match(md, /\| 0:10 to 0:22 \| so \|/); assert.match(md, /\| 1 \| 0:00 to 0:22 \| \|/); assert.deepEqual(check(d).errors, []);
});
test("a second script run keeps the words written by hand", () => {
  const d = make(), out = join(d, "script"), f = join(out, "chapter-1.json"); script(d, out);
  const s = JSON.parse(readFileSync(f, "utf8")); s.lines[0].say = "In nineteen thirty the bridge opened."; writeFileSync(f, JSON.stringify(s));
  assert.doesNotMatch(script(d, out).join("\n"), /in words/); assert.equal(JSON.parse(readFileSync(f, "utf8")).lines[0].say, "In nineteen thirty the bridge opened.");
});
test("voices are told apart", () => {
  assert.deepEqual(voices('Narrator: Hello: there.<br>**Sam Roe (interview):** "No."<br>Nothing').map((v) => [v.who, v.kind, v.text]), [["Narrator", "narrator", "Hello: there."], ["Sam Roe", "interview", "No."]]);
});
test("reader texts leave the notes out", () => {
  const d = make(), out = join(d, "readers"); readers(d, out);
  const all = readFileSync(join(out, "script.txt"), "utf8");
  assert.match(all, /it looks like this: paper figures\]/); assert.doesNotMatch(all, /who is she|F1|rebuilt|0:10/);
  assert.match(readFileSync(join(out, "cold", "chapter-1.txt"), "utf8"), /^Title of the film: The Bridge/); assert.doesNotMatch(readFileSync(join(out, "reveals.txt"), "utf8"), /dry paint/);
  assert.match(readFileSync(join(out, "order.txt"), "utf8"), /^A\. Ada wants to cross\. She walks out\. Her coat/);
});
test("the narrate script keeps the length of the chapter", () => {
  const d = make(), out = join(d, "script"), notes = script(d, out), s = JSON.parse(readFileSync(join(out, "chapter-1.json"), "utf8"));
  assert.equal(s.lines.length, 2); assert.equal(s.lines[0].show, "In 1930 the bridge opened, and Ada was first in line."); assert.equal(s.lines[1].show, undefined);
  assert.match(notes.join("\n"), /write "say" in words: In 1930/); assert.match(notes.join("\n"), /not in this file: Ada \(archive\), left a pause of about 2 s: I kept the ticket\./);
  const total = s.lines.reduce((a, l) => a + l.pause + l.say.split(" ").length / 3, 0); assert.ok(Math.abs(total - 30) < 1.5, String(total));
});
test("another voice gets its pause where it speaks", () => {
  const d = make(STORY.replace('others twenty.<br>Ada (archive): "I kept the ticket."', 'others twenty.<br>Ada (archive): "I kept the ticket in a drawer."<br>She did.')), out = join(d, "script"); script(d, out);
  const l = JSON.parse(readFileSync(join(out, "chapter-1.json"), "utf8")).lines;
  assert.deepEqual(l.map((x) => x.say.split(" ")[0]), ["In", "Some", "She"]); assert.ok(l[1].pause > 2 && l[1].pause < 3.5, String(l[1].pause));
});
test("the command line reports with its exit code", () => {
  const cli = new URL("../check-story.mjs", import.meta.url).pathname;
  assert.match(execFileSync("node", [cli, make()], { encoding: "utf8" }), /OK, 0 warnings/);
  assert.equal(spawnSync("node", [cli, make(STORY.replace("| F2 | doc", "| F9 | doc"))]).status, 1);
  assert.equal(spawnSync("node", [cli]).status, 2);
});
