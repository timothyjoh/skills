#!/usr/bin/env node
// Voice a screenplay story folder with Chatterbox: one clip per spoken line, then one MP3 per chapter
// and timeline.json with every line's start and end.
// Usage: node render-story.mjs <story-folder> [--chapter C01] [--redo L0030,L0040] [--fallback-voice default]
//        [--verify] [--cpu|--mps] [--dry-run]
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const RATE = 24000;

// Same table as the screenplay skill's story-format.md (Emotion and intensity).
export const INTENSITY = {
  calm: { exaggeration: 0.35, cfg: 0.5 },
  normal: { exaggeration: 0.5, cfg: 0.5 },
  heightened: { exaggeration: 0.7, cfg: 0.3 },
  intense: { exaggeration: 1.0, cfg: 0.3 },
};

// Seconds of silence after a line, unless the line sets its own `pause`.
export const GAPS = { sameSpeaker: 0.3, newSpeaker: 0.5, newScene: 1.2, lead: 0.3, tail: 0.8 };

const spoken = (l) => l.kind === "narration" || l.kind === "dialogue";

export function settings(line) {
  const level = INTENSITY[line.intensity ?? "normal"] ?? INTENSITY.normal;
  const exaggeration = line.exaggeration ?? level.exaggeration;
  return { emotion: line.emotion ?? "neutral", exaggeration, cfg_weight: exaggeration >= 0.7 ? 0.3 : level.cfg };
}

export function seedFor(id, take = 0) {
  return Number(id.replace(/\D/g, "")) + 7919 * take;
}

// One Chatterbox job per spoken line. kits maps character id -> voice-kit.json (with its folder).
// A reference remade under the same name must still re-render its lines, so its size and time count.
export function refStamp(file) {
  if (!file || !existsSync(file)) return "";
  const st = statSync(file);
  return `${st.size}:${Math.round(st.mtimeMs)}`;
}

export function jobsFor(story, kits, { takes = {}, fallback = null, audioDir, stamp = refStamp }) {
  const jobs = [];
  const missing = new Set();
  for (const s of story.scenes) for (const l of s.lines) {
    if (!spoken(l)) continue;
    const st = settings(l);
    const kit = kits[l.speaker];
    let ref = null;
    let used = st.emotion;
    if (kit) {
      const r = kit.references[st.emotion] || kit.references.neutral;
      if (!kit.references[st.emotion]) used = "neutral";
      ref = join(kit.dir, r.file);
    } else if (fallback === null) {
      missing.add(l.speaker);
      continue;
    } else if (fallback !== "default") {
      ref = fallback;
    }
    const take = takes[l.id] || 0;
    const job = { id: l.id, speaker: l.speaker, scene: s.id, text: l.text.trim(), out: join(audioDir, "lines", `${l.id}.wav`),
      exaggeration: st.exaggeration, cfg_weight: st.cfg_weight, temperature: 0.8, seed: seedFor(l.id, take), emotion: used };
    if (ref) job.ref = ref;
    job.hash = createHash("sha1").update(JSON.stringify([job.text, job.ref, stamp(job.ref), job.exaggeration, job.cfg_weight, job.seed])).digest("hex").slice(0, 12);
    jobs.push(job);
  }
  return { jobs, missing: [...missing] };
}

// The lines of a chapter, first_line to last_line inclusive, each tagged with its scene.
export function chapterLines(story, chapter) {
  const out = [];
  let inside = false;
  for (const s of story.scenes) for (const l of s.lines) {
    if (l.id === chapter.first_line) inside = true;
    if (inside) out.push({ ...l, scene: s.id });
    if (l.id === chapter.last_line) inside = false;
  }
  return out;
}

