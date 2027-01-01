#!/usr/bin/env node
// Narration with word timings from a script file: local Kokoro voice, which also says
// how long it made each sound, so word times are its own and nothing has to listen back.
//
//   node narrate.mjs --script script.json --out <dir>
//   node narrate.mjs --script script.json --out <dir> --silent     # no voice: beats from each line's "seconds"
//   node narrate.mjs --list-voices
//   node narrate.mjs setup                                     # install the packages (runs on first use too)
//   node narrate.mjs setup --whisper                           # also whisper.cpp, for skills that check speech with it
//
// script.json:
//   { "voice": "af_heart", "speed": 1.0, "gap": 0.25, "tail": 1.2, "captionWords": 3,
//     "lines": [ { "say": "About twenty million men...", "show": "About 20 million men...", "pause": 0.4 } ] }
// "say" is what the voice reads (numbers as words); "show" is what captions print (digits).
// A line can have its own "voice" and "speed", for a second speaker or a quoted person.
//
// Writes <dir>/narration.wav (mono, levelled to -18 dBFS RMS), words.json, beats.json, captions.json
// and narration.json (the summary). Times are in seconds.
//
// Packages and the voice model live in $NARRATE_HOME (default ~/.cache/narrate): runtime/ (npm
// packages) and models/ (Kokoro, about 90 MB). Needs Node 20+ and npm.
// narrate itself does not use whisper.cpp. storytime, cut-review and others look for it in whisper/,
// where "setup --whisper" builds it with the base.en model (about 220 MB; needs a C compiler).

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { showTimes } from "./show-times.mjs";
import { wordTimes } from "./word-times.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const VOICES = ["af_heart", "af_bella", "af_nicole", "af_sarah", "af_sky", "am_michael", "am_adam", "am_fenrir", "am_puck", "bf_emma", "bf_isabella", "bm_george", "bm_lewis", "bm_fable"];

const HOME = process.env.NARRATE_HOME ?? path.join(os.homedir(), ".cache/narrate");
const RUNTIME = path.join(HOME, "runtime");
const MODELS = path.join(HOME, "models");
const WHISPER = path.join(HOME, "whisper");
const fail = (msg, code = 2) => {
  console.error(msg);
  process.exit(code);
};

// ---------- setup: install pinned packages into the runtime folder ----------
function runtimeReady() {
  return fs.existsSync(path.join(RUNTIME, "node_modules/kokoro-js/package.json"));
}
function setup() {
  fs.mkdirSync(RUNTIME, { recursive: true });
  const want = fs.readFileSync(path.join(here, "runtime/package.json"), "utf8");
  const pj = path.join(RUNTIME, "package.json");
  const changed = !fs.existsSync(pj) || fs.readFileSync(pj, "utf8") !== want;
  if (changed) fs.writeFileSync(pj, want);
  if (changed || !runtimeReady()) {
    console.log(`installing narrate packages into ${RUNTIME} (about 300 MB, once)...`);
    execSync("npm install --no-audit --no-fund --loglevel=error", { cwd: RUNTIME, stdio: "inherit" }); // through a shell: npm is npm.cmd on Windows
  }
  if (!runtimeReady()) fail(`setup did not finish: packages missing in ${RUNTIME}`, 1);
}
// Import a runtime package by its ESM entry, the build kokoro-js itself imports, so settings made
// here (the model cache folder) reach the same module instance.
const load = async (name) => {
  const dir = path.join(RUNTIME, "node_modules", name);
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
  const pick = (x) => (typeof x === "string" ? x : x && typeof x === "object" ? pick(x.node) ?? pick(x.import) ?? pick(x.default) : undefined);
  const exp = pkg.exports && typeof pkg.exports === "object" && "." in pkg.exports ? pkg.exports["."] : pkg.exports;
  const entry = pick(exp) ?? pkg.module ?? pkg.main ?? "index.js";
  return import(pathToFileURL(path.join(dir, entry)).href);
};

if (args[0] === "setup") {
  setup();
  let whisper;
  if (flag("whisper")) {
    const { installWhisper } = await import("./whisper-cpp.mjs");
    whisper = await installWhisper(process.env.NARRATE_WHISPER_DIR ?? WHISPER);
  }
  console.log(JSON.stringify({ home: HOME, runtime: RUNTIME, ready: runtimeReady(), whisper }));
  process.exit(0);
}
if (flag("list-voices")) {
  console.log(VOICES.join("\n"));
  process.exit(0);
}

