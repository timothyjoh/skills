#!/usr/bin/env node
// Write a film's caption words as Bloodshot source.
//
//   node captions.mjs --captions captions.json --film <film folder> [--from 0] [--to 12] [--cuts 3.3,6.1] [--fps 30]
//
// captions.json is what `narrate` writes: [{ start, end, tokens: [{ text, start, end }] }].
// Writes <film>/words.blood with `caption_pages()`. Times are moved to whole frames, a page ends
// where the next one starts at the latest, and a page never runs over a cut listed in --cuts:
// a page that crosses one is given to the side with more of it.

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const MIN_FRAMES = 5; // two frames of ramp in and out, and one at full strength

export function toPages(raw, { from = 0, to = Infinity, cuts = [], fps = 30 } = {}) {
  if (!Array.isArray(raw)) throw new Error("captions: expected an array of pages with tokens");
  const frame = (s) => Math.round(s * fps);
  const pages = [];
  for (const page of raw) {
    const words = (page.tokens ?? []).filter((t) => t.start >= from - 1e-6 && t.start < to - 1e-6);
    if (!words.length) continue;
    pages.push({
      from: frame(Math.max(from, Math.min(page.start ?? words[0].start, words[0].start)) - from),
      to: frame(Math.min(to, Math.max(page.end ?? 0, words.at(-1).end)) - from),
      words: words.map((t) => ({ text: String(t.text), at: t.start - from })),
    });
  }
  const marks = cuts.map((c) => frame(c - from));
  pages.forEach((p, i) => {
    for (const c of marks) {
      if (c > p.from && c < p.to) {
        if (c - p.from >= p.to - c) p.to = c;
        else p.from = c;
      }
    }
    if (i > 0 && p.from < pages[i - 1].to) {
      // Overlap: the later page starts on time and the earlier one gives way, if it can.
      if (p.from - pages[i - 1].from >= MIN_FRAMES) pages[i - 1].to = p.from;
      else p.from = pages[i - 1].to;
    }
  });
  for (const [i, p] of pages.entries()) {
    const limit = pages[i + 1]?.from ?? (Number.isFinite(to) ? frame(to - from) : Infinity);
    if (p.to - p.from < MIN_FRAMES) p.to = Math.min(limit, p.from + MIN_FRAMES);
    if (p.to - p.from < 3) throw new Error(`captions: "${p.words.map((w) => w.text).join(" ")}" is on screen for ${p.to - p.from} frames; join it to its neighbour`);
  }
  return pages.map((p) => ({ from: p.from / fps, to: p.to / fps, words: p.words }));
}

const quote = (s) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\$/g, "$$$$")}"`;

export function toBlood(pages, namespace) {
  const body = pages.map((p) => {
    const words = p.words.map((w) => `Word { text: ${quote(w.text)}, at: ${w.at.toFixed(3)} }`).join(", ");
    return `        Page { from: ${p.from.toFixed(4)}, to: ${p.to.toFixed(4)}, words: [${words}] }`;
  });
  return `/// Caption pages and the measured time of each word. Written by captions.mjs; do not edit.
namespace ${namespace}

pub fn caption_pages() -> Vec<Page> {
    [
${body.join("\n")}
    ]
}
`;
}

function main() {
  const args = {};
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i].replace(/^--/, "");
    if (!["captions", "film", "from", "to", "cuts", "fps"].includes(key) || argv[i + 1] === undefined) {
      console.error("usage: captions.mjs --captions <captions.json> --film <film folder> [--from s] [--to s] [--cuts s,s] [--fps 30]");
      process.exit(2);
    }
    args[key] = argv[i + 1];
  }
  if (!args.captions || !args.film) throw new Error("--captions and --film are required");
  const main = path.join(args.film, "main.blood");
  const namespace = /^namespace\s+([\w.]+)/m.exec(fs.readFileSync(main, "utf8"))?.[1];
  if (!namespace) throw new Error(`${main} has no namespace line`);
  const pages = toPages(JSON.parse(fs.readFileSync(args.captions, "utf8")), {
    from: Number(args.from ?? 0),
    to: args.to === undefined ? Infinity : Number(args.to),
    cuts: args.cuts ? args.cuts.split(",").map(Number) : [],
    fps: Number(args.fps ?? 30),
  });
  const out = path.join(args.film, "words.blood");
  fs.writeFileSync(out, toBlood(pages, namespace));
  console.log(JSON.stringify({ wrote: out, pages: pages.length, words: pages.reduce((n, p) => n + p.words.length, 0), ends: pages.at(-1)?.to ?? 0 }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  try {
    main();
  } catch (e) {
    console.error(`captions: ${e.message}`);
    process.exit(1);
  }
}
