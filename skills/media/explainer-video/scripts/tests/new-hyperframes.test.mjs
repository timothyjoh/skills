import { test } from "node:test";
import assert from "node:assert/strict";
import { storyHtml, replaceStory, frameSize } from "../new-hyperframes.mjs";

const pages = [
  { start: 0.2, end: 1, tokens: [{ text: "R&D", start: 0.2, end: 0.6 }, { text: "cost", start: 0.6, end: 1 }] },
  { start: 1, end: 9, tokens: [{ text: "$6", start: 1, end: 1.5 }] },
];

test("captions become timed clips inside the film, with escaped words", () => {
  const html = storyHtml({ pages, seconds: 3, voice: true, bed: false });
  assert.match(html, /id="cap0" class="clip cap" data-start="0.2" data-duration="0.8"/);
  assert.match(html, /id="cap1" class="clip cap" data-start="1" data-duration="2"/);
  assert.match(html, /data-from="0.2" data-to="0.6">R&amp;D</);
  assert.match(html, /id="narration"/);
  assert.doesNotMatch(html, /id="bed"/);
});
test("a refresh changes only the story block and the length", () => {
  const marks = [/<!-- story:start.*?-->/, /<!-- story:end -->/];
  const src = '<style>.mine{}</style><div id="root" data-start="0" data-duration="0">\n<!-- story:start (written by new-hyperframes.mjs; change the narration, not this block) -->\nold $1\n<!-- story:end --></div>';
  const out = replaceStory(src, "costs $1 $&", 3);
  assert.ok(marks.every((m) => m.test(out)));
  assert.ok(out.includes("costs $1 $&") && !out.includes("old") && out.includes(".mine{}") && out.includes('data-duration="3"'));
  assert.equal(replaceStory(out, "costs $1 $&", 3), out);
  assert.throws(() => replaceStory("<p>", "x", 1), /story marks/);
});
test("frame size follows the short side", () => {
  assert.deepEqual(frameSize("9:16", 1080), [1080, 1920]);
  assert.deepEqual(frameSize("16:9", 1080), [1920, 1080]);
  assert.deepEqual(frameSize("4:5", 1080), [1080, 1350]);
});
