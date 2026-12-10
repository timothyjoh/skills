#!/usr/bin/env node
// Make Chatterbox reference WAVs with Inworld: one per character per emotion the story uses.
// Usage: node voice-kit.mjs <story-folder> [--voice slug=VoiceId]... [--only slug] [--emotions a,b]
//        [--model inworld-tts-2] [--script "text"] [--force] [--dry-run]
// Writes <story-folder>/voices/<slug>/<emotion>.wav, voices/<slug>/voice-kit.json and voices/index.html.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));

// A neutral script with questions, a list, numbers spoken as words and a thank-you, about ten
// seconds read aloud. Chatterbox listens to the first ten seconds or so of a reference.
export const REFERENCE_SCRIPT =
  "Please bring the yellow folder, two pens, and your badge to the fourth floor. Did the train leave at a quarter past six, or seven? Thank you, I'll check the weather report.";

// Inworld TTS-2 steering per emotion. neutral uses the stable delivery and no steering.
// Judged by ear after Chatterbox cloning (Dec 2026): excited, sad, happy, angry, afraid and whisper
// carry over; "[say warmly, with gentle affection]" sounded like neutral, so warm uses a stronger cue.
export const STEERING = {
  neutral: null,
  warm: "[say with deep warmth and kindness, as if comforting a dear old friend]",
  happy: "[say happily, smiling as you speak]",
  excited: "[say excitedly, bursting with joy and energy]",
  sad: "[say sadly, voice heavy with grief, close to tears]",
  angry: "[say angrily, voice tight with fury]",
  afraid: "[say fearfully, voice shaking]",
  whisper: "[whisper]",
};

export function emotionsBySpeaker(story) {
  const used = new Map(story.characters.map((c) => [c.id, new Set(["neutral"])]));
  for (const s of story.scenes) for (const l of s.lines) {
    if (l.kind === "visual" || !used.has(l.speaker)) continue;
    used.get(l.speaker).add(l.emotion || "neutral");
  }
  return used;
}

// The voice each character was cast with: casting-options.json's chosen round and label.
export function castVoices(options) {
  const out = {};
  for (const [slug, c] of Object.entries(options?.characters || {})) {
    if (!c.chosen?.voice) continue;
    const round = (c.rounds || []).find((r) => r.round === c.chosen.round);
    const v = round?.voices?.find((x) => x.label === c.chosen.voice);
    if (v) out[slug] = { engine: v.engine, voice: v.voice, model: v.model };
  }
  return out;
}

export function plan(story, { cast = {}, overrides = {}, only = null, emotions = null } = {}) {
  const used = emotionsBySpeaker(story);
  const jobs = [];
  const missing = [];
  for (const c of story.characters) {
    if (only && c.slug !== only) continue;
    const list = emotions || [...used.get(c.id)];
    if (!emotions && !story.scenes.some((s) => s.lines.some((l) => l.speaker === c.id))) continue;
    const pick = overrides[c.slug] ? { engine: "inworld", voice: overrides[c.slug] } : cast[c.slug];
    if (!pick) { missing.push(c.slug); continue; }
    if (pick.engine && pick.engine !== "inworld") { missing.push(`${c.slug} (cast with ${pick.engine}, not inworld)`); continue; }
    for (const e of list) {
      if (!(e in STEERING)) throw new Error(`unknown emotion ${e}; use one of ${Object.keys(STEERING).join(", ")}`);
      jobs.push({ character: c.id, slug: c.slug, emotion: e, voice: pick.voice, model: pick.model || "inworld-tts-2" });
    }
  }
  return { jobs, missing };
}

// Merge this run's references into the kit already on disk, so a run limited by --emotions or
// --only keeps the rest. References made with a different voice are dropped, with their names.
export function mergeKit(existing, kit) {
  if (!existing) return { kit, dropped: [] };
  if (existing.voice !== kit.voice) return { kit, dropped: Object.keys(existing.references || {}).filter((e) => !(e in kit.references)) };
  return { kit: { ...kit, references: { ...existing.references, ...kit.references } }, dropped: [] };
}

export function requestText(script, emotion) {
  return STEERING[emotion] ? `${STEERING[emotion]} ${script}` : script;
}

