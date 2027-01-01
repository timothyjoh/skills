#!/usr/bin/env node
// Put a narrate run's voice and captions into an fframes project's media/ folder.
//
//   node fframes-media.mjs --narration <narrate --out dir> --media <fframes project>/media
//
// Copies narration.wav and writes narration.captions.json in the fframes caption format
// ({ "cues": [{ start, end, words: [{ text, start, end }] }] }). narrate's own captions.json
// cannot go in media/ as it is: fframes treats any file named captions.json as a caption
// track and rejects it without "cues", and its loader rejects the "tokens" key.
//
// narrate maps shown tokens onto heard words, so two shown tokens ("12" and "%") can share
// one heard word's span. fframes needs words in order that do not overlap, so a shared span
// is divided between its tokens, and each cue is widened to hold all of its words.

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const round = (n) => +n.toFixed(3);
const MIN = 0.01; // shortest word, in seconds

export function toFframesCaptions(pages) {
  if (!Array.isArray(pages)) throw new Error("captions.json: expected an array of caption pages");
  const cues = [];
  let prevEnd = 0;
  for (const [i, page] of pages.entries()) {
    const tokens = page.tokens ?? [];
    if (!tokens.length) continue;
    // Divide spans that several consecutive tokens share.
    const words = [];
    for (let k = 0; k < tokens.length; ) {
      let j = k;
      while (j + 1 < tokens.length && tokens[j + 1].start === tokens[k].start && tokens[j + 1].end === tokens[k].end) j++;
      const n = j - k + 1;
      const span = Math.max(tokens[k].end - tokens[k].start, MIN * n);
      for (let m = 0; m < n; m++) {
        words.push({ text: String(tokens[k + m].text), start: tokens[k].start + (span * m) / n, end: tokens[k].start + (span * (m + 1)) / n });
      }
      k = j + 1;
    }
    // Keep words in order and apart, including across pages.
    for (const w of words) {
      w.start = Math.max(w.start, prevEnd);
      w.end = Math.max(w.end, w.start + MIN);
      prevEnd = w.end;
      w.start = round(w.start);
      w.end = round(w.end);
    }
    const start = round(Math.min(page.start ?? words[0].start, words[0].start));
    const end = round(Math.max(page.end ?? 0, words[words.length - 1].end));
    if (!(end > start)) throw new Error(`captions.json[${i}]: page has no duration`);
    cues.push({ start, end, words });
  }
  return { cues };
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--narration" || a === "--media") out[a.slice(2)] = argv[++i];
    else if (a === "-h" || a === "--help") out.help = true;
    else throw new Error(`unknown argument: ${a}`);
  }
  return out;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.narration || !args.media) {
    console.error("usage: fframes-media.mjs --narration <narrate out dir> --media <fframes project>/media");
    process.exit(args.help ? 0 : 2);
  }
  const captionsPath = path.join(args.narration, "captions.json");
  const wavPath = path.join(args.narration, "narration.wav");
  if (!fs.existsSync(captionsPath)) throw new Error(`missing ${captionsPath}: run narrate first`);
  fs.mkdirSync(args.media, { recursive: true });
  const track = toFframesCaptions(JSON.parse(fs.readFileSync(captionsPath, "utf8")));
  fs.writeFileSync(path.join(args.media, "narration.captions.json"), JSON.stringify(track, null, 2) + "\n");
  const written = ["narration.captions.json"];
  if (fs.existsSync(wavPath)) {
    fs.copyFileSync(wavPath, path.join(args.media, "narration.wav"));
    written.push("narration.wav");
  }
  console.log(JSON.stringify({ media: path.resolve(args.media), written, cues: track.cues.length }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  try {
    main();
  } catch (e) {
    console.error(`fframes-media: ${e.message}`);
    process.exit(1);
  }
}
