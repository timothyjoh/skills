import { test } from "node:test";
import assert from "node:assert/strict";
import { emotionsBySpeaker, castVoices, plan, needsCopy, mergeKit } from "../voice-kit.mjs";

const story = () => ({
  characters: [
    { id: "NARRATOR", slug: "narrator", role: "narrator" },
    { id: "ROSA", slug: "rosa", role: "main" },
    { id: "MAID", slug: "maid", role: "minor" },
  ],
  scenes: [{ id: "S01", lines: [
    { id: "L0010", kind: "visual", text: "Rosa counts coins." },
    { id: "L0020", kind: "narration", speaker: "NARRATOR", text: "One dollar.", emotion: "warm" },
    { id: "L0030", kind: "dialogue", speaker: "ROSA", text: "It is not enough.", emotion: "sad" },
    { id: "L0040", kind: "dialogue", speaker: "ROSA", text: "Theo!", emotion: "excited" },
  ] }],
});

test("every speaker gets neutral plus the emotions their lines use", () => {
  const m = emotionsBySpeaker(story());
  assert.deepEqual([...m.get("ROSA")].sort(), ["excited", "neutral", "sad"]);
  assert.deepEqual([...m.get("NARRATOR")].sort(), ["neutral", "warm"]);
});

test("cast voices come from the chosen round and label", () => {
  const options = { characters: { rosa: { chosen: { round: 2, voice: "B" }, rounds: [
    { round: 1, voices: [{ label: "B", engine: "inworld", voice: "Olivia" }] },
    { round: 2, voices: [{ label: "A", engine: "inworld", voice: "Yuki" }, { label: "B", engine: "inworld", voice: "Luna", model: "inworld-tts-2" }] },
  ] } } };
  assert.deepEqual(castVoices(options), { rosa: { engine: "inworld", voice: "Luna", model: "inworld-tts-2" } });
});

test("plan skips silent characters, lets overrides win and reports missing voices", () => {
  const { jobs, missing } = plan(story(), { cast: { rosa: { engine: "inworld", voice: "Luna" } }, overrides: { narrator: "Desmond" } });
  assert.deepEqual(missing, []);
  assert.equal(jobs.filter((j) => j.slug === "maid").length, 0);
  assert.deepEqual(jobs.filter((j) => j.slug === "rosa").map((j) => j.emotion).sort(), ["excited", "neutral", "sad"]);
  assert.equal(jobs.find((j) => j.slug === "narrator").voice, "Desmond");
  assert.deepEqual(plan(story(), {}).missing, ["narrator", "rosa"]);
});

test("a story keeps its copy unless forced, missing or recast", () => {
  const job = { slug: "rosa", emotion: "sad", voice: "Luna" };
  assert.equal(needsCopy(job, { exists: true, kit: { voice: "Luna" }, force: false }), false);
  assert.equal(needsCopy(job, { exists: false, kit: { voice: "Luna" }, force: false }), true);
  assert.equal(needsCopy(job, { exists: true, kit: { voice: "Yuki" }, force: false }), true);
  assert.equal(needsCopy(job, { exists: true, kit: null, force: false }), false);
  assert.equal(needsCopy(job, { exists: true, kit: { voice: "Luna" }, force: true }), true);
});

test("a partial run keeps the kit's other references; a new voice drops them", () => {
  const old = { voice: "Luna", references: { neutral: { file: "neutral.wav" }, sad: { file: "sad.wav" }, warm: { file: "warm.wav", steering: "old" } } };
  const run = { voice: "Luna", references: { warm: { file: "warm.wav", steering: "new" } } };
  const { kit, dropped } = mergeKit(old, run);
  assert.deepEqual(Object.keys(kit.references).sort(), ["neutral", "sad", "warm"]);
  assert.equal(kit.references.warm.steering, "new");
  assert.deepEqual(dropped, []);
  const other = mergeKit(old, { voice: "Yuki", references: { warm: { file: "warm.wav" } } });
  assert.deepEqual(Object.keys(other.kit.references), ["warm"]);
  assert.deepEqual(other.dropped.sort(), ["neutral", "sad"]);
});