function parseArgs(argv) {
  const a = { overrides: {}, force: false, dryRun: false, script: REFERENCE_SCRIPT, model: null };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--voice") { const [s, v] = argv[++i].split("="); a.overrides[s] = v; }
    else if (k === "--only") a.only = argv[++i];
    else if (k === "--emotions") a.emotions = argv[++i].split(",").map((x) => x.trim()).filter(Boolean);
    else if (k === "--model") a.model = argv[++i];
    else if (k === "--script") a.script = argv[++i];
    else if (k === "--force") a.force = true;
    else if (k === "--dry-run") a.dryRun = true;
    else if (k === "-h" || k === "--help") { a.help = true; }
    else rest.push(k);
  }
  a.folder = rest[0];
  return a;
}

function seconds(file) {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
  return Math.round(parseFloat(r.stdout) * 10) / 10;
}

function page(kits) {
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const rows = kits.map((k) => `<tr><th>${esc(k.character)}<small>${esc(k.voice)}</small></th>${Object.entries(k.references)
    .map(([e, r]) => `<td><b>${e}</b><audio controls preload="none" src="${esc(`${k.slug}/${r.file}`)}"></audio><small>${r.seconds}s</small></td>`).join("")}</tr>`).join("\n");
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Voice kit</title>
<style>:root{color-scheme:light dark;--bg:#fafaf7;--fg:#1d1d1b;--mute:#6b6b66}@media (prefers-color-scheme:dark){:root{--bg:#161615;--fg:#eceae4;--mute:#9a978f}}
body{background:var(--bg);color:var(--fg);font:15px/1.4 system-ui,sans-serif;margin:0;padding:16px}table{border-collapse:collapse}th,td{padding:8px;vertical-align:top;text-align:left}
th small,td small{display:block;color:var(--mute);font-weight:400}td b{display:block;font-weight:600}audio{width:220px}.wrap{overflow-x:auto}</style>
<h1>Voice kit</h1><p>One reference per character and emotion, all reading the same script. Listen for the mood; Chatterbox copies it into every line that uses the reference.</p>
<div class="wrap"><table>${rows}</table></div>`;
}

function main() {
  const a = parseArgs(process.argv.slice(2));
  if (a.help || !a.folder) {
    console.log("Usage: node voice-kit.mjs <story-folder> [--voice slug=VoiceId]... [--only slug] [--emotions a,b] [--model M] [--script TEXT] [--force] [--dry-run]");
    process.exit(a.help ? 0 : 2);
  }
  const folder = resolve(a.folder);
  const storyFile = join(folder, "story.json");
  let story;
  if (existsSync(storyFile)) story = JSON.parse(readFileSync(storyFile, "utf8"));
  else if (a.emotions && Object.keys(a.overrides).length) {
    // No story: one character per --voice, with the emotions given.
    story = { characters: Object.keys(a.overrides).map((s) => ({ id: s.toUpperCase(), slug: s })), scenes: [] };
  } else {
    console.error(`error: no story.json in ${folder}; without one, pass --voice slug=VoiceId and --emotions`);
    process.exit(2);
  }
  const optionsFile = join(folder, "casting", "casting-options.json");
  const cast = existsSync(optionsFile) ? castVoices(JSON.parse(readFileSync(optionsFile, "utf8"))) : {};
  const { jobs, missing } = plan(story, { cast, overrides: a.overrides, only: a.only, emotions: a.emotions });
  if (missing.length) {
    console.error(`error: no Inworld voice for: ${missing.join(", ")}. Run casting, or pass --voice slug=VoiceId for each.`);
    process.exit(2);
  }
  if (a.model) for (const j of jobs) j.model = a.model;
  const outDir = join(folder, "voices");
  const todo = jobs.filter((j) => a.force || !existsSync(join(outDir, j.slug, `${j.emotion}.wav`)));
  const chars = todo.reduce((n, j) => n + requestText(a.script, j.emotion).length, 0);
  console.log(`${jobs.length} references for ${new Set(jobs.map((j) => j.slug)).size} characters; ${todo.length} to make, about ${chars} characters of Inworld TTS`);
  for (const j of todo) console.log(`  ${j.slug}/${j.emotion}.wav  ${j.voice}  ${STEERING[j.emotion] || "(stable delivery, no steering)"}`);
  if (a.dryRun) return;

  const inworld = process.env.VOICE_KIT_INWORLD || join(HERE, "..", "..", "inworld-tts", "scripts", "inworld-tts.sh");
  if (todo.length && !existsSync(inworld)) {
    console.error(`error: inworld-tts.sh not found at ${inworld}. Install the inworld-tts skill beside voice-kit, or set VOICE_KIT_INWORLD.`);
    process.exit(3);
  }
  if (todo.length && !process.env.INWORLD_API_KEY) {
    console.error("error: INWORLD_API_KEY is not set");
    process.exit(3);
  }
  const tmp = mkdtempSync(join(tmpdir(), "voice-kit-"));
  let failed = 0;
  const made = new Set();
  for (const j of todo) {
    const dir = join(outDir, j.slug);
    mkdirSync(dir, { recursive: true });
    const raw = join(tmp, `${j.slug}-${j.emotion}.wav`);
    const args = [requestText(a.script, j.emotion), "--voice", j.voice, "--model", j.model, "--format", "wav", "-o", raw];
    if (j.emotion === "neutral" && j.model.startsWith("inworld-tts-2")) args.push("--delivery", "stable");
    const r = spawnSync(inworld, args, { encoding: "utf8" });
    if (r.status !== 0 || !existsSync(raw)) {
      failed++;
      console.error(`  failed ${j.slug}/${j.emotion}: ${(r.stderr || r.stdout || "").trim().split("\n").slice(-3).join(" ")}`);
      continue;
    }
    // Mono 24 kHz, Chatterbox's own rate.
    const out = join(dir, `${j.emotion}.wav`);
    const f = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", raw, "-ac", "1", "-ar", "24000", out], { encoding: "utf8" });
    if (f.status !== 0) { failed++; console.error(`  ffmpeg failed for ${out}: ${f.stderr}`); continue; }
    made.add(out);
    const s = seconds(out);
    console.log(`  made ${relative(folder, out)} (${s}s)${s < 5 ? "  warning: under 5 s; Chatterbox clones better from 8 to 12 s" : ""}`);
  }
  rmSync(tmp, { recursive: true, force: true });

  // voice-kit.json per character: this run's references merged into the kit on disk.
  for (const slug of new Set(jobs.map((j) => j.slug))) {
    const mine = jobs.filter((j) => j.slug === slug);
    const kitFile = join(outDir, slug, "voice-kit.json");
    const existing = existsSync(kitFile) ? JSON.parse(readFileSync(kitFile, "utf8")) : null;
    const references = {};
    for (const j of mine) {
      const file = join(outDir, slug, `${j.emotion}.wav`);
      // A file not made in this run keeps the entry recorded when it was made.
      if (!existsSync(file) || (!made.has(file) && existing?.references?.[j.emotion])) continue;
      references[j.emotion] = { file: `${j.emotion}.wav`, steering: STEERING[j.emotion], delivery: j.emotion === "neutral" ? "stable" : "balanced", seconds: seconds(file) };
    }
    const { kit, dropped } = mergeKit(existing, { version: 1, character: mine[0].character, slug, engine: "inworld", voice: mine[0].voice, model: mine[0].model, script: a.script, references });
    if (dropped.length) console.error(`  warning: ${slug} was ${existing.voice}, now ${kit.voice}; remake ${dropped.join(", ")} (run without --emotions) so every reference is the same voice`);
    writeFileSync(kitFile, JSON.stringify(kit, null, 2) + "\n");
  }
  const kits = readdirSync(outDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(outDir, d.name, "voice-kit.json")))
    .map((d) => JSON.parse(readFileSync(join(outDir, d.name, "voice-kit.json"), "utf8")));
  writeFileSync(join(outDir, "index.html"), page(kits));
  console.log(`wrote voice-kit.json per character and ${join(outDir, "index.html")}`);
  if (failed) { console.error(`${failed} reference(s) failed; rerun to retry only those`); process.exit(1); }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