// ---------- inputs ----------
const scriptPath = path.resolve(opt("script") ?? "script.json");
if (!fs.existsSync(scriptPath)) fail(`missing ${scriptPath}; pass --script <file> (format at the top of this file)`);
const outDir = path.resolve(opt("out") ?? "narration");
const script = JSON.parse(fs.readFileSync(scriptPath, "utf8"));
const lines = script.lines ?? [];
if (!lines.length || lines.some((l) => !l.say)) fail("script needs lines: [{ say, show }], each with a non-empty say");
const voice = script.voice ?? "af_heart";
for (const v of [voice, ...lines.map((l) => l.voice).filter(Boolean)]) if (!VOICES.includes(v)) fail(`unknown voice "${v}"; run --list-voices`);
const speed = script.speed ?? 1.0;
const gap = script.gap ?? 0.25;
const TAIL = script.tail ?? 1.2;
fs.mkdirSync(outDir, { recursive: true });
const writeJson = (name, data) => fs.writeFileSync(path.join(outDir, name), JSON.stringify(data, null, 1) + "\n");

// ---------- --silent: beats from each line's "seconds", no audio, no words ----------
if (flag("silent")) {
  if (lines.some((l) => !(l.seconds > 0))) fail("--silent needs a positive seconds value on every line");
  let t = 0;
  const beats = lines.map((l, i) => {
    const b = { index: i, say: l.say, show: l.show ?? l.say, start: +t.toFixed(3), end: +(t + l.seconds).toFixed(3) };
    t += l.seconds;
    return b;
  });
  fs.rmSync(path.join(outDir, "narration.wav"), { force: true });
  writeJson("beats.json", beats);
  writeJson("words.json", []);
  writeJson("captions.json", []);
  const summary = { seconds: +t.toFixed(3), lines: lines.length, narration: false, timing: "silent" };
  writeJson("narration.json", summary);
  console.log(JSON.stringify(summary, null, 2));
  process.exit(0);
}

setup();

// ---------- 1. Voice ----------
const { env, Tensor } = await load("@huggingface/transformers");
env.cacheDir = process.env.NARRATE_MODEL_DIR ?? MODELS;
const { KokoroTTS } = await load("kokoro-js");
console.log(`loading Kokoro (first run downloads about 90 MB to ${env.cacheDir})...`);
const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX-timestamped", { dtype: "q8", device: "cpu" });

// kokoro-js keeps only the sound. Stand in front of its model to keep the sounds it was asked for
// and the length it gave each one as well. With `reading`, note the sounds and skip the voice.
const speak = tts.model;
const heard = { ids: [], durations: [] };
let reading = false;
tts.model = async (inputs) => {
  heard.ids = Array.from(inputs.input_ids.data, Number);
  if (reading) return { waveform: new Tensor("float32", new Float32Array(1), [1, 1]) };
  const out = await speak(inputs);
  heard.durations = Array.from(out.durations.data);
  return out;
};
const phonemes = () => heard.ids.slice(1, -1).map((id) => tts.tokenizer.decode([id])).join("");
const alone = new Map();
const phonemesOf = async (word, voice) => {
  const key = `${voice[0]} ${word}`; // American and British voices say a word differently
  if (!alone.has(key)) {
    reading = true;
    await tts.generate(word, { voice });
    reading = false;
    alone.set(key, phonemes());
  }
  return alone.get(key);
};
const tokens = (s) => s.split(/\s+/).filter(Boolean);

// Trim leading/trailing near-silence so line boundaries are tight.
const trim = (pcm, sr) => {
  const th = 0.004;
  let a = 0;
  let b = pcm.length - 1;
  while (a < b && Math.abs(pcm[a]) < th) a++;
  while (b > a && Math.abs(pcm[b]) < th) b--;
  const pad = Math.round(0.03 * sr);
  const from = Math.max(0, a - pad);
  return { pcm: pcm.subarray(from, Math.min(pcm.length, b + pad)), from };
};

