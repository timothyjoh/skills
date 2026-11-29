#!/usr/bin/env node
// Narration, word timings and caption pages from script.json, through the narrate skill.
//
//   node tools/narrate.mjs                 # Kokoro voice + whisper.cpp word timings
//   node tools/narrate.mjs --estimate      # skip whisper; estimate word times from text
//   node tools/narrate.mjs --list-voices
//   node tools/narrate.mjs --silent        # no voice: beats from each line's "seconds"
//
// script.json (project root):
//   { "voice": "af_heart", "speed": 1.0, "gap": 0.25,
//     "lines": [ { "say": "About twenty million men...", "show": "About 20 million men..." } ] }
// "say" is what the voice reads (numbers as words); "show" is what the captions print (digits).
//
// Runs the narrate skill's script (path from EXPLAINER_NARRATE, else "narrateScript" in
// src/data/project.json, which new-project.mjs writes), then copies narration.wav to
// public/audio/, beats, words and captions to src/data/, and sets durationInFrames.
// The voice model, whisper.cpp and their packages live in the narrate skill's cache
// (NARRATE_HOME, default ~/.cache/narrate) and are shared by every project.

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);

const projPath = path.join(root, "src/data/project.json");
const proj = JSON.parse(fs.readFileSync(projPath, "utf8"));
const narrate = process.env.EXPLAINER_NARRATE ?? proj.narrateScript;
if (!narrate || !fs.existsSync(narrate)) {
  console.error(
    `narrate skill script not found (${narrate ?? "not set"}). Install the narrate skill beside explainer-video and re-run ` +
      "new-project.mjs on this project, or set EXPLAINER_NARRATE to the narrate skill's scripts/narrate.mjs.",
  );
  process.exit(2);
}

// Older variable names still work.
const env = { ...process.env };
for (const [from, to] of [
  ["EXPLAINER_MODEL_DIR", "NARRATE_MODEL_DIR"],
  ["EXPLAINER_WHISPER_DIR", "NARRATE_WHISPER_DIR"],
  ["EXPLAINER_WHISPER_MODEL", "NARRATE_WHISPER_MODEL"],
]) if (env[from] && !env[to]) env[to] = env[from];

if (flag("list-voices")) {
  execFileSync(process.execPath, [narrate, "--list-voices"], { stdio: "inherit", env });
  process.exit(0);
}

const scriptPath = path.join(root, "script.json");
if (!fs.existsSync(scriptPath)) {
  console.error(`missing ${scriptPath}; write the script first (see references/script.md)`);
  process.exit(2);
}

const out = path.join(root, ".cache/narration");
fs.rmSync(out, { recursive: true, force: true });
const pass = ["estimate", "silent"].filter(flag).map((f) => `--${f}`);
try {
  execFileSync(process.execPath, [narrate, "--script", scriptPath, "--out", out, ...pass], { stdio: ["ignore", "inherit", "inherit"], env });
} catch (e) {
  process.exit(e.status ?? 1);
}

const summary = JSON.parse(fs.readFileSync(path.join(out, "narration.json"), "utf8"));
const data = path.join(root, "src/data");
for (const f of ["beats.json", "words.json", "captions.json"]) fs.copyFileSync(path.join(out, f), path.join(data, f));
if (summary.narration) {
  const wav = path.join(root, "public/audio/narration.wav");
  fs.mkdirSync(path.dirname(wav), { recursive: true });
  fs.copyFileSync(path.join(out, "narration.wav"), wav);
  proj.narration = true;
} else {
  Object.assign(proj, { narration: false, captions: false });
}
proj.durationInFrames = Math.ceil(summary.seconds * proj.fps);
fs.writeFileSync(projPath, JSON.stringify(proj, null, 2) + "\n");

console.log(JSON.stringify({ ...summary, frames: proj.durationInFrames, wav: undefined }, null, 2));
