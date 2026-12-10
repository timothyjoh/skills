import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { validate, constantsText, playbookText, storyCharacters, treatmentText, worldText } from "../build-bible.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(HERE, "..", "build-bible.mjs");
const EXAMPLE = join(HERE, "..", "..", "references", "example-bible.json");
const bible = () => JSON.parse(readFileSync(EXAMPLE, "utf8"));
const has = (list, re) => list.some((m) => re.test(m));

test("the worked example has no errors and no warnings", () => {
  const { errors, warnings } = validate(bible());
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, []);
});

test("main characters need want, fear and contradiction; minor ones need a job", () => {
  const b = bible();
  delete b.characters[0].fear;
  delete b.characters[2].job;
  const { errors } = validate(b);
  assert.ok(has(errors, /MARA: "fear" is required/));
  assert.ok(has(errors, /PIP: "job" is required/));
});

test("photo casting needs a photo and a consent note", () => {
  const b = bible();
  b.characters[0].casting = { method: "photo" };
  const { errors } = validate(b);
  assert.ok(has(errors, /casting.photo is required/));
  assert.ok(has(errors, /casting.consent/));
});

test("palette needs 2 to 5 valid hex colours", () => {
  const b = bible();
  b.world.palette = [{ name: "Grey", hex: "grey", role: "all" }];
  const { errors } = validate(b);
  assert.ok(has(errors, /needs 2 to 5 colours/));
  assert.ok(has(errors, /hex must look like/));
});

test("an influence named in a prompt field is a warning", () => {
  const b = bible();
  b.world.light = "Cold light like a Wyeth painting.";
  const { warnings } = validate(b);
  assert.ok(has(warnings, /world.light: names the influence "Wyeth"/));
});

test("violent words and readable text in a still are warnings", () => {
  const b = bible();
  b.story.beats[4].still = "The storm could kill them all; a sign reads \"DANGER\".";
  const { warnings } = validate(b);
  assert.ok(has(warnings, /B05: still uses "kill"/));
  assert.ok(has(warnings, /B05: still asks for readable text/));
});

test("placeholder text is a warning", () => {
  const b = bible();
  b.characters[0].locked[2] = "TODO a third detail";
  b.story.beats[1].still = "Mara does <something> by the stove.";
  const { warnings } = validate(b);
  assert.ok(has(warnings, /characters\[0\]\.locked\[2\]: .* looks unfinished/));
  assert.ok(has(warnings, /story\.beats\[1\]\.still: .* looks unfinished/));
});

test("bare left or right is a warning", () => {
  const b = bible();
  b.characters[1].locked.push("A scar on his left cheek");
  const { warnings } = validate(b);
  assert.ok(has(warnings, /bare left or right/));
});

test("beat ids rise and key-line speakers exist", () => {
  const b = bible();
  b.story.beats[2].id = "B01";
  b.story.beats[3].key_lines = [{ speaker: "NOBODY", text: "Hello there." }];
  const { errors } = validate(b);
  assert.ok(has(errors, /duplicate id/));
  assert.ok(has(errors, /speaker NOBODY is not a character id/));
});

test("too many beats for the running time is a warning", () => {
  const b = bible();
  b.runtime_seconds = 30;
  const { warnings } = validate(b);
  assert.ok(has(warnings, /under 5 s a beat cannot land/));
});

test("generated text: world rules, constants, playbook, treatment", () => {
  const b = bible();
  assert.equal(worldText(b).split("\n\n").length, 6);
  const c = constantsText(b);
  assert.match(c, /^Mara: same woman/m);
  assert.match(c, /^World: /m);
  assert.match(c, /^Sound: /m);
  const p = playbookText(b);
  assert.match(p, /Mara, Teo and Pip is generated from their master reference sheet/);
  assert.match(p, /Video engine: decide later\./);
  assert.equal((p.match(/never a puppy/g) || []).length, 1);
  const t = treatmentText(b);
  assert.match(t, /Teo Marsh says, "It runs itself\./);
  assert.match(t, /## Storyboard stills/);
});

test("story characters match the screenplay format", () => {
  const sc = storyCharacters(bible());
  assert.equal(sc[0].id, "MARA");
  assert.deepEqual(sc[0].facts[0], { text: "About 30", invented: true });
  assert.equal(sc[0].outfits[0].id, "default");
  assert.equal(sc[0].want, undefined);
});

test("CLI writes the six files, and writes nothing on an error", () => {
  const dir = mkdtempSync(join(tmpdir(), "film-bible-"));
  writeFileSync(join(dir, "bible.json"), JSON.stringify(bible()));
  const ok = spawnSync(process.execPath, [SCRIPT, join(dir, "bible.json")], { encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  for (const f of ["bible.md", "world.txt", "constants.txt", "playbook.txt", "treatment.md", "story-characters.json"]) assert.ok(existsSync(join(dir, f)), f);

  const bad = mkdtempSync(join(tmpdir(), "film-bible-"));
  const b = bible();
  delete b.world.camera;
  writeFileSync(join(bad, "bible.json"), JSON.stringify(b));
  const r = spawnSync(process.execPath, [SCRIPT, join(bad, "bible.json")], { encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /world: "camera" is required/);
  assert.ok(!existsSync(join(bad, "bible.md")));
});