// Place a chapter's lines on a clock. durations maps line id -> seconds of audio. A visual line's
// panel starts with the first spoken line after it (at 0 for the chapter's opening panel).
export function layout(story, chapter, durations) {
  const lines = chapterLines(story, chapter);
  const sp = lines.filter(spoken);
  const out = { id: chapter.id, lines: [], visuals: [] };
  let t = GAPS.lead;
  for (const l of lines) {
    if (l.kind === "visual") { out.visuals.push({ id: l.id, scene: l.scene, start: null }); continue; }
    if (!spoken(l)) continue;
    for (const v of out.visuals) if (v.start === null) v.start = out.lines.length ? round(t) : 0;
    const d = durations[l.id] ?? 0;
    out.lines.push({ id: l.id, speaker: l.speaker, scene: l.scene, start: round(t), end: round(t + d) });
    const next = sp[sp.indexOf(l) + 1];
    t += d + (l.pause ?? (!next ? GAPS.tail : next.scene !== l.scene ? GAPS.newScene : next.speaker !== l.speaker ? GAPS.newSpeaker : GAPS.sameSpeaker));
  }
  for (const v of out.visuals) if (v.start === null) v.start = round(Math.max(0, t - GAPS.tail));
  out.seconds = round(t);
  return out;
}

const round = (x) => Math.round(x * 1000) / 1000;

function samples(file) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", file, "-f", "f32le", "-ac", "1", "-ar", String(RATE), "-"], { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(`ffmpeg could not read ${file}: ${r.stderr}`);
  return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4);
}

