// Runs inside the rendered page (page.evaluate), so Readability and Turndown
// read the live browser DOM: script-built content, resolved URLs, real parsing.
// Rollup builds this as an IIFE string that the Node script embeds.

import { Readability } from '@mozilla/readability';
import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';

const NON_CONTENT = 'script, style, noscript, template, iframe, svg, canvas, link, meta, object, embed';

const INVISIBLE = /[\s\u200B-\u200D\u2060\uFEFF]/g;

function isBlank(el) {
  return !el.textContent.replace(INVISIBLE, '') && !el.querySelector('img, picture, video');
}

function absolutize(root) {
  for (const a of root.querySelectorAll('a[href]')) {
    if (isBlank(a)) { a.remove(); continue; } // icon-only links
    const href = a.getAttribute('href');
    if (href && !href.startsWith('#') && !/^javascript:/i.test(href)) a.setAttribute('href', a.href);
  }
  for (const img of root.querySelectorAll('img')) {
    const lazy = img.getAttribute('data-src') || img.getAttribute('data-lazy-src') || img.getAttribute('data-original');
    if (lazy && (!img.getAttribute('src') || img.getAttribute('src').startsWith('data:'))) img.setAttribute('src', lazy);
    if (img.getAttribute('src')) img.setAttribute('src', img.src);
  }
}

// The GFM plugin only converts tables whose first row is a header, and keeps every
// other table as raw HTML. Give simple data tables a header row, and turn layout
// tables (nested, spanned or uneven) into plain blocks.
function normalizeTables(root) {
  const tables = Array.from(root.querySelectorAll('table')).reverse(); // innermost first
  for (const table of tables) {
    if (table.querySelector('th, thead')) continue;
    const rows = Array.from(table.rows);
    const widths = rows.map((r) => r.cells.length);
    const isData =
      rows.length >= 2 &&
      widths[0] >= 2 &&
      widths.every((w) => w === widths[0]) &&
      !table.querySelector('table, [colspan], [rowspan]') &&
      !table.querySelector('td div, td p, td ul, td ol, td h1, td h2, td h3, td h4, td pre') &&
      table.getAttribute('role') !== 'presentation';
    if (isData) {
      for (const cell of Array.from(rows[0].cells)) {
        const th = table.ownerDocument.createElement('th');
        while (cell.firstChild) th.appendChild(cell.firstChild);
        cell.replaceWith(th);
      }
      continue;
    }
    const doc = table.ownerDocument;
    const out = doc.createElement('div');
    for (const row of rows) {
      const line = doc.createElement('div');
      for (const cell of Array.from(row.cells)) {
        if (isBlank(cell)) continue;
        const span = doc.createElement('span');
        while (cell.firstChild) span.appendChild(cell.firstChild);
        line.appendChild(span);
        line.appendChild(doc.createTextNode(' '));
      }
      out.appendChild(line);
    }
    table.replaceWith(out);
  }
}

// "## [Install](#install)" reads worse than "## Install".
function unwrapHeadingAnchors(root) {
  for (const a of root.querySelectorAll('h1 a[href^="#"], h2 a[href^="#"], h3 a[href^="#"], h4 a[href^="#"], h5 a[href^="#"], h6 a[href^="#"]')) {
    a.replaceWith(...a.childNodes);
  }
}

function makeTurndown() {
  const td = new TurndownService({
    headingStyle: 'atx',
    codeBlockStyle: 'fenced',
    bulletListMarker: '-',
    emDelimiter: '_',
  });
  td.use(gfm);
  td.remove(['script', 'style', 'noscript', 'template']);
  return td;
}

// Copy open shadow roots into light DOM so web-component content is not lost.
function flattenShadow(source, target) {
  const srcEls = source.querySelectorAll('*');
  const dstEls = target.querySelectorAll('*');
  if (srcEls.length !== dstEls.length) return;
  for (let i = 0; i < srcEls.length; i++) {
    const root = srcEls[i].shadowRoot;
    if (root && root.mode === 'open' && dstEls[i].childNodes.length === 0) {
      for (const child of root.childNodes) dstEls[i].appendChild(child.cloneNode(true));
    }
  }
}

export function run(opts) {
  const notes = [];
  let title = document.title || '';
  let mode = 'readability';
  let container = null;

  // Work on an inert copy: nothing in the live page changes, and nothing in the copy loads.
  const work = document.cloneNode(true);
  flattenShadow(document.documentElement, work.documentElement);

  if (opts.selector) {
    const el = work.querySelector(opts.selector);
    if (!el) return { error: `no element matches --selector ${opts.selector}` };
    container = work.createElement('div');
    container.appendChild(el);
    mode = 'selector';
  } else if (!opts.full) {
    const article = new Readability(work.cloneNode(true)).parse();
    if (article && article.content && (article.textContent || '').trim()) {
      title = article.title || title;
      container = work.createElement('div');
      container.innerHTML = article.content;
    } else {
      notes.push('Readability found no article; converted the whole page.');
    }
  }
  if (!container) {
    mode = 'full';
    container = work.createElement('div');
    for (const child of Array.from((work.body || work.documentElement).childNodes)) container.appendChild(child);
  }

  for (const el of container.querySelectorAll(NON_CONTENT)) el.remove();
  for (const el of container.querySelectorAll('[hidden], [aria-hidden="true"]')) el.remove();
  normalizeTables(container);
  unwrapHeadingAnchors(container);
  absolutize(container);

  const markdown = makeTurndown()
    .turndown(container)
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return { title: title.trim(), markdown, mode, notes };
}
