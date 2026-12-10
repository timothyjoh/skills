import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { quoteFound, validate, toFountain, toScript, chapters, summary, voiceSettings, renumber } from "../build-screenplay.mjs";

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "..", "build-screenplay.mjs");

function story() {
  return {
    version: 1,
    title: "Test Story",
    source: { file: "source.md", kind: "fiction", author: "A. Writer" },
    adaptation: "dramatized",
    characters: [
      { id: "NARRATOR", name: "Narrator", slug: "narrator", role: "narrator", summary: "Warm." },
      { id: "ROSA", name: "Rosa Vance", slug: "rosa-vance", role: "main", summary: "Baker.",
        facts: [{ text: "Freckled", quote: "a freckled face", where: "p1" }],
        outfits: [{ id: "default", text: "She wears a brown jacket." }] },
      { id: "THEO", name: "Theo Vance", slug: "theo-vance", role: "main", summary: "Brother.",
        outfits: [{ id: "default", text: "He wears a thin overcoat." }] },
    ],
    scenes: [
      { id: "S01", heading: "INT. FLAT - DAY", summary: "Counting.", cast: { ROSA: "default" },
        lines: [
          { id: "L0010", kind: "visual", text: "Rosa counts coins." },
          { id: "L0020", kind: "narration", speaker: "NARRATOR", text: "Two dollars and forty cents.", emotion: "neutral", intensity: "normal" },
          { id: "L0030", kind: "dialogue", speaker: "ROSA", text: "It is not enough.", direction: "to herself", emotion: "sad", intensity: "heightened", origin: "adapted" },
        ] },
      { id: "S02", heading: "INT. FLAT - NIGHT", summary: "Theo comes home.", cast: { ROSA: "default", THEO: "default" },
        lines: [
          { id: "L0040", kind: "visual", text: "THEO STOPS INSIDE THE DOOR." },
          { id: "L0050", kind: "dialogue", speaker: "THEO", text: "You sold the oven?", emotion: "afraid", intensity: "intense", origin: "quote" },
        ] },
    ],
  };
}

test("a valid story has no errors", () => {
  const r = validate(story());
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
});

test("intensity maps to exaggeration and cfg; explicit exaggeration overrides", () => {
  assert.deepEqual(voiceSettings({ emotion: "sad", intensity: "heightened" }), { emotion: "sad", exaggeration: 0.7, cfg: 0.3 });
  assert.deepEqual(voiceSettings({}), { emotion: "neutral", exaggeration: 0.5, cfg: 0.5 });
  assert.deepEqual(voiceSettings({ intensity: "calm", exaggeration: 0.9 }), { emotion: "neutral", exaggeration: 0.9, cfg: 0.3 });
});

test("rejects unknown emotion, bad intensity and decreasing ids", () => {
  const s = story();
  s.scenes[0].lines[2].emotion = "melancholy";
  s.scenes[0].lines[2].intensity = "loud";
  s.scenes[1].lines[0].id = "L0015";
  const { errors } = validate(s);
  assert.ok(errors.some((e) => e.includes("emotion must be one of")));
  assert.ok(errors.some((e) => e.includes("intensity must be one of")));
  assert.ok(errors.some((e) => e.includes("must increase")));
});

test("a speaker must be in the scene cast with an outfit they own", () => {
  const s = story();
  delete s.scenes[1].cast.THEO;
  s.scenes[0].cast.ROSA = "ballgown";
  const { errors } = validate(s);
  assert.ok(errors.some((e) => e.includes("THEO speaks but is not in the scene cast")));
  assert.ok(errors.some((e) => e.includes('outfit "ballgown"')));
});

test("a voice with no outfits speaks without a cast entry", () => {
  const s = story();
  s.characters.push({ id: "SHIP", name: "Ship Computer", slug: "ship-computer", role: "supporting", summary: "Flat machine voice." });
  s.scenes[0].lines.push({ id: "L0035", kind: "dialogue", speaker: "SHIP", text: "Hull breach on deck two.", emotion: "neutral", intensity: "normal", origin: "invented" });
  assert.deepEqual(validate(s).errors, []);
});

test("real people may only speak quotes", () => {
  const s = story();
  s.characters[1].real_person = true;
  const { errors } = validate(s);
  assert.ok(errors.some((e) => e.includes("real person")));
});

test("narration needs the narrator and dialogue must not use the narrator", () => {
  const s = story();
  s.scenes[0].lines[1].speaker = "ROSA";
  s.scenes[0].lines[2].speaker = "NARRATOR";
  const { errors } = validate(s);
  assert.ok(errors.some((e) => e.includes("narration must be spoken by the narrator")));
  assert.ok(errors.some((e) => e.includes("narrator speaks narration lines")));
});