function writeMp3(chunks, totalSamples, out) {
  const all = new Float32Array(totalSamples);
  let at = 0;
  for (const c of chunks) { all.set(c, at); at += c.length; }
  const r = spawnSync("ffmpeg", ["-y", "-v", "error", "-f", "f32le", "-ar", String(RATE), "-ac", "1", "-i", "-", "-b:a", "128k", out],
    { input: Buffer.from(all.buffer), maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`ffmpeg could not write ${out}: ${r.stderr}`);
}

function transcribe(file, whisper, model) {
  const tmp = `${file}.16k.wav`;
  spawnSync("ffmpeg", ["-y", "-v", "error", "-i", file, "-ar", "16000", "-ac", "1", tmp]);
  const r = spawnSync(whisper, ["-m", model, "-f", tmp, "-nt", "-np"], { encoding: "utf8" });
  rmSync(tmp, { force: true });
  return (r.stdout || "").replace(/\s+/g, " ").trim();
}

// Whisper writes "$2.40" for "two dollars and forty cents", so numbers, units and the "and"
// between number words are left out of the comparison on both sides.
const NUMBER = /^(\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion|first|second|third)$/;
const UNIT = /^(dollars?|cents?|pounds?|percent|o'clock)$/;
export function words(t) {
  const raw = t.toLowerCase().replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter(Boolean);
  return raw.filter((w, i) => !NUMBER.test(w) && !UNIT.test(w) && !(w === "and" && (NUMBER.test(raw[i - 1] || "") || NUMBER.test(raw[i + 1] || ""))));
}
export function overlap(expected, heard) {
  const h = new Set(words(heard));
  const e = words(expected);
  return e.length ? e.filter((w) => h.has(w)).length / e.length : 1;
}

function parseArgs(argv) {
  const a = { redo: [], device: process.platform === "darwin" && process.arch === "arm64" ? "--mps" : "--cpu" };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--chapter") a.chapter = argv[++i];
    else if (k === "--redo") a.redo = argv[++i].split(",").map((x) => x.trim()).filter(Boolean);
    else if (k === "--fallback-voice") a.fallback = argv[++i];
    else if (k === "--verify") a.verify = true;
    else if (k === "--cpu" || k === "--mps") a.device = k;
    else if (k === "--dry-run") a.dryRun = true;
    else if (k === "-h" || k === "--help") a.help = true;
    else rest.push(k);
  }
  a.folder = rest[0];
  return a;
}

function main() {
  const a = parseArgs(process.argv.slice(2));
  if (a.help || !a.folder) {
    console.log("Usage: node render-story.mjs <story-folder> [--chapter C01] [--redo L0030,L0040] [--fallback-voice default|ref.wav] [--verify] [--cpu|--mps] [--dry-run]");
    process.exit(a.help ? 0 : 2);
  }
  const folder = resolve(a.folder);
  const story = JSON.parse(readFileSync(join(folder, "story.json"), "utf8"));
  const chaptersFile = join(folder, "chapters.json");
  if (!existsSync(chaptersFile)) { console.error("error: no chapters.json; run the screenplay builder first"); process.exit(2); }
  const chapters = JSON.parse(readFileSync(chaptersFile, "utf8")).chapters;
  const kits = {};
  for (const c of story.characters) {
    const f = join(folder, "voices", c.slug, "voice-kit.json");
    if (existsSync(f)) kits[c.id] = { ...JSON.parse(readFileSync(f, "utf8")), dir: dirname(f) };
  }
  const audioDir = join(folder, "audio");
  const manifestFile = join(audioDir, "manifest.json");
  const manifest = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, "utf8")) : { lines: {} };
  const takes = Object.fromEntries(Object.entries(manifest.lines).map(([id, m]) => [id, m.take || 0]));
  for (const id of a.redo) takes[id] = (takes[id] || 0) + 1;

  const { jobs: all, missing } = jobsFor(story, kits, { takes, fallback: a.fallback ?? null, audioDir });
  if (missing.length) {
    console.error(`error: no voices/<slug>/voice-kit.json for ${missing.join(", ")}. Make them with voice-kit, or pass --fallback-voice default (or a reference WAV) for the rest.`);
    process.exit(2);
  }
  const wanted = a.chapter ? chapters.filter((c) => c.id === a.chapter) : chapters;
  if (!wanted.length) { console.error(`error: no chapter ${a.chapter}`); process.exit(2); }
  const inChapters = new Set(wanted.flatMap((c) => chapterLines(story, c).map((l) => l.id)));
  const jobs = all.filter((j) => inChapters.has(j.id));
  mkdirSync(join(audioDir, "lines"), { recursive: true });
  // A line whose text, reference or settings changed since its clip was made is rendered again.
  let stale = 0;
  for (const j of jobs) {
    if (existsSync(j.out) && manifest.lines[j.id]?.hash !== j.hash) { rmSync(j.out); stale++; }
  }
  const todo = jobs.filter((j) => !existsSync(j.out));
  const emo = {};
  for (const j of jobs) emo[`${j.speaker}/${j.emotion}`] = (emo[`${j.speaker}/${j.emotion}`] || 0) + 1;
  console.log(`${jobs.length} spoken lines in ${wanted.length} chapter(s); ${todo.length} to render (${stale} changed since last time)`);
  console.log(`  references: ${Object.entries(emo).map(([k, n]) => `${k} ${n}`).join(", ")}`);
  if (a.dryRun) return;

  if (todo.length) {
    const tts = process.env.STORYTIME_TTS || join(HERE, "..", "..", "tts-voice", "scripts", "tts-voice.sh");
    if (!existsSync(tts)) { console.error(`error: tts-voice.sh not found at ${tts}. Install tts-voice beside storytime, or set STORYTIME_TTS.`); process.exit(3); }
    // Record each clip's hash before rendering: a run that is stopped partway keeps the clips it
    // finished, instead of the next run deleting them as changed.
    for (const j of todo) manifest.lines[j.id] = { hash: j.hash, take: takes[j.id] || 0, speaker: j.speaker, emotion: j.emotion };
    writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + "\n");
    const jobsFile = join(audioDir, "jobs.jsonl");
    writeFileSync(jobsFile, todo.map((j) => JSON.stringify({ text: j.text, out: j.out, ref: j.ref, exaggeration: j.exaggeration, cfg_weight: j.cfg_weight, temperature: j.temperature, seed: j.seed })).join("\n") + "\n");
    const started = Date.now();
    const r = spawnSync(tts, ["--batch", jobsFile, a.device], { stdio: ["ignore", "pipe", "inherit"], encoding: "utf8" });
    const done = (r.stdout || "").split("\n").filter(Boolean).map((x) => JSON.parse(x));
    const errors = done.filter((x) => x.status === "error");
    console.log(`  rendered ${done.filter((x) => x.status === "done").length} clips in ${Math.round((Date.now() - started) / 1000)} s`);
    for (const e of errors) console.error(`  failed ${e.out}: ${e.error}`);
    if (r.status !== 0 && !errors.length) { console.error("error: tts-voice --batch failed"); process.exit(3); }
  }
  for (const j of jobs) if (existsSync(j.out)) manifest.lines[j.id] = { hash: j.hash, take: takes[j.id] || 0, speaker: j.speaker, emotion: j.emotion };
  writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + "\n");
  const absent = jobs.filter((j) => !existsSync(j.out));
  if (absent.length) { console.error(`error: ${absent.length} line(s) have no clip (${absent.slice(0, 5).map((j) => j.id).join(", ")}); rerun to retry them`); process.exit(1); }

  // Join clips into chapter MP3s on a sample-exact clock.
  const timelineFile = join(folder, "timeline.json");
  const timeline = existsSync(timelineFile) ? JSON.parse(readFileSync(timelineFile, "utf8")) : { version: 1, chapters: [] };
  for (const c of wanted) {
    const pcm = {};
    const durations = {};
    const mine = new Set(chapterLines(story, c).map((l) => l.id));
    for (const j of jobs) {
      if (!mine.has(j.id)) continue;
      pcm[j.id] = samples(j.out);
      durations[j.id] = pcm[j.id].length / RATE;
    }
    const placed = layout(story, c, durations);
    const total = Math.round(placed.seconds * RATE);
    const chunks = [];
    let at = 0;
    for (const l of placed.lines) {
      const start = Math.round(l.start * RATE);
      chunks.push(new Float32Array(start - at), pcm[l.id]);
      at = start + pcm[l.id].length;
    }
    chunks.push(new Float32Array(Math.max(0, total - at)));
    const file = `audio/${c.id}.mp3`;
    writeMp3(chunks, chunks.reduce((n, x) => n + x.length, 0), join(folder, file));
    placed.file = file;
    timeline.chapters = timeline.chapters.filter((x) => x.id !== c.id).concat(placed).sort((x, y) => x.id.localeCompare(y.id));
    console.log(`  ${c.id}: ${file}, ${(placed.seconds / 60).toFixed(1)} min, ${placed.lines.length} lines, ${placed.visuals.length} panels`);
  }
  writeFileSync(timelineFile, JSON.stringify(timeline, null, 2) + "\n");
  console.log(`wrote ${timelineFile}`);

  if (a.verify) {
    const whisper = process.env.STORYTIME_WHISPER || join(process.env.HOME, ".cache", "narrate", "whisper", "main");
    const model = process.env.STORYTIME_WHISPER_MODEL || join(dirname(whisper), "ggml-base.en.bin");
    if (!existsSync(whisper) || !existsSync(model)) { console.error(`--verify needs whisper.cpp at ${whisper} with ${model} (set STORYTIME_WHISPER)`); process.exit(3); }
    const flagged = [];
    for (const j of jobs) {
      const heard = transcribe(j.out, whisper, model);
      const score = overlap(j.text, heard);
      if (score < 0.8) flagged.push({ id: j.id, score: Math.round(score * 100) / 100, text: j.text, heard });
    }
    writeFileSync(join(audioDir, "verify.json"), JSON.stringify({ checked: jobs.length, flagged }, null, 2) + "\n");
    console.log(`verify: ${jobs.length - flagged.length}/${jobs.length} lines heard as written`);
    for (const f of flagged) console.log(`  ${f.id} ${f.score}: expected "${f.text}" heard "${f.heard}"`);
    if (flagged.length) console.log(`  redo them with --redo ${flagged.map((f) => f.id).join(",")}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
