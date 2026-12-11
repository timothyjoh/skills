import { test } from "node:test";
import assert from "node:assert/strict";
import { initIdentities, initShots, inShot, inlineLooks, wearing, panelCall, visualLines, gaps, setting, STYLES } from "../story-panels.mjs";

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

test("without a shot the visual line leads: style, line with the look inline, count, background", () => {
  const s = story();
  const kit = initIdentities(s);
  const { call } = panelCall(s, s.scenes[0], s.scenes[0].lines[0], kit, "comic");
  assert.equal(call.tool, "generate_image");
  assert.equal(call.args.seed, kit.characters.ROSA.seed);
  assert.match(call.args.prompt, /^Bold American comic art illustration\. Rosa Vance \(Long red hair in a braid to her waist\. Hazel eyes, wearing a blue dress\) counts coins at the table\. Only Rosa Vance in the picture, drawn once\. Background: Indoors, vance bakery, day\./);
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



test("selection by scene or chapter, and gaps over a minute", () => {
  const s = story();
  assert.equal(visualLines(s, { scene: "S01" }).length, 2);
  assert.equal(visualLines(s, { chapter: "C02", chapters: [{ id: "C02", scenes: ["S02"] }] }).length, 1);
  const tl = { chapters: [{ id: "C01", seconds: 200, visuals: [{ start: 0 }, { start: 50 }] }] };
  assert.deepEqual(gaps(tl), ["C01: no new panel for 150 s after 50 s"]);
  assert.equal(Object.keys(STYLES).length, 5);
  assert.equal(setting("EXT. CITY STREET - DUSK"), "outdoors, city street, dusk");
});


test("a setting under a line ID wins over the scene's", () => {
  const s = story();
  const kit = initIdentities(s);
  const line = s.scenes[1].lines[0];
  kit.settings[line.id] = "Outdoors, a rainy street seen from above";
  const { call } = panelCall(s, s.scenes[1], line, kit, "comic");
  const text = call.args.prompt ?? call.args.caption;
  assert.match(text, /Outdoors, a rainy street seen from above\./);
});

test("a written shot leads the prompt, with each character described once where first named", () => {
  const s = story();
  const kit = initIdentities(s);
  kit.characters.THEO.look = "A thin man of forty with grey hair.";
  kit.shots = { L0040: "Medium shot: on the left THEO stops inside the door; on the right ROSA looks up at Theo." };
  const { who, call } = panelCall(s, s.scenes[1], s.scenes[1].lines[0], kit, "cinematic");
  assert.equal(call.tool, "generate_image", "a shot gets one prompt, not layout boxes");
  assert.deepEqual(who.sort(), ["ROSA", "THEO"]);
  const p = call.args.prompt;
  assert.match(p, /^Cinematic film still, widescreen\. Medium shot: on the left Theo Vance \(a thin man of forty with grey hair, wearing a gray overcoat\) stops/);
  assert.match(p, /Rosa Vance \(Hazel eyes, wearing a blue dress, her hair cut short\) looks up at Theo\./, "the hair-free base for a look that changes the head; Theo is not described twice");
  assert.equal(p.match(/thin man of forty/g).length, 1);
  assert.match(p, /each drawn once\. Background: Indoors, vance bakery, night\. /, "the setting comes after the shot");
});

test("a character the shot leaves out is not in the picture", () => {
  const s = story();
  const kit = initIdentities(s);
  kit.shots = { L0040: "Close shot of THEO in the doorway." };
  const { who, call } = panelCall(s, s.scenes[1], s.scenes[1].lines[0], kit, "cinematic");
  assert.deepEqual(who, ["THEO"]);
  assert.match(call.args.prompt, /Only Theo Vance in the picture, drawn once\./);
});

test("inline looks skip a possessive mention and a shared surname", () => {
  const kit = { characters: { ROSA: { name: "Rosa Vance", look: "A woman.", outfits: {} }, THEO: { name: "Theo Vance", look: "A man.", outfits: {} } } };
  assert.equal(inlineLooks("Theo's hat falls as Rosa Vance laughs and Theo turns.", ["THEO", "ROSA"], { cast: {} }, kit),
    "Theo's hat falls as Rosa Vance (a woman) laughs and Theo (a man) turns.");
  assert.equal(inlineLooks("The Vance house at dusk.", ["ROSA"], { cast: {} }, kit), "The Vance house at dusk. Rosa Vance (a woman).", "Vance names neither, so the look is appended");
  assert.equal(wearing("She wears a blue dress."), "wearing a blue dress");
});

test("two characters share one prompt, each with their own look", () => {
  const s = story();
  const kit = initIdentities(s);
  const { who, call } = panelCall(s, s.scenes[1], s.scenes[1].lines[0], kit, "manga", "9:16");
  assert.equal(call.tool, "generate_image");
  assert.equal(call.args.aspect_ratio, "9:16");
  assert.deepEqual(who.sort(), ["ROSA", "THEO"]);
  assert.match(call.args.prompt, /Theo \(Thin, wearing a gray overcoat\) stops inside the door and stares at Rosa Vance \(Hazel eyes, wearing a blue dress, her hair cut short\)\./);
  assert.doesNotMatch(call.args.prompt, /Long red hair/, "a look that changes the head drops the old hair");
  assert.match(call.args.prompt, /Only Rosa Vance and Theo Vance in the picture, each drawn once\./);
});

test("a shot can change a character's outfit for that moment", () => {
  const s = story();
  const kit = initIdentities(s);
  kit.shots = { L0010: { shot: "ROSA counts coins.", outfits: { ROSA: "cropped" } } };
  const { call } = panelCall(s, s.scenes[0], s.scenes[0].lines[0], kit, "comic");
  assert.match(call.args.prompt, /Rosa Vance \(Hazel eyes, wearing a blue dress, her hair cut short\) counts coins\./);
  kit.shots = { L0010: { shot: "ROSA counts coins.", outfits: { ROSA: "gown" } } };
  assert.throws(() => panelCall(s, s.scenes[0], s.scenes[0].lines[0], kit, "comic"), /ROSA has no outfit "gown"/);
});

test("init starts every visual line as its own shot, and each character's look as its base", () => {
  const s = story();
  assert.deepEqual(initShots(s), { L0010: "ROSA counts coins at the table.", L0030: "A floury counter and a brass till.", L0040: "Theo stops inside the door and stares at ROSA." });
  const kit = initIdentities(s);
  assert.equal(kit.characters.THEO.look, kit.characters.THEO.base);
});
