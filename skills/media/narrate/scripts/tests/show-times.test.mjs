import { test } from "node:test";
import assert from "node:assert/strict";
import { showTimes } from "../show-times.mjs";

// Each spoken word lasts one second, starting at its index.
const heard = (s) => s.split(" ").map((text, i) => ({ text, start: i, end: i + 1 }));
const times = (show, say) => showTimes(show.split(" "), heard(say)).map((w) => [w.text, w.start, w.end]);

test("same words keep their own times", () => {
  assert.deepEqual(times("Crews carried cargo,", "Crews carried cargo,"), [["Crews", 0, 1], ["carried", 1, 2], ["cargo,", 2, 3]]);
});
test("digits cover the spoken words they stand for", () => {
  assert.deepEqual(times("In 1956, loading cost $6 a ton.", "In nineteen fifty-six, loading cost six dollars a ton."), [
    ["In", 0, 1], ["1956,", 1, 3], ["loading", 3, 4], ["cost", 4, 5], ["$6", 5, 7], ["a", 7, 8], ["ton.", 8, 9]]);
});
test("a number at the start or the end of a line", () => {
  assert.deepEqual(times("58 boxes", "fifty eight boxes"), [["58", 0, 2], ["boxes", 2, 3]]);
  assert.deepEqual(times("under 16¢", "under sixteen cents"), [["under", 0, 1], ["16¢", 1, 3]]);
});
test("more shown words than spoken ones share the time", () => {
  assert.deepEqual(times("a 12 % rise", "a twelve rise"), [["a", 0, 1], ["12", 1, 1.5], ["%", 1.5, 2], ["rise", 2, 3]]);
});
test("shown words with nothing spoken stay in order", () => {
  const out = showTimes("yes - really".split(" "), heard("yes really"));
  assert.equal(out.length, 3);
  for (let i = 1; i < 3; i++) assert.ok(out[i].start >= out[i - 1].start);
  assert.deepEqual(showTimes(["x"], []), []);
});
