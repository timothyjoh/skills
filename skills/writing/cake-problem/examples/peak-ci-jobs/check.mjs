// Proves every claim the peak-ci-jobs page makes. Run: node check.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { codeBlocks } from '../../scripts/build.mjs';

// Load each function from the code block the page shows, so the check runs the page's own code.
const blocks = codeBlocks(readFileSync(new URL('./problem.md', import.meta.url), 'utf8'));
const fromPage = (where) => {
  const b = blocks.find((x) => x.card === where || (x.section === where && !x.card));
  assert.ok(b, `no code block in "${where}"`);
  return new Function(`${b.code}\nreturn peakConcurrency;`)();
};
const perSecond = fromPage('Count every second'); // dead end 1
const pairs = fromPage("Count each job's overlaps"); // dead end 2
const firstSweep = fromPage('The running total'); // the buggy first sweep
const peakConcurrency = fromPage('Solution');

// The fix card's one line must be the line the solution uses.
const fix = blocks.find((x) => x.card === 'Ends first').code.trim();
assert.ok(blocks.find((x) => x.section === 'Solution').code.includes(fix));

// A wrong answer the "Nothing ran" gotcha catches: no guard for an empty log.
const noGuard = (jobs) => Math.max(...jobs.map(() => 1));

const example = [{ start: 0, end: 10 }, { start: 5, end: 15 }, { start: 10, end: 20 }, { start: 12, end: 13 }];
const touching = [{ start: 10, end: 20 }, { start: 0, end: 10 }];
const nested = [{ start: 0, end: 100 }, { start: 10, end: 20 }, { start: 30, end: 40 }];

// Question: the example's answer.
assert.equal(peakConcurrency(example), 3);
// Gotchas, against the final solution.
assert.equal(peakConcurrency(touching), 1);
assert.equal(peakConcurrency([]), 0);
assert.equal(peakConcurrency(nested), 2);
// The empty-log gotcha catches a version with no guard.
assert.equal(noGuard([]), -Infinity);
// "Count every second" gets the example and every gotcha right.
for (const [jobs, want] of [[example, 3], [touching, 1], [[], 0], [nested, 2]]) assert.equal(perSecond(jobs), want);
// "It says 4", and the nested gotcha catches it too.
assert.equal(pairs(example), 4);
assert.equal(pairs(nested), 3);
// The first sweep: 3 on the example, 2 on touching jobs, 1 with the jobs the other way round.
assert.equal(firstSweep(example), 3);
assert.equal(firstSweep(touching), 2);
assert.equal(firstSweep([...touching].reverse()), 1);
// "604,800 increments" for a one-week job; "2.6 million seconds" in a 30-day month.
assert.equal(7 * 24 * 3600, 604800);
assert.equal(30 * 24 * 3600, 2592000);

// The final solution agrees with the slow, obviously correct one on random logs.
for (let k = 0; k < 5000; k++) {
  const jobs = Array.from({ length: Math.floor(Math.random() * 9) }, () => {
    const start = Math.floor(Math.random() * 30);
    return { start, end: start + 1 + Math.floor(Math.random() * 10) };
  });
  assert.equal(peakConcurrency(jobs), perSecond(jobs), JSON.stringify(jobs));
}

console.log('peak-ci-jobs: every claim checks out');
