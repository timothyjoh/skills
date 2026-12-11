import { test } from "node:test";
import assert from "node:assert/strict";
import { initIdentities, inShot, panelCall, visualLines, gaps, setting, STYLES } from "../story-panels.mjs";

const story = () => ({
  characters: [
    { id: "NARRATOR", slug: "narrator", name: "Narrator", role: "narrator" },
    { id: "ROSA", slug: "rosa", name: "Rosa Vance", role: "main", facts: [{ text: "Long red hair in a braid to her waist" }, { text: "Hazel eyes" }],
      outfits: [{ id: "home", text: "She wears a blue dress." }, { id: "cropped", text: "She wears a blue dress, her hair cut short.", changes_head: true }] },
    { id: "THEO", slug: "theo", name: "Theo Vance", role: "main", facts: [{ text: "Thin" }], outfits: [{ id: "coat", text: "He wears a gray overcoat." }] },
  ],
  scenes: [
    { id: "S01", heading: "INT. VANCE BAKERY - DAY", cast: { ROSA: "home" }, lines: [
      { id: "L0010", kind: "visual", text: "ROSA counts coins at the table." },
      { id: "L0020", kind: "narration", speaker: "NARRATOR", text: "One dollar." },
      { id: "L0030", kind: "visual", text: "A floury counter and a brass till." },
    ] },
    { id: "S02", heading: "INT. VANCE BAKERY - NIGHT", cast: { ROSA: "cropped", THEO: "coat" }, lines: [
      { id: "L0040", kind: "visual", text: "Theo stops inside the door and stares at ROSA." },
    ] },
  ],
});

test("identities come from facts, with a hair-free base for a look that changes the head", () => {
  const kit = initIdentities(story());
  assert.deepEqual(Object.keys(kit.characters), ["ROSA", "THEO"]);
  assert.match(kit.characters.ROSA.base, /Long red hair/);
  assert.doesNotMatch(kit.characters.ROSA.bases.cropped, /hair/);
  assert.equal(kit.settings.S01, "indoors, vance bakery, day");
});

test("a character file's identity block wins, without its outfit sentence", () => {
  const file = "# Rosa\nSeed: 4242\n## Identity block\n\n```text\nA young woman with hazel eyes. She wears a blue dress.\n```\n";
  const kit = initIdentities(story(), (slug) => (slug === "rosa" ? file : null));
  assert.equal(kit.characters.ROSA.base, "A young woman with hazel eyes.");
  assert.equal(kit.characters.ROSA.seed, 4242);
});

test("characters in shot are matched by ID or name word", () => {
  const s = story();
  const kit = initIdentities(s);
  assert.deepEqual(inShot(s.scenes[0].lines[0], s.scenes[0], kit), ["ROSA"]);
  assert.deepEqual(inShot(s.scenes[0].lines[2], s.scenes[0], kit), []);
  assert.deepEqual(inShot(s.scenes[1].lines[0], s.scenes[1], kit).sort(), ["ROSA", "THEO"]);
  assert.deepEqual(inShot({ text: "A card reading Mr. Theodore Pell Vance." }, s.scenes[1], kit), [], "a shared surname names nobody");
  const guards = { characters: { GUARD_SERGEANT: { name: "Guard Sergeant" }, GUARD_CAPTAIN: { name: "Guard Captain" } } };
  const gate = { cast: { GUARD_SERGEANT: "default", GUARD_CAPTAIN: "default" } };
  assert.deepEqual(inShot({ text: "A guard waves a lantern." }, gate, guards), [], "a shared first name names nobody");
  assert.deepEqual(inShot({ text: "The captain pulls a lever." }, gate, guards), ["GUARD_CAPTAIN"]);
  assert.deepEqual(inShot({ text: "GUARD_SERGEANT ducks." }, gate, guards), ["GUARD_SERGEANT"], "an ID with an underscore names its character");
});

