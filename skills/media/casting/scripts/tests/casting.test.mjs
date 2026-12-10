import { test } from "node:test";
import assert from "node:assert/strict";
import { actorCall, castingLine, check, findLabel, pick, pickerPage, plan, rounds } from "../casting.mjs";

const story = () => ({
  version: 1, title: "The Night Bakery",
  characters: [
    { id: "NARRATOR", name: "Narrator", slug: "narrator", role: "narrator" },
    { id: "ROSA", name: "Rosa Vance", slug: "rosa-vance", role: "main", summary: "Young baker.", facts: [{ text: "Freckled", quote: "freckled" }, { text: "About 30", invented: true }],
      outfits: [{ id: "default", text: "She wears a white apron over a blue cotton dress." }] },
    { id: "THEO", name: "Theo Vance", slug: "theo-vance", role: "supporting", outfits: [{ id: "default", text: "He wears a grey coat." }] },
    { id: "PIP", name: "Pip", slug: "pip", role: "minor", outfits: [{ id: "default", text: "He wears a cap." }] },
  ],
  scenes: [{ id: "S01", heading: "INT. BAKERY - NIGHT", cast: { ROSA: "default", THEO: "default", PIP: "default" }, lines: [
    { id: "L0010", kind: "visual", text: "Rosa counts coins." },
    { id: "L0020", kind: "narration", speaker: "NARRATOR", text: "Two dollars and forty cents. That was all.", emotion: "neutral" },
    { id: "L0030", kind: "dialogue", speaker: "ROSA", text: "It is not enough, and it never will be, not by Sunday.", emotion: "sad" },
    { id: "L0040", kind: "dialogue", speaker: "ROSA", text: "Theo, the oven is still warm.", emotion: "neutral" },
    { id: "L0050", kind: "dialogue", speaker: "THEO", text: "Then we bake one more tray.", emotion: "warm" },
  ] }],
});

const identity = (who) => `A ${who} woman of about thirty with a round freckled face, copper hair in a braid, green eyes and fair skin, a flour smudge on her own left cheek. She wears a white apron over a blue cotton dress.`;

function filled(draft) {
  const names = ["Darlene", "Marisol", "Ingrid", "Tamsin", "Odette"];
  draft.characters["rosa-vance"].actors.forEach((a, i) => { a.label = names[i]; a.identity = identity(["tall", "short", "slight", "broad", "wiry"][i]); });
  const voices = { "rosa-vance": ["Luna", "Olivia", "Sarah"], narrator: ["Desmond", "Rosalind", "Ronald"], "theo-vance": ["Mark", "Dennis", "Edward"] };
  for (const [slug, c] of Object.entries(draft.characters)) c.voices.forEach((v, i) => { v.voice = voices[slug][i]; });
  return draft;
}

test("casting line: the longest calm line that fits, else the longest that fits", () => {
  assert.equal(castingLine(story(), "ROSA").id, "L0040");
  assert.equal(castingLine(story(), "NARRATOR").id, "L0020");
  assert.equal(castingLine(story(), "PIP"), null);
});

test("plan: actors for main characters with a look, voices for every speaker", () => {
  const d = plan(story(), { characters: {} });
  assert.deepEqual(Object.keys(d.characters), ["narrator", "rosa-vance", "theo-vance"]);
  assert.equal(d.characters["rosa-vance"].actors.length, 5);
  assert.deepEqual(d.characters["rosa-vance"].voices.map((v) => v.label), ["A", "B", "C"]);
  assert.equal(d.characters.narrator.actors.length, 0);
  assert.equal(d.characters["theo-vance"].actors.length, 0, "supporting characters get actors only with --supporting");
  assert.equal(plan(story(), {}, { supporting: true }).characters["theo-vance"].actors.length, 5);
  assert.deepEqual(d.characters["rosa-vance"].facts, ["Freckled", "About 30 (invented)"]);
});

test("a re-cast round continues the voice letters and avoids taken actor labels", () => {
  const options = { characters: { "rosa-vance": { rounds: [{ round: 1, actors: [{ label: "Darlene" }], voices: [{ label: "A" }, { label: "B" }, { label: "C" }] }] } } };
  const d = plan(story(), options, { characters: ["rosa-vance"] });
  assert.deepEqual(Object.keys(d.characters), ["rosa-vance"]);
  assert.deepEqual(d.characters["rosa-vance"].voices.map((v) => v.label), ["D", "E", "F"]);
  assert.deepEqual(d.taken, ["Darlene"]);
});