let sr = 24000;
const chunks = [];
const ranges = [];
const words = [];
let cursor = 0.15; // a breath before the first word
for (const [i, line] of lines.entries()) {
  const out = await tts.generate(line.say, { voice: line.voice ?? voice, speed: line.speed ?? speed });
  sr = out.sampling_rate;
  if (heard.ids.length >= 510) fail(`line ${i} is too long for the voice, which would cut it off: split it into shorter lines`);
  const { pcm, from } = trim(out.audio, sr);
  const dur = pcm.length / sr;
  ranges.push({ start: cursor, end: cursor + dur });
  chunks.push({ at: cursor, pcm });
  const [sounds, durations, toks, parts] = [phonemes(), heard.durations, tokens(line.say), []];
  for (const tok of toks) parts.push(await phonemesOf(tok, line.voice ?? voice));
  const inLine = (t) => +(cursor + Math.min(dur, Math.max(0, t - from / sr))).toFixed(3);
  wordTimes(sounds, durations, parts).forEach((w, k) => words.push({ text: toks[k], start: inLine(w.start), end: inLine(w.end), beat: i }));
  cursor += dur + (line.pause ?? gap);
  console.log(`line ${i}: ${dur.toFixed(2)} s`);
}
const total = cursor - gap + TAIL;
const buf = new Float32Array(Math.ceil(total * sr));
for (const c of chunks) buf.set(c.pcm, Math.round(c.at * sr));

const writeWav = (file, data, rate) => {
  const b = Buffer.alloc(44 + data.length * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + data.length * 2, 4); b.write("WAVE", 8);
  b.write("fmt ", 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36); b.writeUInt32LE(data.length * 2, 40);
  for (let i = 0; i < data.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(data[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(file, b);
};
// Level the voice to RMS -18 dBFS over speech (samples above a floor), the reference music levels
// are set against; a soft knee keeps peaks under -1 dBFS.
{
  let sum = 0;
  let n = 0;
  for (const x of buf) if (Math.abs(x) > 0.01) { sum += x * x; n++; }
  const rms = n ? Math.sqrt(sum / n) : 0;
  if (rms > 0) {
    const g = Math.pow(10, -18 / 20) / rms;
    for (let i = 0; i < buf.length; i++) {
      const x = buf[i] * g;
      const a = Math.abs(x);
      buf[i] = a <= 0.7 ? x : Math.sign(x) * (0.7 + 0.19 * Math.tanh((a - 0.7) / 0.19));
    }
  }
}
const narrationPath = path.join(outDir, "narration.wav");
writeWav(narrationPath, buf, sr);
console.log(`wrote ${narrationPath} (${total.toFixed(2)} s)`);

// ---------- 2. Beats and caption pages ----------
const beats = lines.map((l, i) => ({
  index: i,
  say: l.say,
  show: l.show ?? l.say,
  start: +(i === 0 ? 0 : ranges[i].start).toFixed(3),
  end: +(i < lines.length - 1 ? ranges[i + 1].start : total).toFixed(3),
}));

const maxWords = script.captionWords ?? 3;
const captions = [];
lines.forEach((l, bi) => {
  const show = tokens(l.show ?? l.say);
  const spoken = words.filter((w) => w.beat === bi);
  if (!spoken.length) return;
  const tokTimes = showTimes(show, spoken);
  // Pages of up to maxWords, breaking early after punctuation.
  let page = [];
  const flush = () => {
    if (page.length) captions.push({ start: page[0].start, end: 0, tokens: page });
    page = [];
  };
  for (const tok of tokTimes) {
    page.push(tok);
    if (page.length >= maxWords || /[.,;:!?]$/.test(tok.text)) flush();
  }
  flush();
});
captions.forEach((p, i) => {
  const next = captions[i + 1];
  const lastEnd = p.tokens[p.tokens.length - 1].end + 0.25;
  p.end = +(next ? Math.min(next.start, Math.max(lastEnd, p.start + 0.4)) : lastEnd).toFixed(3);
});

writeJson("beats.json", beats);
writeJson("words.json", words);
writeJson("captions.json", captions);
const summary = { seconds: +total.toFixed(3), lines: lines.length, words: words.length, pages: captions.length, narration: true, timing: "voice model", voice, wav: narrationPath };
writeJson("narration.json", summary);
console.log(JSON.stringify(summary, null, 2));