test("one character: generate_image with style, setting, names and the scene outfit", () => {
  const s = story();
  const kit = initIdentities(s);
  const { call } = panelCall(s, s.scenes[0], s.scenes[0].lines[0], kit, "comic");
  assert.equal(call.tool, "generate_image");
  assert.equal(call.args.seed, kit.characters.ROSA.seed);
  assert.match(call.args.prompt, /^Bold American comic art illustration\. Indoors, vance bakery, day\. Only Rosa Vance in the picture, drawn once\. Rosa Vance counts coins/);
  assert.match(call.args.prompt, /She wears a blue dress\./);
  assert.match(call.args.prompt, /no caption boxes/);
  const empty = panelCall(s, s.scenes[0], s.scenes[0].lines[2], kit, "comic").call;
  assert.match(empty.args.prompt, /no signs with writing/);
  const sign = panelCall(s, s.scenes[0], { id: "L0035", text: "A sign reads Fresh Bread." }, kit, "comic").call;
  assert.doesNotMatch(sign.args.prompt, /no signs with writing/);
  assert.match(empty.args.prompt, /No people in the picture\./);
  assert.throws(() => panelCall(s, s.scenes[0], s.scenes[0].lines[0], kit, "pastel"), /unknown style/);
});

test("a character file's Outfits list gives each look its text, and a changes-head look its own base", () => {
  const file = "# Rosa\nSeed: 4242\n## Identity block\n\n```text\nA woman. Long copper hair in a braid. She wears a blue dress.\n```\n\n## Outfits\n\n- home: She wears a blue dress and a white apron.\n- cropped (changes head): A woman. She wears a blue dress, her copper hair cut short.\n\n## Images\n";
  const kit = initIdentities(story(), (slug) => (slug === "rosa" ? file : null));
  assert.equal(kit.characters.ROSA.outfits.home, "She wears a blue dress and a white apron.");
  assert.equal(kit.characters.ROSA.bases.cropped, "A woman.");
  assert.equal(kit.characters.ROSA.outfits.cropped, "She wears a blue dress, her copper hair cut short.");
  assert.equal(kit.characters.ROSA.base, "A woman. Long copper hair in a braid.");
});

test("two characters: a layout image with one box each, and the look's own base", () => {
  const s = story();
  const kit = initIdentities(s);
  const { call } = panelCall(s, s.scenes[1], s.scenes[1].lines[0], kit, "manga", "9:16");
  assert.equal(call.tool, "generate_layout_image");
  assert.equal(call.args.width, 768);
  assert.equal(call.args.items.length, 3);
  const rosa = call.args.items.find((x) => x.caption.startsWith("Rosa Vance"));
  assert.doesNotMatch(rosa.caption, /Long red hair/);
  assert.match(rosa.caption, /hair cut short/);
  assert.match(rosa.caption, /^Rosa Vance: Hazel eyes\. /, "the name once, then the hair-free base");
});

test("two characters who touch share one prompt, and the count names them", () => {
  const s = story();
  const kit = initIdentities(s);
  const apart = panelCall(s, s.scenes[1], s.scenes[1].lines[0], kit, "comic").call;
  assert.match(apart.args.caption, /Only Rosa Vance and Theo Vance in the picture, each drawn once\./);
  const held = panelCall(s, s.scenes[1], { id: "L0050", kind: "visual", text: "Theo carries ROSA in his arms." }, kit, "comic").call;
  assert.equal(held.tool, "generate_image", "two boxes drew the held one twice");
  assert.match(held.args.prompt, /Only Rosa Vance and Theo Vance in the picture, each drawn once\./);
  assert.match(held.args.prompt, /Hazel eyes/);
  assert.match(held.args.prompt, /gray overcoat/);
  for (const t of ["ROSA sits on Theo's shoulder.", "Theo clutches ROSA to his chest.", "ROSA hands Theo a letter."])
    assert.equal(panelCall(s, s.scenes[1], { id: "L0060", kind: "visual", text: t }, kit, "comic").call.tool, "generate_image", t);
});

test("selection by scene or chapter, and gaps over a minute", () => {
  const s = story();
  assert.equal(visualLines(s, { scene: "S01" }).length, 2);
  assert.equal(visualLines(s, { chapter: "C02", chapters: [{ id: "C02", scenes: ["S02"] }] }).length, 1);
  const tl = { chapters: [{ id: "C01", seconds: 200, visuals: [{ start: 0 }, { start: 50 }] }] };
  assert.deepEqual(gaps(tl), ["C01: no new panel for 150 s after 50 s"]);
  assert.equal(Object.keys(STYLES).length, 5);
  assert.equal(setting("EXT. CITY STREET - DUSK"), "outdoors, city street, dusk");
});
