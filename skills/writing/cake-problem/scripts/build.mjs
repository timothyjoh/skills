#!/usr/bin/env node
// Build a cake-problem page: problem.md in, one self-contained HTML file out.
// Usage: node build.mjs problem.md [-o out.html] [--check] [--code]
// The format is defined in ../references/format.md.

import { readFileSync, writeFileSync, realpathSync } from 'node:fs';
import { dirname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

const SECTION_NAMES = {
  question: 'question',
  gotchas: 'gotchas',
  breakdown: 'breakdown',
  solution: 'solution',
  complexity: 'complexity',
  bonus: 'bonus',
  'what we learned': 'learned',
  learned: 'learned',
  concepts: 'concepts',
};
const CARD_SECTIONS = new Set(['gotchas', 'breakdown', 'concepts']);

export function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ---------- Markdown subset ----------

function renderInline(text, ctx) {
  const codes = [];
  let s = text.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = escapeHtml(s);
  s = s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, shown, key) => {
    const k = slugify(key || shown);
    ctx.conceptRefs.push(k);
    return `<button type="button" class="concept" data-concept="${k}" aria-expanded="false">${shown}<span class="concept-mark" aria-hidden="true">&#8628;</span></button>`;
  });
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, href) => `<a href="${href}">${t}</a>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, '$1<em>$2</em>');
  s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${escapeHtml(codes[Number(i)])}</code>`);
  return s;
}

export function renderMarkdown(src, ctx = { conceptRefs: [] }) {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;
  const isBlank = (l) => !l.trim();
  const listItem = /^\s*(?:[-*]|\d+\.)\s+/;
  while (i < lines.length) {
    const line = lines[i];
    if (isBlank(line)) { i++; continue; }
    const fence = line.match(/^```\s*([\w+-]*)\s*$/);
    if (fence) {
      const lang = fence[1];
      const body = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) body.push(lines[i++]);
      i++;
      if (lang === 'raw-html') out.push(body.join('\n'));
      else out.push(`<pre><code${lang ? ` class="language-${lang}"` : ''}>${escapeHtml(body.join('\n'))}</code></pre>`);
      continue;
    }
    const h = line.match(/^(#{3,4})\s+(.*)$/);
    if (h) { out.push(`<h${h[1].length}>${renderInline(h[2], ctx)}</h${h[1].length}>`); i++; continue; }
    if (/^>\s?/.test(line)) {
      const body = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) body.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${renderMarkdown(body.join('\n'), ctx)}</blockquote>`);
      continue;
    }
    if (listItem.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items = [];
      while (i < lines.length && (listItem.test(lines[i]) || (!isBlank(lines[i]) && /^\s{2,}/.test(lines[i]) && items.length))) {
        if (listItem.test(lines[i])) items.push(lines[i].replace(listItem, ''));
        else items[items.length - 1] += ' ' + lines[i].trim();
        i++;
      }
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>${items.map((it) => `<li>${renderInline(it, ctx)}</li>`).join('')}</${tag}>`);
      continue;
    }
    const para = [];
    while (i < lines.length && !isBlank(lines[i]) && !/^```/.test(lines[i]) && !listItem.test(lines[i]) && !/^#{3,4}\s/.test(lines[i]) && !/^>\s?/.test(lines[i])) para.push(lines[i++].trim());
    out.push(`<p>${renderInline(para.join(' '), ctx)}</p>`);
  }
  return out.join('\n');
}

// ---------- problem.md ----------

function parseFrontMatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { meta: {}, body: src };
  const meta = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w[\w-]*):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].replace(/^["']|["']$/g, '').trim();
  }
  return { meta, body: src.slice(m[0].length) };
}

function parseCardHeading(text) {
  // The {#id dead-end} block may come before or after the title.
  const attrs = text.match(/^\s*\{([^}]*)\}\s*/) || text.match(/\s*\{([^}]*)\}\s*$/);
  const title = (attrs ? text.replace(attrs[0], ' ') : text).trim();
  let id = null;
  let deadEnd = false;
  if (attrs) {
    for (const tok of attrs[1].split(/\s+/).filter(Boolean)) {
      if (tok.startsWith('#')) id = tok.slice(1);
      else if (tok === 'dead-end' || tok === '.dead-end') deadEnd = true;
    }
  }
  return { title, id, deadEnd };
}