test("check: labels, identities and voices", () => {
  const d = filled(plan(story(), {}));
  assert.deepEqual(check(d, story(), {}).errors, []);
  const a = d.characters["rosa-vance"].actors;
  a[1].label = "Darlene";
  a[2].label = "Rosa";
  a[3].label = "tamsin";
  a[4].identity = "Short.";
  d.characters.narrator.voices[1].voice = "Desmond";
  const { errors } = check(d, story(), { characters: { x: { rounds: [{ actors: [{ label: "Odette" }] }] } } });
  assert.ok(errors.some((e) => /Darlene: label already used/.test(e)), errors.join("\n"));
  assert.ok(errors.some((e) => /Rosa: label is a character's first name/.test(e)));
  assert.ok(errors.some((e) => /tamsin: label must be one capitalised/.test(e)));
  assert.ok(errors.some((e) => /identity block missing or too short/.test(e)));
  assert.ok(errors.some((e) => /narrator: the same Inworld voice is offered twice/.test(e)));
  a[0].identity = a[0].identity.replace("her own left", "the left");
  assert.ok(check(d, story(), {}).warnings.some((w) => /bare "left"/.test(w)));
});

test("rounds: the turnaround call with a seed per actor; the same draft reuses its round", () => {
  const d = filled(plan(story(), {}));
  const made = rounds(d, { characters: {} });
  const rosa = made.find((m) => m.slug === "rosa-vance").round;
  assert.equal(rosa.round, 1);
  assert.equal(rosa.actors[0].image, "casting/rosa-vance/r1-darlene.png");
  assert.equal(rosa.actors[0].call.tool, "generate_image");
  assert.equal(rosa.actors[0].call.args.aspect_ratio, "16:9");
  assert.match(rosa.actors[0].call.args.prompt, /^Professional character reference sheet of one original character, photorealistic\./);
  assert.match(rosa.actors[0].call.args.prompt, /front view, side profile view facing right, back view/);
  assert.ok(rosa.actors[0].call.args.prompt.includes(identity("tall")));
  assert.notEqual(rosa.actors[0].call.args.seed, rosa.actors[1].call.args.seed);
  assert.equal(rosa.voices[1].audio, "casting/rosa-vance/r1-b.mp3");
  assert.equal(rosa.voices[1].text, "Theo, the oven is still warm.");
  const options = { characters: { "rosa-vance": { rounds: [rosa] } } };
  const again = rounds(d, options).find((m) => m.slug === "rosa-vance");
  assert.equal(again.isNew, false);
  d.characters["rosa-vance"].actors[0].identity += " Extra.";
  assert.equal(rounds(d, options).find((m) => m.slug === "rosa-vance").round.round, 2);
});

test("pick finds a label in any round, keeps one chosen per kind, and stays readable by voice-kit", () => {
  const options = { characters: { "rosa-vance": { chosen: null, rounds: [
    { round: 1, actors: [{ label: "Darlene", status: "option" }], voices: [{ label: "A", voice: "Luna", engine: "inworld", model: "inworld-tts-2", status: "option" }] },
    { round: 2, actors: [{ label: "Marisol", status: "option" }], voices: [{ label: "D", voice: "Sarah", engine: "inworld", model: "inworld-tts-2", status: "option" }] },
  ] } } };
  pick(options, "rosa-vance", { actor: "darlene", voice: "D" });
  const c = options.characters["rosa-vance"];
  assert.deepEqual(c.chosen, { actor: "Darlene", actor_round: 1, voice: "D", round: 2 });
  pick(options, "rosa-vance", { actor: "Marisol" });
  assert.equal(findLabel(c, "actors", "Darlene").option.status, "option");
  assert.equal(findLabel(c, "actors", "Marisol").option.status, "chosen");
  assert.equal(c.chosen.voice, "D");
  assert.throws(() => pick(options, "rosa-vance", { voice: "Z" }), /no voice option Z/);
  pick(options, "rosa-vance", { voice: "luna" });
  assert.deepEqual([c.chosen.voice, c.chosen.round], ["A", 1], "a voice named by its Inworld ID");
});

test("the picker page shows big labels, relative paths, first names and the chosen mark", () => {
  const d = filled(plan(story(), {}));
  const options = { characters: {} };
  for (const m of rounds(d, options)) options.characters[m.slug] = { chosen: null, rounds: [m.round] };
  pick(options, "rosa-vance", { actor: "Ingrid", voice: "B" });
  const html = pickerPage(story(), options);
  assert.match(html, /<span class="label">Darlene<\/span><img loading="lazy" src="rosa-vance\/r1-darlene.png"/);
  assert.match(html, /<audio controls preload="none" src="narrator\/r1-a.mp3">/);
  assert.match(html, /data-char="Rosa" data-kind="image" data-label="Ingrid"/);
  assert.match(html, /class="card actor chosen" data-char="Rosa" data-kind="image" data-label="Ingrid"/);
  assert.match(html, /chosen: image Ingrid, voice B/);
  assert.match(html, /Line L0040: &ldquo;Theo, the oven is still warm\.&rdquo;/);
  assert.doesNotMatch(html, /\u2014/);
});

test("actorCall keeps the identity word for word", () => {
  const call = actorCall("  A man.  ", 7);
  assert.match(call.args.prompt, /every panel: A man\. Outfit identical/);
  assert.equal(call.args.seed, 7);
});