test("long lines warn at 250 and fail at 400 characters; bad headings fail", () => {
  const s = story();
  s.scenes[0].lines[1].text = "word ".repeat(60);
  s.scenes[1].lines[1].text = "word ".repeat(90);
  s.scenes[1].heading = "The flat at night";
  const { errors, warnings } = validate(s);
  assert.ok(warnings.some((w) => w.includes("consider splitting")));
  assert.ok(errors.some((e) => e.includes("split it")));
  assert.ok(errors.some((e) => e.includes("INT. PLACE - TIME")));
});

test("fountain: V.O. narration, cues, parentheticals, notes, forced action", () => {
  const f = toFountain(story());
  assert.match(f, /^Title: Test Story/);
  assert.match(f, /NARRATOR \(V\.O\.\)\nTwo dollars and forty cents\. \[\[L0020 neutral normal\]\]/);
  assert.match(f, /ROSA VANCE\n\(to herself\)\nIt is not enough\. \[\[L0030 sad heightened\]\]/);
  assert.match(f, /!THEO STOPS INSIDE THE DOOR\./);
  assert.match(f, /INT\. FLAT - NIGHT/);
});

test("script: spoken lines only, tags carry emotion and exaggeration", () => {
  const sc = toScript(story());
  assert.match(sc, /\[ROSA\|sad\|0\.7\] It is not enough\./);
  assert.match(sc, /\[THEO\|afraid\|1\] You sold the oven\?/);
  assert.doesNotMatch(sc, /counts coins/);
  assert.match(toScript(story(), { plainTags: true }), /\[ROSA\] It is not enough\./);
});

test("chapters never split a scene and group near the target", () => {
  const s = story();
  const filler = (id, n) => ({ id, heading: "INT. FLAT - DAY", summary: "x", cast: {}, lines: [
    { id: `L${n}`, kind: "narration", speaker: "NARRATOR", text: "word ".repeat(150).trim() }] });
  s.scenes = [filler("S01", "0010"), filler("S02", "0020"), filler("S03", "0030"), filler("S04", "0040"), filler("S05", "0050"), filler("S06", "0060"), filler("S07", "0070")];
  const { chapters: ch } = chapters(s, 3);
  assert.equal(ch.flatMap((c) => c.scenes).length, 7);
  for (const c of ch) assert.ok(c.seconds <= 3 * 60 * 1.5, `${c.id} ${c.seconds}s`);
  assert.ok(ch.at(-1).seconds >= 3 * 60 * 0.4, "a short last chapter is merged into the one before");
  assert.equal(ch[0].first_line, "L0010");
});

test("summary lists emotions per speaker", () => {
  const sm = summary(story());
  assert.deepEqual(sm.find((c) => c.id === "ROSA").emotions, ["sad"]);
  assert.equal(sm.find((c) => c.id === "NARRATOR").lines, 1);
});

test("renumber uses steps of 10", () => {
  const s = story();
  s.scenes[0].lines[0].id = "L0001";
  renumber(s);
  assert.deepEqual(s.scenes.flatMap((x) => x.lines.map((l) => l.id)), ["L0010", "L0020", "L0030", "L0040", "L0050"]);
});