// Splits the body into sections (# heading) and, in card sections, cards (## heading).
export function parseProblem(src) {
  const errors = [];
  const warnings = [];
  const { meta, body } = parseFrontMatter(src.replace(/\r\n/g, '\n'));
  const sections = {};
  let section = null;
  let card = null;
  let inFence = false;
  for (const line of body.split('\n')) {
    if (/^```/.test(line)) inFence = !inFence;
    const h1 = !inFence && line.match(/^#\s+(.+?)\s*$/);
    const h2 = !inFence && line.match(/^##\s+(.+?)\s*$/);
    if (h1) {
      const key = SECTION_NAMES[h1[1].toLowerCase()];
      if (!key) { errors.push(`Unknown section "# ${h1[1]}". Use: Question, Gotchas, Breakdown, Solution, Complexity, Bonus, What we learned, Concepts.`); section = null; continue; }
      if (sections[key]) errors.push(`Section "# ${h1[1]}" appears twice.`);
      section = { key, text: [], cards: [] };
      sections[key] = section;
      card = null;
      continue;
    }
    if (h2 && section && CARD_SECTIONS.has(section.key)) {
      card = { heading: parseCardHeading(h2[1]), lines: [] };
      section.cards.push(card);
      continue;
    }
    if (!section) { if (line.trim()) errors.push(`Text before the first section: "${line.trim().slice(0, 60)}"`); continue; }
    if (card) card.lines.push(line); else section.text.push(line);
  }

  for (const req of ['question', 'breakdown', 'solution']) {
    if (!sections[req]) errors.push(`Missing required section "# ${req === 'learned' ? 'What we learned' : req[0].toUpperCase() + req.slice(1)}".`);
  }
  if (!sections.gotchas || !sections.gotchas.cards.length) warnings.push('No gotchas: "I have an answer" will go straight to the solution.');
  if (!sections.learned) warnings.push('No "# What we learned" section: the reader gets no method to reuse.');
  for (const key of CARD_SECTIONS) {
    const s = sections[key];
    if (s && s.text.join('').trim()) errors.push(`Text in "# ${key}" outside a "##" card: every ${key === 'concepts' ? 'concept' : 'card'} needs its own "##" heading.`);
  }

  const ctx = { conceptRefs: [] };
  const render = (lines) => renderMarkdown(lines.join('\n'), ctx);
  const plain = (key) => (sections[key] ? render(sections[key].text) : '');

  const gotchas = (sections.gotchas?.cards || []).map((c, n) => ({ id: `gotcha-${n + 1}`, title: c.heading.title, html: render(c.lines) }));

  const ids = new Set();
  const rawCards = (sections.breakdown?.cards || []).map((c) => {
    const id = c.heading.id || slugify(c.heading.title);
    if (!id) errors.push('A breakdown card has no title and no {#id}.');
    if (ids.has(id)) errors.push(`Two breakdown cards share the id "${id}". Give one an explicit {#id}.`);
    ids.add(id);
    const choices = [];
    let back = null;
    let jump = null;
    const kept = [];
    for (const line of c.lines) {
      let m;
      if ((m = line.match(/^->\s*(.+?)\s*::\s*#([\w-]+)\s*$/))) choices.push({ label: m[1], target: m[2] });
      else if ((m = line.match(/^<-\s*(.+?)\s*::\s*#([\w-]+)\s*$/))) back = { label: m[1], target: m[2] };
      else if ((m = line.match(/^=>\s*#([\w-]+)\s*$/))) jump = m[1];
      else if (/^(->|<-|=>)/.test(line)) errors.push(`Card "${c.heading.title}": cannot read the line "${line.trim()}". Use "-> Label :: #id", "<- Label :: #id" or "=> #id".`);
      else kept.push(line);
    }
    if ([choices.length > 0, !!back, !!jump].filter(Boolean).length > 1) errors.push(`Card "${c.heading.title}" mixes choices, a back-up and a jump. Use one.`);
    if (choices.length === 1) warnings.push(`Card "${c.heading.title}" offers only one choice. A fork needs two or more.`);
    return { id, title: c.heading.title, deadEnd: c.heading.deadEnd, html: render(kept), choices, back, jump };
  });

  const cards = rawCards.map((c, n) => {
    let next = null;
    if (c.jump) next = c.jump;
    else if (!c.choices.length && !c.back && n + 1 < rawCards.length) next = rawCards[n + 1].id;
    const { jump, ...rest } = c;
    return { ...rest, next };
  });

  // Targets exist; the back-up target is a fork.
  const byId = new Map(cards.map((c) => [c.id, c]));
  for (const c of cards) {
    for (const t of [...c.choices.map((x) => x.target), c.back?.target, c.next].filter(Boolean)) {
      if (!byId.has(t)) errors.push(`Card "${c.title}" points to "#${t}", which is not a breakdown card id.`);
    }
    if (c.back && byId.has(c.back.target) && !byId.get(c.back.target).choices.length) errors.push(`Card "${c.title}" backs up to "#${c.back.target}", which has no choices.`);
    if (c.back && !c.deadEnd) warnings.push(`Card "${c.title}" backs up but is not marked {dead-end}; the end of the page will list it in the main line.`);
  }
  // Falling through from the end of one branch into the start of another.
  const choiceTargets = new Set(cards.flatMap((c) => c.choices.map((x) => x.target)));
  cards.forEach((c, n) => {
    if (!c.jump && c.next && choiceTargets.has(c.next) && rawCards[n + 1]?.id === c.next) {
      warnings.push(`Card "${c.title}" runs on into "${byId.get(c.next).title}", which starts a branch. End the branch with "<- Back up :: #fork" or "=> #id".`);
    }
  });
  // Every card reachable from the first.
  if (cards.length) {
    const seen = new Set();
    const stack = [cards[0].id];
    while (stack.length) {
      const id = stack.pop();
      if (seen.has(id) || !byId.has(id)) continue;
      seen.add(id);
      const c = byId.get(id);
      stack.push(...c.choices.map((x) => x.target), ...(c.next ? [c.next] : []), ...(c.back ? [c.back.target] : []));
    }
    for (const c of cards) if (!seen.has(c.id)) warnings.push(`Card "${c.title}" can never be reached from the first card.`);
    // A dead-end path must lead back to a fork.
    for (const c of cards.filter((x) => x.deadEnd)) {
      let cur = c;
      const visited = new Set();
      while (cur && !cur.back && cur.next && !visited.has(cur.id)) { visited.add(cur.id); cur = byId.get(cur.next); }
      if (!cur || !cur.back) warnings.push(`Dead-end card "${c.title}" never reaches a "<- Back up" line.`);
    }
  }
  if (!cards.some((c) => !c.deadEnd && !c.next && !c.choices.length && !c.back)) {
    if (cards.length) errors.push('No breakdown card ends the main line: the last card on the solution path must have no choices, back-up or jump.');
  }

  const concepts = {};
  for (const c of sections.concepts?.cards || []) {
    const key = c.heading.id || slugify(c.heading.title);
    concepts[key] = { title: c.heading.title, html: null, lines: c.lines };
  }
  for (const key of Object.keys(concepts)) concepts[key] = { title: concepts[key].title, html: render(concepts[key].lines) };
  for (const k of new Set(ctx.conceptRefs)) if (!concepts[k]) errors.push(`[[...]] refers to concept "${k}", which has no "## " entry under "# Concepts".`);
  for (const k of Object.keys(concepts)) if (!ctx.conceptRefs.includes(k)) warnings.push(`Concept "${k}" is never referenced with [[...]].`);

  const title = meta.title || '';
  if (!title) errors.push('Front matter needs a "title:".');

  return {
    errors,
    warnings,
    model: {
      title,
      subtitle: meta.subtitle || '',
      question: plain('question'),
      gotchas,
      cards,
      solution: plain('solution'),
      complexity: plain('complexity'),
      bonus: plain('bonus'),
      learned: plain('learned'),
      concepts,
    },
  };
}

// Every fenced code block, with the section and card it sits in, so a check
// script can run exactly the code the page shows.
export function codeBlocks(src) {
  const { body } = parseFrontMatter(src.replace(/\r\n/g, '\n'));
  const blocks = [];
  let section = null;
  let card = null;
  let fence = null;
  for (const line of body.split('\n')) {
    if (fence) {
      if (/^```\s*$/.test(line)) { blocks.push(fence); fence = null; } else fence.code += (fence.code ? '\n' : '') + line;
      continue;
    }
    const open = line.match(/^```\s*([\w+-]*)\s*$/);
    if (open) { fence = { section, card, lang: open[1], code: '' }; continue; }
    const h1 = line.match(/^#\s+(.+?)\s*$/);
    const h2 = line.match(/^##\s+(.+?)\s*$/);
    if (h1) { section = h1[1]; card = null; } else if (h2) card = parseCardHeading(h2[1]).title;
  }
  return blocks.filter((b) => b.lang !== 'raw-html');
}

// ---------- page ----------

export function renderPage(model) {
  const css = readFileSync(join(HERE, 'page.css'), 'utf8');
  const engine = readFileSync(join(HERE, 'engine.mjs'), 'utf8').replace(/^export /gm, '');
  const pageJs = readFileSync(join(HERE, 'page.js'), 'utf8');
  const behaviour = {
    gotchas: model.gotchas.map((g) => g.id),
    cards: model.cards.map(({ html, ...c }) => c),
  };
  const json = JSON.stringify(behaviour).replace(/</g, '\\u003c');
  const optional = (key, heading) => (model[key] ? `<section class="end-section" id="sec-${key}" data-end><h2>${heading}</h2>${model[key]}</section>` : '');
  const cardHtml = (c) => `<article class="card${c.deadEnd ? ' dead-end' : ''}" id="card-${c.id}" data-title="${escapeHtml(c.title)}">${c.html}</article>`;
  const conceptTemplates = Object.entries(model.concepts)
    .map(([k, c]) => `<template id="concept-${k}"><div class="concept-body"><p class="concept-title">${escapeHtml(c.title)}</p>${c.html}</div></template>`)
    .join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(model.title)}</title>
<style>
${css}
</style>
</head>
<body>
<main>
<header>
<h1>${escapeHtml(model.title)}</h1>
${model.subtitle ? `<p class="subtitle">${escapeHtml(model.subtitle)}</p>` : ''}
<button type="button" id="reset" class="reset" hidden>Start over</button>
</header>
<section id="sec-question" class="question">${model.question}</section>
<section id="sec-gotchas" class="deck"><h2>Gotchas</h2>
${model.gotchas.map((g) => `<article class="card gotcha" id="${g.id}">${g.html}</article>`).join('\n')}
</section>
<section id="sec-breakdown" class="deck"><h2>Breakdown</h2>
<div id="trail">
${model.cards.map(cardHtml).join('\n')}
</div>
</section>
<section id="sec-rest" class="end-section" data-end hidden><h2>The rest of the walkthrough</h2><div id="rest"></div></section>
<section id="sec-paths" class="end-section" data-end hidden><details><summary>Paths you did not try</summary><div id="paths"></div></details></section>
<section id="sec-solution" class="end-section" data-end><h2>Solution</h2>${model.solution}</section>
${optional('complexity', 'Complexity')}
${optional('bonus', 'Bonus')}
${optional('learned', 'What we learned')}
<div id="controls" class="controls" hidden aria-live="polite"><p id="prompt" class="prompt"></p><div id="buttons" class="buttons"></div></div>
</main>
<div id="pool" hidden></div>
${conceptTemplates}
<script>
const MODEL = ${json};
${engine}
${pageJs}
</script>
</body>
</html>
`;
}

function main(argv) {
  const args = argv.slice(2);
  const input = args.find((a) => !a.startsWith('-') && args[args.indexOf(a) - 1] !== '-o');
  const oi = args.indexOf('-o');
  const check = args.includes('--check');
  if (!input) {
    console.error('Usage: node build.mjs problem.md [-o out.html] [--check] [--code]');
    return 2;
  }
  if (args.includes('--code')) {
    console.log(JSON.stringify(codeBlocks(readFileSync(input, 'utf8')), null, 2));
    return 0;
  }
  const { errors, warnings, model } = parseProblem(readFileSync(input, 'utf8'));
  for (const w of warnings) console.error(`warning: ${w}`);
  for (const e of errors) console.error(`error: ${e}`);
  if (errors.length) return 1;
  const forks = model.cards.filter((c) => c.choices.length).length;
  const deadEnds = model.cards.filter((c) => c.deadEnd).length;
  const n = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
  const summary = `${n(model.gotchas.length, 'gotcha')}, ${n(model.cards.length, 'breakdown card')} (${n(forks, 'fork')}, ${n(deadEnds, 'dead-end card')}), ${n(Object.keys(model.concepts).length, 'concept')}`;
  if (check) { console.log(`ok: ${summary}`); return 0; }
  const out = oi >= 0 ? args[oi + 1] : join(dirname(input), basename(input).replace(/\.md$/i, '') + '.html');
  writeFileSync(out, renderPage(model));
  console.log(`${summary} -> ${out}`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) process.exit(main(process.argv));
