#!/usr/bin/env node
// Put a narrate run's voice and captions, and the synthesised bed, into a Bloodshot film's folder.
//
//   node bloodshot-media.mjs --narration <narrate --out dir> --film <film folder> [--bed bed.wav] [--cuts 5.06,7.82] [--fps 30]
//
// Writes media/narration.wav, media/bed.wav and words.blood, and prints the film's length and the
// time of every spoken word, moved to whole frames, for the constants at the top of main.blood.
// The work is done by the tools of the bloodshot skill beside this one (EXPLAINER_BLOODSHOT
// overrides its folder).

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

export function bloodshotHome(env = process.env) {
  return env.EXPLAINER_BLOODSHOT ? path.resolve(env.EXPLAINER_BLOODSHOT) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../bloodshot");
}

/** Length, beats and words on whole frames, as a film's constants want them. */
export function times({ seconds, beats, words = [], fps = 30 }) {
  const on = (s) => +(Math.round(s * fps) / fps).toFixed(3);
  return {
    long: on(Math.ceil(seconds * fps - 1e-6) / fps),
    beats: beats.map((b) => ({ beat: b.index, at: on(b.start), line: b.show, words: words.filter((w) => w.beat === b.index).map((w) => `${w.text} ${on(w.start)}`).join(", ") })),
  };
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (["--narration", "--film", "--bed", "--cuts", "--fps"].includes(a)) out[a.slice(2)] = argv[++i];
    else if (a === "-h" || a === "--help") out.help = true;
    else throw new Error(`unknown argument: ${a}`);
  }
  return out;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.narration || !args.film) {
    console.error("usage: bloodshot-media.mjs --narration <narrate out dir> --film <film folder> [--bed bed.wav] [--cuts s,s] [--fps 30]");
    process.exit(args.help ? 0 : 2);
  }
  const home = bloodshotHome();
  const tool = path.join(home, "scripts/film.mjs");
  if (!fs.existsSync(tool)) throw new Error(`no bloodshot skill at ${home}: install it beside explainer-video, or set EXPLAINER_BLOODSHOT to its folder`);
  if (!fs.existsSync(path.join(args.film, "main.blood"))) throw new Error(`${args.film} is not a Bloodshot film: run film.mjs new first`);
  const read = (name, fallback) => {
    const file = path.join(args.narration, name);
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8"));
    if (fallback !== undefined) return fallback;
    throw new Error(`missing ${file}: run narrate first`);
  };
  const step = (script, argv) => {
    const r = spawnSync(process.execPath, [path.join(home, "scripts", script), ...argv], { encoding: "utf8" });
    if (r.status !== 0) throw new Error(`${script}: ${(r.stderr || r.stdout).trim()}`);
  };
  const fps = Number(args.fps ?? 30);
  const summary = read("narration.json");
  const written = [];
  const wav = path.join(args.narration, "narration.wav");
  if (summary.narration && !fs.existsSync(wav)) throw new Error(`missing ${wav}: run narrate first`);
  if (summary.narration) {
    step("film.mjs", ["sound", args.film, "--from", wav]);
    written.push("media/narration.wav");
    step("captions.mjs", ["--captions", path.join(args.narration, "captions.json"), "--film", args.film, "--fps", String(fps), ...(args.cuts ? ["--cuts", args.cuts] : [])]);
    written.push("words.blood");
  }
  if (args.bed) {
    // Already mixed under the voice by synth.mjs, so its level stays. A film with no voice has only this.
    step("film.mjs", ["sound", args.film, "--from", args.bed, "--name", "bed.wav", ...(summary.narration ? ["--gain", "0"] : [])]);
    written.push("media/bed.wav");
  }
  console.log(JSON.stringify({ film: path.resolve(args.film), written, timing: summary.timing, ...times({ seconds: summary.seconds, beats: read("beats.json"), words: read("words.json", []), fps }) }, null, 1));
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  try {
    main();
  } catch (e) {
    console.error(`bloodshot-media: ${e.message}`);
    process.exit(1);
  }
}
