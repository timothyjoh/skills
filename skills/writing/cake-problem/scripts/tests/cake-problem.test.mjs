import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { parseProblem, renderPage, renderMarkdown, codeBlocks } from '../build.mjs';
import { initialState, press, view, unseen } from '../engine.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const EXAMPLE = readFileSync(join(HERE, '../../examples/peak-ci-jobs/problem.md'), 'utf8');

function walk(model, labels) {
  let state = initialState();
  for (const label of labels) {
    const b = view(model, state).buttons.find((x) => x.label.startsWith(label));
    assert.ok(b, `no button "${label}" in ${JSON.stringify(view(model, state).buttons.map((x) => x.label))}`);
    state = press(model, state, b.action);
  }
  return state;
}

const mini = (breakdown, extra = '') => `---\ntitle: T\n---\n# Question\nQ?\n# Gotchas\n## g\nCheck.\n# Breakdown\n${breakdown}\n# Solution\nS.\n# What we learned\nL.\n${extra}`;

test('the example builds with no errors or warnings', () => {
  const { errors, warnings, model } = parseProblem(EXAMPLE);
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, []);
  assert.equal(model.gotchas.length, 4);
  assert.equal(model.cards.length, 10);
  assert.equal(model.cards.filter((c) => c.deadEnd).length, 4);
  assert.deepEqual(Object.keys(model.concepts).sort(), ['big-o', 'sweep-line']);
});

test('hint track: forks, back-ups and the solution', () => {
  const { model } = parseProblem(EXAMPLE);
  let s = walk(model, ['I need a hint', 'Another hint']);
  assert.equal(view(model, s).prompt, 'Which way do you try?');
  s = walk(model, ['I need a hint', 'Another hint', 'Count every second', 'Another hint', 'Back up']);
  assert.equal(s.current, 'two-ways');
  assert.deepEqual(s.trail.filter((t) => t.abandoned).map((t) => t.id), ['per-second', 'per-second-cost']);
  assert.ok(view(model, s).buttons.find((b) => b.label === 'Count every second').tried);
  s = walk(model, ['I need a hint', 'Another hint', 'Look only', 'Another hint', 'Another hint', 'Another hint', 'Show the solution']);
  assert.equal(s.ended, true);
  assert.equal(s.endReason, 'gave-up');
  assert.deepEqual(unseen(model, s).mainLine, []);
  assert.equal(unseen(model, s).deadEnds.length, 4);
});

test('answer track: gotchas one at a time, then the check', () => {
  const { model } = parseProblem(EXAMPLE);
  let s = walk(model, ['I have an answer']);
  assert.equal(s.gotchasShown, 1);
  assert.equal(view(model, s).buttons[0].label, 'Yes');
  s = walk(model, ['I have an answer', 'Yes', 'Yes', 'Yes']);
  assert.equal(view(model, s).buttons[0].label, 'Check my answer');
  s = press(model, s, { type: 'answer' });
  assert.equal(s.endReason, 'checked');
  assert.equal(unseen(model, s).mainLine[0].id, 'by-hand');
});

test('switching tracks keeps both places; a hint press at a fork only switches track', () => {
  const { model } = parseProblem(EXAMPLE);
  const s = walk(model, ['I need a hint', 'Another hint', 'I have an answer', 'I need a hint']);
  assert.equal(s.gotchasShown, 1);
  assert.equal(s.current, 'two-ways');
  assert.equal(s.trail.length, 2);
  assert.equal(view(model, s).prompt, 'Which way do you try?');
});

test('choosing a dead end again brings its cards back', () => {
  const { model } = parseProblem(EXAMPLE);
  const s = walk(model, ['I need a hint', 'Another hint', 'Count every second', 'Another hint', 'Back up', 'Count every second']);
  assert.equal(s.current, 'per-second');
  assert.equal(s.trail[s.trail.length - 1].abandoned, false);
});

test('validation: missing targets, fall-through, dead ends with no way back, unknown concepts', () => {
  let r = parseProblem(mini('## A\n-> One :: #b\n-> Two :: #nope\n## B {#b}\nx'));
  assert.ok(r.errors.some((e) => e.includes('"#nope"')));
  r = parseProblem(mini('## A\n-> One :: #b\n-> Two :: #c\n## B {#b dead-end}\nwrong\n## C {#c}\nright'));
  assert.ok(r.warnings.some((w) => w.includes('runs on into "C"')));
  assert.ok(r.warnings.some((w) => w.includes('never reaches a "<- Back up"')));
  r = parseProblem(mini('## A\nSee [[thing]].'));
  assert.ok(r.errors.some((e) => e.includes('concept "thing"')));
  r = parseProblem(mini('## A\nok', '# Appendix\nx'));
  assert.ok(r.errors.some((e) => e.includes('Unknown section')));
  r = parseProblem(mini('## A\n<- Back :: #a'));
  assert.ok(r.errors.some((e) => e.includes('has no choices')));
});

test('markdown escapes text, keeps raw-html blocks and renders concept chips', () => {
  const ctx = { conceptRefs: [] };
  const html = renderMarkdown('A <b> and `x < y` and [[Big O|big-o]].\n\n```raw-html\n<svg></svg>\n```\n\n```js\nif (a < b) {}\n```', ctx);
  assert.match(html, /A &lt;b&gt;/);
  assert.match(html, /<code>x &lt; y<\/code>/);
  assert.match(html, /<svg><\/svg>/);
  assert.match(html, /if \(a &lt; b\)/);
  assert.match(html, /data-concept="big-o"/);
  assert.deepEqual(ctx.conceptRefs, ['big-o']);
});

test('the page is one self-contained file', () => {
  const { model } = parseProblem(EXAMPLE);
  const page = renderPage(model);
  assert.match(page, /^<!DOCTYPE html>/);
  assert.doesNotMatch(page, /<script[^>]+src=/);
  assert.doesNotMatch(page, /<link[^>]+stylesheet/);
  assert.doesNotMatch(page, /^export /m);
  assert.equal((page.match(/class="card gotcha"/g) || []).length, 4);
});

test('codeBlocks lists each code block with its section and card', () => {
  const blocks = codeBlocks(EXAMPLE);
  assert.equal(blocks.find((b) => b.card === 'It says 4'), undefined);
  assert.match(blocks.find((b) => b.card === "Count each job's overlaps").code, /overlaps \+ 1/);
  assert.equal(blocks.find((b) => b.section === 'Solution').card, null);
  assert.ok(blocks.every((b) => b.lang !== 'raw-html'));
});

test("the example's check script proves its claims from the page's own code", () => {
  const out = execFileSync(process.execPath, [join(HERE, '../../examples/peak-ci-jobs/check.mjs')], { encoding: 'utf8' });
  assert.match(out, /every claim checks out/);
});
