import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chapterBlocks, chapterPage } from "../build-player.mjs";

const story = {
  title: "Test <Story>",
  characters: [{ id: "NARRATOR", name: "Narrator" }, { id: "ROSA", name: "Rosa Vance" }],
  scenes: [
    { id: "S01", heading: "INT. FLAT - DAY", lines: [
      { id: "L0010", kind: "visual", text: "Rosa counts coins." },
      { id: "L0020", kind: "narration", speaker: "NARRATOR", text: "One dollar." },
      { id: "L0030", kind: "dialogue", speaker: "ROSA", text: "Not enough & never was." },
    ] },
    { id: "S02", heading: "EXT. STREET - DAY", lines: [{ id: "L0040", kind: "visual", text: "The street." }, { id: "L0050", kind: "narration", speaker: "NARRATOR", text: "Later." }] },
  ],
};
const chapter = { id: "C01", first_line: "L0010", last_line: "L0030" };
const timing = { lines: [{ id: "L0020", start: 0.3, end: 1.2 }, { id: "L0030", start: 1.7, end: 3 }], visuals: [{ id: "L0010", start: 0 }] };

test("blocks follow story order and stop at the chapter's last line", () => {
  const b = chapterBlocks(story, chapter, timing);
  assert.deepEqual(b.map((x) => x.kind), ["scene", "panel", "narration", "dialogue"]);
  assert.equal(b[3].speaker, "Rosa Vance");
  assert.equal(b[3].start, 1.7);
});

test("the page escapes text, labels dialogue, falls back to panel text and links chapters", () => {
  const blocks = chapterBlocks(story, chapter, timing);
  const html = chapterPage({ story, chapter, timing, blocks, panelSrc: () => null, audioSrc: "../audio/C01.mp3", prev: null, next: "C02" });
  assert.match(html, /Test &lt;Story&gt;/);
  assert.match(html, /Not enough &amp; never was\./);
  assert.match(html, /<span class="who">Rosa Vance<\/span>/);
  assert.match(html, /<div class="missing">Rosa counts coins\.<\/div>/);
  assert.match(html, /data-start="1.7"/);
  assert.match(html, /href="C02.html"/);
  assert.match(html, /src="..\/audio\/C01.mp3"/);
});

test("a built page links to its audio and panels with /, on Windows too", () => {
  const dir = mkdtempSync(join(tmpdir(), "story-player-"));
  mkdirSync(join(dir, "panels", "cinematic"), { recursive: true });
  writeFileSync(join(dir, "panels", "cinematic", "L0010.png"), "x");
  writeFileSync(join(dir, "story.json"), JSON.stringify(story));
  writeFileSync(join(dir, "chapters.json"), JSON.stringify({ chapters: [chapter] }));
  writeFileSync(join(dir, "timeline.json"), JSON.stringify({ chapters: [{ id: "C01", file: "audio/C01.mp3", seconds: 3, ...timing }] }));
  const r = spawnSync(process.execPath, [fileURLToPath(new URL("../build-player.mjs", import.meta.url)), dir, "--style", "cinematic"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const html = readFileSync(join(dir, "player", "C01.html"), "utf8");
  assert.match(html, /src="\.\.\/audio\/C01\.mp3"/);
  assert.match(html, /src="\.\.\/panels\/cinematic\/L0010\.png"/);
  rmSync(dir, { recursive: true, force: true });
});
