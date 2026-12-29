import { test } from "node:test";
import assert from "node:assert/strict";
import { owners, wordTimes, UNIT } from "../word-times.mjs";

// Which phonemes each word got, as text.
const split = (line, words) => {
  const own = owners(line, words);
  return words.map((_, k) => [...line].filter((_, i) => own[i] === k).join(""));
};

test("each word gets its own sounds, without spaces or punctuation", () => {
  assert.deepEqual(split("lˈuːz wˌʌn, ænd ðeɪ", ["lˈuːz", "wˈʌn,", "ænd", "ðeɪ"]), ["lˈuːz", "wˌʌn", "ænd", "ðeɪ"]);
});
test("words run together in the line are still told apart", () => {
  assert.deepEqual(split("wˈʌn ʌvðə bˈɛst", ["wˈʌn", "ʌv", "ðə", "bˈɛst"]), ["wˈʌn", "ʌv", "ðə", "bˈɛst"]);
});
test("a number read as several words is one word", () => {
  assert.deepEqual(split("ɪn twˈɛnti twˈɛnti θɹˈiː, ɐbˌaʊt", ["ɪn", "twˈɛnti twˈɛnti θɹˈiː,", "ɐbˌaʊt"]), ["ɪn", "twˈɛntitwˈɛntiθɹˈiː", "ɐbˌaʊt"]);
});
test("a word said differently in a sentence keeps its place", () => {
  assert.deepEqual(split("ɐ mˈænɪdʒɚ", ["ˈeɪ", "mˈænɪdʒɚ"]), ["ɐ", "mˈænɪdʒɚ"]);
});
test("times add up the rounded lengths, and the pause after a comma belongs to no word", () => {
  // "ab, c": pad 4, a 2.4, b 3.6, comma 8, space 2, c 4, pad 1
  const [ab, c] = wordTimes("ab, c", [4, 2.4, 3.6, 8, 2, 4, 1], ["ab", "c"]);
  const near = (x, units, lead = 0) => assert.ok(Math.abs(x - (units * UNIT - lead)) < 1e-9, `${x} is not ${units} units`);
  near(ab.start, 4, 0.04); near(ab.end, 10); near(c.start, 20, 0.04); near(c.end, 24);
});
test("a word never starts before the one in front has ended", () => {
  const [a, b] = wordTimes("a b", [2, 3, 0.2, 3, 1], ["a", "b"]);
  assert.ok(b.start >= a.end && b.end > b.start);
});
test("a lone dash has no length and does not move its neighbours", () => {
  const [a, dash, b] = wordTimes("a — b", [2, 3, 1, 6, 1, 3, 1], ["a", "—", "b"]);
  assert.equal(dash.start, a.end);
  assert.equal(dash.end, a.end);
  assert.ok(b.start > a.end + 5 * UNIT);
});
test("lengths that do not match the sounds are refused", () => {
  assert.throws(() => wordTimes("ab", [1, 2, 3], ["ab"]), /3 lengths for 2 sounds/);
});
