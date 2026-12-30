#!/usr/bin/env node
// Fill a story's voices/ with the reference WAVs tts-voice clones from: one per character per emotion the story uses.
// The references come from the shared voice library through inworld-tts, which makes each one at Inworld
// the first time any story asks for it and reuses it after that.
// Usage: node voice-kit.mjs <story-folder> [--voice slug=VoiceId]... [--only slug] [--emotions a,b]
//        [--model inworld-tts-2] [--script "text"] [--force] [--dry-run]
// Writes <story-folder>/voices/<slug>/<emotion>.wav, voices/<slug>/voice-kit.json and voices/index.html.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));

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

// A story keeps the copy it has, unless --force or the character was recast since it was copied.
export function needsCopy(job, { exists, kit, force }) {
  return force || !exists || (kit != null && kit.voice !== job.voice);
}

// The words a library reference reads, from the card beside it. Drama 3 needs them to clone from it.
export function transcriptOf(libraryPath) {
  const card = join(dirname(libraryPath), "voice.json");
  if (!existsSync(card)) return null;
  const c = JSON.parse(readFileSync(card, "utf8"));
  const r = c.references?.[basename(libraryPath, ".wav")];
  return (r && "script" in r ? r.script : c.script) ?? null;
}

// Ask the inworld-tts library for one voice's references; it makes only those it lacks.
function library(inworld, voice, emotions, { model, script, force, dryRun }) {
  const args = ["--reference", voice, "--emotion", emotions.join(","), "--model", model, "--json"];
  if (script) args.push("--script", script);
  if (force) args.push("--force");
  if (dryRun) args.push("--dry-run");
  // Windows cannot exec a .sh directly; Git Bash can.
  const [cmd, argv] = process.platform === "win32" ? ["bash", [inworld, ...args]] : [inworld, args];
  const r = spawnSync(cmd, argv, { encoding: "utf8" });
  // It prints one JSON line per reference as it goes, library hits first, so a failed call
  // still hands back the references it already had.
  const results = (r.stdout || "").split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l));
  const err = (r.stderr || "").trim().split("\n");
  const error = r.status === 0 ? null : err.filter((l) => l.startsWith("Error:")).pop() || err.pop() || r.error?.message || `exit ${r.status}`;
  return { results, error };
}

function parseArgs(argv) {
  const a = { overrides: {}, force: false, dryRun: false, script: null, model: null };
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
<h1>Voice kit</h1><p>One reference per character and emotion, all reading the same script. Listen for the mood; it carries into every line that uses the reference.</p>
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
  const kitOf = (slug) => { const f = join(outDir, slug, "voice-kit.json"); return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null; };
  const todo = jobs.filter((j) => needsCopy(j, { exists: existsSync(join(outDir, j.slug, `${j.emotion}.wav`)), kit: kitOf(j.slug), force: a.force }));
  console.log(`${jobs.length} references for ${new Set(jobs.map((j) => j.slug)).size} characters; ${todo.length} to copy into the story`);
  if (!todo.length && a.dryRun) return;

  const inworld = process.env.VOICE_KIT_INWORLD || join(HERE, "..", "..", "inworld-tts", "scripts", "inworld-tts.sh");
  if (todo.length && !existsSync(inworld)) {
    console.error(`error: inworld-tts.sh not found at ${inworld}. Install the inworld-tts skill beside voice-kit, or set VOICE_KIT_INWORLD.`);
    process.exit(3);
  }
  // One library call per voice and model; it bills only for references it does not have yet.
  const groups = new Map();
  for (const j of todo) { const k = `${j.voice}\0${j.model}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(j); }
  let failed = 0, billed = 0;
  const made = new Set();
  const recipe = new Map(); // story file -> library result, for voice-kit.json
  for (const group of groups.values()) {
    const { voice, model } = group[0];
    const emotions = [...new Set(group.map((j) => j.emotion))];
    const got = library(inworld, voice, emotions, { model, script: a.script, force: a.force, dryRun: a.dryRun });
    const byEmotion = new Map(got.results.map((r) => [r.emotion, r]));
    const lost = emotions.filter((e) => !byEmotion.has(e));
    if (got.error || lost.length) {
      failed += group.filter((j) => !byEmotion.has(j.emotion)).length;
      console.error(`  failed ${voice} (${lost.join(", ") || emotions.join(", ")}): ${got.error || "no result"}`);
    }
    for (const j of group) {
      const r = byEmotion.get(j.emotion);
      if (!r) continue;
      const where = r.status === "library" ? "from library" : a.dryRun ? `to make at Inworld, about ${r.chars} characters` : `made at Inworld, ${r.chars} characters`;
      if (r.status !== "library") billed += r.chars;
      if (a.dryRun) { console.log(`  ${j.slug}/${j.emotion}.wav  ${voice}  ${where}`); continue; }
      const out = join(outDir, j.slug, `${j.emotion}.wav`);
      mkdirSync(dirname(out), { recursive: true });
      copyFileSync(r.path, out);
      made.add(out);
      recipe.set(out, r);
      console.log(`  ${relative(folder, out)} (${r.seconds}s) ${where}`);
    }
  }
  console.log(a.dryRun ? `about ${billed} characters of Inworld TTS to make what the library lacks` : `${billed} characters of Inworld TTS billed`);
  if (a.dryRun) return;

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
      const r = recipe.get(file);
      references[j.emotion] = { file: `${j.emotion}.wav`, steering: r ? r.steering : null, delivery: r ? r.delivery : null, seconds: r?.seconds ?? seconds(file), library: r ? r.path : null, transcript: a.script || (r ? transcriptOf(r.path) : null) };
    }
    if (!existing && !Object.keys(references).length) continue; // nothing copied for this character yet
    const { kit, dropped } = mergeKit(existing, { version: 1, character: mine[0].character, slug, engine: "inworld", voice: mine[0].voice, model: mine[0].model, script: a.script || "default", references });
    if (dropped.length) console.error(`  warning: ${slug} was ${existing.voice}, now ${kit.voice}; remake ${dropped.join(", ")} (run without --emotions) so every reference is the same voice`);
    writeFileSync(kitFile, JSON.stringify(kit, null, 2) + "\n");
  }
  const kits = !existsSync(outDir) ? [] : readdirSync(outDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(outDir, d.name, "voice-kit.json")))
    .map((d) => JSON.parse(readFileSync(join(outDir, d.name, "voice-kit.json"), "utf8")));
  if (kits.length) {
    writeFileSync(join(outDir, "index.html"), page(kits));
    console.log(`wrote voice-kit.json per character and ${join(outDir, "index.html")}`);
  }
  if (failed) { console.error(`${failed} reference(s) failed; rerun to retry only those`); process.exit(1); }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
