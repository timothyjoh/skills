#!/usr/bin/env node
// Narration with word timings from a script file: local Kokoro voice, whisper.cpp alignment.
//
//   node narrate.mjs --script script.json --out <dir>        # voice + whisper word timings
//   node narrate.mjs --script script.json --out <dir> --estimate   # skip whisper; estimate word times
//   node narrate.mjs --script script.json --out <dir> --silent     # no voice: beats from each line's "seconds"
//   node narrate.mjs --list-voices
//   node narrate.mjs setup                                     # install the packages (runs on first use too)
//
// script.json:
//   { "voice": "af_heart", "speed": 1.0, "gap": 0.25, "tail": 1.2, "captionWords": 3,
//     "lines": [ { "say": "About twenty million men...", "show": "About 20 million men...", "pause": 0.4 } ] }
// "say" is what the voice reads (numbers as words); "show" is what captions print (digits).
//
// Writes <dir>/narration.wav (mono, levelled to -18 dBFS RMS), words.json, beats.json, captions.json
// and narration.json (the summary). Times are in seconds.
//
// Packages, the voice model and whisper.cpp live in $NARRATE_HOME (default ~/.cache/narrate):
// runtime/ (npm packages), models/ (Kokoro, about 90 MB), whisper/ (whisper.cpp and its model).
// NARRATE_WHISPER_MODEL picks the whisper model (default base.en). Needs Node 20+, npm and ffmpeg;
// building whisper.cpp needs a C compiler. Without whisper, word times are estimated.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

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
  return ["kokoro-js", "@remotion/install-whisper-cpp"].every((p) => fs.existsSync(path.join(RUNTIME, "node_modules", p, "package.json")));
}
function setup() {
  fs.mkdirSync(RUNTIME, { recursive: true });
  const want = fs.readFileSync(path.join(here, "runtime/package.json"), "utf8");
  const pj = path.join(RUNTIME, "package.json");
  const changed = !fs.existsSync(pj) || fs.readFileSync(pj, "utf8") !== want;
  if (changed) fs.writeFileSync(pj, want);
  if (changed || !runtimeReady()) {
    console.log(`installing narrate packages into ${RUNTIME} (about 300 MB, once)...`);
    execFileSync("npm", ["install", "--no-audit", "--no-fund", "--loglevel=error"], { cwd: RUNTIME, stdio: "inherit" });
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
  console.log(JSON.stringify({ home: HOME, runtime: RUNTIME, ready: runtimeReady() }));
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
if (!VOICES.includes(voice)) fail(`unknown voice "${voice}"; run --list-voices`);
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
const { env } = await load("@huggingface/transformers");
env.cacheDir = process.env.NARRATE_MODEL_DIR ?? MODELS;
const { KokoroTTS } = await load("kokoro-js");
console.log(`loading Kokoro (first run downloads about 90 MB to ${env.cacheDir})...`);
const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" });

// Trim leading/trailing near-silence so line boundaries are tight.
const trim = (pcm, sr) => {
  const th = 0.004;
  let a = 0;
  let b = pcm.length - 1;
  while (a < b && Math.abs(pcm[a]) < th) a++;
  while (b > a && Math.abs(pcm[b]) < th) b--;
  const pad = Math.round(0.03 * sr);
  return pcm.subarray(Math.max(0, a - pad), Math.min(pcm.length, b + pad));
};

let sr = 24000;
const chunks = [];
const ranges = [];
let cursor = 0.15; // a breath before the first word
for (const [i, line] of lines.entries()) {
  const out = await tts.generate(line.say, { voice, speed });
  sr = out.sampling_rate;
  const pcm = trim(out.audio, sr);
  const dur = pcm.length / sr;
  ranges.push({ start: cursor, end: cursor + dur });
  chunks.push({ at: cursor, pcm });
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

// ---------- 2. Word timings ----------
const tokens = (s) => s.split(/\s+/).filter(Boolean);
const estimateWords = () => {
  const out = [];
  lines.forEach((line, bi) => {
    const toks = tokens(line.say);
    const weights = toks.map((t) => 0.6 + t.replace(/[^\p{L}\p{N}]/gu, "").length);
    const sum = weights.reduce((a, b) => a + b, 0);
    let t = ranges[bi].start;
    const span = ranges[bi].end - ranges[bi].start;
    toks.forEach((tok, k) => {
      const d = (weights[k] / sum) * span;
      out.push({ text: tok, start: +t.toFixed(3), end: +(t + d).toFixed(3), beat: bi });
      t += d;
    });
  });
  return out;
};

let words = null;
let timing = "estimate";
if (!flag("estimate")) {
  try {
    const w = await load("@remotion/install-whisper-cpp");
    const dir = process.env.NARRATE_WHISPER_DIR ?? WHISPER;
    const version = "1.5.5";
    const model = process.env.NARRATE_WHISPER_MODEL ?? "base.en";
    await w.installWhisperCpp({ to: dir, version, printOutput: false });
    await w.downloadWhisperModel({ model, folder: dir, printOutput: false });
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "narrate-"));
    const wav16 = path.join(tmp, "narration-16k.wav");
    try {
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", narrationPath, "-ar", "16000", "-ac", "1", wav16]);
      const res = await w.transcribe({ inputPath: wav16, whisperPath: dir, whisperCppVersion: version, model, tokenLevelTimestamps: true, printOutput: false });
      const { captions } = w.toCaptions({ whisperCppOutput: res });
      // Whisper tokens are word pieces ("oct", "opus") plus punctuation and [BLANK_AUDIO]
      // markers. Flatten them to a stream of letters with times, then align the script's own
      // words to that stream, so words.json holds exactly the script's words.
      const normc = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
      const stream = [];
      let inTag = false;
      for (const c of captions) {
        const text = c.text;
        if (text.includes("[")) inTag = true;
        if (!inTag) for (const ch of normc(text)) stream.push({ ch, start: c.startMs / 1000, end: c.endMs / 1000 });
        if (text.includes("]")) inTag = false;
      }
      const aligned = [];
      let p = 0;
      let missed = 0;
      lines.forEach((l, bi) => {
        for (const tok of tokens(l.say)) {
          const n = normc(tok);
          let hit = -1;
          for (let q = p; n && q <= Math.min(stream.length - n.length, p + 80); q++) {
            let ok = true;
            for (let k = 0; k < n.length && ok; k++) ok = stream[q + k].ch === n[k];
            if (ok) { hit = q; break; }
          }
          if (hit >= 0) {
            aligned.push({ text: tok, start: stream[hit].start, end: stream[hit + n.length - 1].end, beat: bi });
            p = hit + n.length;
          } else {
            aligned.push({ text: tok, start: null, end: null, beat: bi });
            missed++;
          }
        }
      });
      const count = aligned.length;
      if (missed > count * 0.3) throw new Error(`could align only ${count - missed} of ${count} script words to the audio`);
      // Words whisper wrote differently ("3" for "three") get times interpolated from neighbours.
      aligned.forEach((x, i) => {
        if (x.start !== null) return;
        const prev = aligned.slice(0, i).reverse().find((y) => y.start !== null);
        const next = aligned.slice(i + 1).find((y) => y.start !== null);
        const a = prev ? prev.end : ranges[x.beat].start;
        const b = next ? next.start : ranges[x.beat].end;
        x.start = a;
        x.end = Math.max(a, b);
      });
      // Keep each word inside its own line's audio.
      words = aligned.map((x) => {
        const r = ranges[x.beat];
        const s = Math.min(Math.max(x.start, r.start), r.end);
        const e = Math.min(Math.max(x.end, s), r.end);
        return { text: x.text, start: +s.toFixed(3), end: +e.toFixed(3), beat: x.beat };
      });
      if (missed) console.warn(`note: ${missed} of ${count} words were interpolated (whisper spelled them differently)`);
      timing = `whisper ${model}`;
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  } catch (e) {
    console.warn(`whisper timings unavailable (${e.message ?? e}); falling back to estimated word times`);
    words = null;
  }
}
if (!words) words = estimateWords();

// ---------- 3. Beats and caption pages ----------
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
  const heard = words.filter((w) => w.beat === bi);
  if (!heard.length) return;
  // Map shown token k onto the heard word at the same relative position in the line.
  const tokTimes = show.map((text, k) => {
    const j = show.length === 1 ? 0 : Math.round((k * (heard.length - 1)) / (show.length - 1));
    return { text, start: heard[j].start, end: heard[j].end };
  });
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
const summary = { seconds: +total.toFixed(3), lines: lines.length, words: words.length, pages: captions.length, narration: true, timing, voice, wav: narrationPath };
writeJson("narration.json", summary);
console.log(JSON.stringify(summary, null, 2));