test("CLI writes three files, and writes nothing on error", () => {
  const dir = mkdtempSync(join(tmpdir(), "screenplay-"));
  const file = join(dir, "story.json");
  writeFileSync(file, JSON.stringify(story()));
  const ok = spawnSync(process.execPath, [SCRIPT, file], { encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stderr);
  for (const f of ["screenplay.fountain", "story.script", "chapters.json"]) assert.ok(existsSync(join(dir, f)), f);
  assert.equal(JSON.parse(readFileSync(join(dir, "chapters.json"), "utf8")).chapters.length, 1);

  const dir2 = mkdtempSync(join(tmpdir(), "screenplay-"));
  const bad = story();
  bad.title = "";
  writeFileSync(join(dir2, "story.json"), JSON.stringify(bad));
  const fail = spawnSync(process.execPath, [SCRIPT, join(dir2, "story.json")], { encoding: "utf8" });
  assert.equal(fail.status, 1);
  assert.match(fail.stderr, /title is required/);
  assert.ok(!existsSync(join(dir2, "screenplay.fountain")));
});

test("chapter bounds include visual lines", () => {
  const { chapters: ch } = chapters(story(), 5);
  assert.equal(ch[0].first_line, "L0010");
  assert.equal(ch[0].last_line, "L0050");
});

test("warns on digits, lower-case starts, silent visuals and one-off emotions", () => {
  const s = story();
  s.scenes[0].lines[1].text = "It opened in 1958.";
  s.scenes[0].lines[2].text = "and then it was gone.";
  s.scenes[1].lines.push({ id: "L0060", kind: "visual", text: "Rosa turns away." });
  s.scenes[0].lines.push(
    { id: "L0032", kind: "dialogue", speaker: "ROSA", text: "Fine.", origin: "invented" },
    { id: "L0034", kind: "dialogue", speaker: "ROSA", text: "Fine.", origin: "invented" },
    { id: "L0036", kind: "dialogue", speaker: "ROSA", text: "Fine.", origin: "invented" });
  const { warnings } = validate(s);
  assert.ok(warnings.some((w) => w.includes("contains digits")));
  assert.ok(warnings.some((w) => w.includes("starts in lower case")));
  assert.ok(warnings.some((w) => w.includes("L0060") && w.includes("no screen time")));
  assert.ok(warnings.some((w) => w.startsWith("ROSA") && w.includes("sad on only one line")));
});

test("quote check ignores punctuation and case but not missing words", () => {
  const src = "“Say ‘Good morning!’ Theo, and let’s be glad. You don’t know what a good\u2014what a fine, warm loaf I’ve kept for you.”";
  assert.ok(quoteFound("Say Good morning, Theo, and let's be glad.", src));
  assert.ok(!quoteFound("You don't know what a fine, warm loaf I've kept for you.", src));
  assert.ok(quoteFound("I buy ovens. Show me yer kitchen.", "“I buy ovens,” said the dealer. “Show me yer kitchen.”"));
  assert.ok(quoteFound("If Theo doesn't shout before he takes a look.", "“If Theo doesn’t shout,” she said to herself, “before he takes a look.”"));
  assert.ok(quoteFound("It opened in nineteen fifty-eight and carries thirty-one thousand cars.", "It opened in 1958 and carries 31,000 cars."));
  assert.ok(quoteFound("It stays closed.", 'safe, it stays closed," Mayor Oyelaran said'));
  assert.ok(!quoteFound("I buy ovens. Show me your kitchen.", "“I buy ovens,” said the dealer. “Show me yer kitchen.”"));
  const s = story();
  const { warnings } = validate(s, "Nothing here matches.");
  assert.ok(warnings.some((w) => w.includes("L0050") && w.includes("marked quote")));
});

test("warns on three sentences and on neutral lines pushed to heightened", () => {
  const s = story();
  s.scenes[0].lines[1].text = "One. Two. Three.";
  s.scenes[0].lines[1].intensity = "heightened";
  const { warnings } = validate(s);
  assert.ok(warnings.some((w) => w.includes("L0020") && w.includes("3 sentences")));
  assert.ok(warnings.some((w) => w.includes("L0020") && w.includes("neutral at heightened")));
});

test("CLI reports running time against the source and warns outside 75-125%", () => {
  const dir = mkdtempSync(join(tmpdir(), "screenplay-"));
  writeFileSync(join(dir, "story.json"), JSON.stringify(story()));
  writeFileSync(join(dir, "source.md"), "word ".repeat(2000));
  const r = spawnSync(process.execPath, [SCRIPT, join(dir, "story.json"), "--check"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /source reads aloud in about 13\.3 min/);
  assert.match(r.stderr, /running time is \d+% of the source/);
});

test("chapters avoid a tiny last chapter by balancing breaks", () => {
  const s = story();
  const sized = (id, n, words) => ({ id, heading: "INT. FLAT - DAY", summary: "x", cast: {}, lines: [
    { id: `L${n}`, kind: "narration", speaker: "NARRATOR", text: "word ".repeat(words).trim() }] });
  // 330 s, 144 s, 328 s, 52 s at 150 wpm: greedy filling leaves a 52 s tail.
  s.scenes = [sized("S01", "0010", 825), sized("S02", "0020", 360), sized("S03", "0030", 820), sized("S04", "0040", 130)];
  const { chapters: ch } = chapters(s, 5);
  assert.deepEqual(ch.map((c) => c.scenes), [["S01", "S02"], ["S03", "S04"]]);
});

test("warns on very short lines, abbreviations and garments missing from outfits", () => {
  const s = story();
  s.scenes[0].lines[1].text = "Oh, oh!";
  s.scenes[0].lines[2].text = "Mrs. Vance sold the oven today.";
  s.scenes[0].lines[0].text = "Rosa ties on her old brown hat at the mirror.";
  const { warnings } = validate(s, null);
  assert.ok(warnings.some((w) => /only 7 characters/.test(w)), warnings.join("\n"));
  assert.ok(warnings.some((w) => /abbreviation "Mrs\."/.test(w)), warnings.join("\n"));
  assert.ok(warnings.some((w) => /shows hat, which no cast outfit/.test(w)), warnings.join("\n"));
  assert.ok(!warnings.some((w) => /shows ties/.test(w)));
  s.scenes[0].lines[2].text = "She woke at two a.m. and lit the oven.";
  assert.ok(validate(s, null).warnings.some((w) => /abbreviation "a\.m\."/.test(w)));
});
