#!/usr/bin/env node
// Builds one start-frame prompt and one video prompt per shot from a film bible.
// Usage: node build-shots.mjs <story-folder> [--check]
// Reads <story>/bible.json, <story>/story.json when present, and <story>/shots/shots.json.
// Writes <story>/shots/prompts/<id>.frame.txt and <id>.video.txt, shots/manifest.json
// and shots/shots.md. Writes nothing when there is an error.
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SHOT_RE = /^SH\d{2}$/;
const SPEECH = ["in-video", "dubbed", "none"];
const NUM = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const FILTER_WORDS = ["kill", "kills", "killing", "killed", "stab", "stabs", "murder", "blood", "bloody", "gun", "guns", "corpse", "shoots", "shooting", "gore", "suicide"];
const TEXT_WORDS = ["reads", "lettering", "caption", "captions", "headline", "written", "spelled", "signage"];
const WORDS_PER_SECOND = 2.5;
const TAG_MAX_WORDS = 12;
const PROMPT_WARN_CHARS = 4000;
const EMOTION_WORD = { neutral: "evenly", warm: "warmly", happy: "brightly", excited: "excitedly", sad: "sadly", angry: "sharply", afraid: "fearfully", whisper: "in a whisper" };

const str = (v) => typeof v === "string" && v.trim().length > 0;
const words = (s) => (String(s).match(/[A-Za-z0-9']+/g) || []);
const dot = (t) => t.trim().replace(/[.!?]?$/, (m) => m || ".");
const cap = (t) => t.trim().charAt(0).toUpperCase() + t.trim().slice(1);
const first = (c) => c.name.split(" ")[0];

export function load(dir) {
  const read = (p) => JSON.parse(readFileSync(join(dir, p), "utf8"));
  const bible = read("bible.json");
  const story = existsSync(join(dir, "story.json")) ? read("story.json") : null;
  const shots = read(join("shots", "shots.json"));
  return { bible, story, shots };
}

function storyLines(story) {
  const m = new Map();
  if (!story) return m;
  for (const s of story.scenes || []) for (const l of s.lines || []) m.set(l.id, l);
  return m;
}

// Resolve every moment to {action, speaker, text, delivery} or {action}.
export function resolveMoments(shot, story) {
  const lines = storyLines(story);
  return (shot.moments || []).map((m) => {
    if (m.line) {
      const l = lines.get(m.line);
      if (!l) return { action: m.action, missing: m.line };
      const delivery = m.delivery || l.direction || deliveryFrom(l.emotion, l.intensity);
      return { action: m.action, speaker: l.speaker, text: l.text, delivery, line: m.line };
    }
    if (m.say) return { action: m.action, speaker: m.say.speaker, text: m.say.text, delivery: m.say.delivery || "evenly" };
    return { action: m.action };
  });
}

export function deliveryFrom(emotion, intensity) {
  const base = EMOTION_WORD[emotion] || "evenly";
  if (intensity === "calm") return `quietly, ${base}`;
  if (intensity === "intense") return `with full force, ${base}`;
  return base;
}

export function validate({ bible, story, shots }, dir = null) {
  const errors = [];
  const warnings = [];
  const err = (m) => errors.push(m);
  const warn = (m) => warnings.push(m);
  if (shots.version !== 1) err(`shots.json: version must be 1`);
  const chars = new Map((bible.characters || []).map((c) => [c.id, c]));
  const beatIds = new Set(((bible.story || {}).beats || []).map((b) => b.id));
  const lines = storyLines(story);
  const eng = shots.engine || {};
  if (!Number.isFinite(eng.max_seconds) || eng.max_seconds <= 0) err(`shots.json: engine.max_seconds must be a positive number`);
  if (!SPEECH.includes(eng.speech)) err(`shots.json: engine.speech must be one of ${SPEECH.join(", ")}`);
  if (!str(shots.style)) err(`shots.json: "style" is required (for example "Photorealistic film still, 35mm")`);
  const tags = shots.tags || {};
  for (const [id, t] of Object.entries(tags)) {
    if (!chars.has(id)) err(`tags: ${id} is not a character in bible.json`);
    if (!str(t)) err(`tags: ${id} needs a description`);
    else if (words(t).length > TAG_MAX_WORDS) warn(`tags: ${id} is ${words(t).length} words; a tag picks the person out in ${TAG_MAX_WORDS} words or fewer, the constant line carries the rest`);
  }
  const list = Array.isArray(shots.shots) ? shots.shots : [];
  if (!list.length) err(`shots.json: at least one shot is required`);
  const seen = new Set();
  let prev = "";
  const coveredBeats = new Set();
  const coveredLines = new Set();
  let total = 0;
  const names = [...chars.values()].map(first).filter((n) => n.length > 1);
  const influences = (((bible.world || {}).influences) || []).flatMap((f) => (String(f.work).match(/\b[A-Z][A-Za-z'-]{3,}\b/g) || []))
    .filter((n) => !["The", "With", "From", "Films", "Film", "Paintings", "Painting", "Photos", "Photographs"].includes(n));

  for (const [i, s] of list.entries()) {
    const at = `shots[${i}]${s && s.id ? ` ${s.id}` : ""}`;
    if (!str(s.id) || !SHOT_RE.test(s.id)) err(`${at}: id must look like SH01`);
    if (seen.has(s.id)) err(`${at}: duplicate id`);
    if (str(s.id) && s.id <= prev) err(`${at}: shot ids must rise in film order`);
    seen.add(s.id); prev = s.id || prev;
    if (!Number.isFinite(s.seconds) || s.seconds <= 0) err(`${at}: seconds must be a positive number`);
    else {
      total += s.seconds;
      if (Number.isFinite(eng.max_seconds) && s.seconds > eng.max_seconds) err(`${at}: ${s.seconds} s is over the engine's ${eng.max_seconds} s; split the shot`);
    }
    for (const b of s.beats || []) { if (!beatIds.has(b)) err(`${at}: beat ${b} is not in bible.json`); coveredBeats.add(b); }
    if (!Array.isArray(s.beats) || !s.beats.length) err(`${at}: "beats" names the bible beats this shot plays`);
    if (!Array.isArray(s.cast)) err(`${at}: "cast" lists the character ids on screen ([] for none)`);
    for (const c of s.cast || []) {
      if (!chars.has(c)) err(`${at}: cast ${c} is not a character in bible.json`);
      else if (!str(tags[c])) err(`${at}: ${c} is on screen but has no entry in "tags"`);
    }
    if (!str(s.camera)) err(`${at}: "camera" is required`);
    if (!str(s.frame)) err(`${at}: "frame" (the start frame still) is required`);
    if (!Array.isArray(s.moments) || !s.moments.length) err(`${at}: at least one moment`);
    else if (s.moments.length > NUM.length) err(`${at}: at most ${NUM.length} moments`);
    let spoken = 0;
    for (const [j, m] of (s.moments || []).entries()) {
      const mat = `${at}.moments[${j}]`;
      if (!str(m.action)) err(`${mat}: "action" is required`);
      if (m.line && m.say) err(`${mat}: use "line" or "say", not both`);
      if (m.line) {
        if (!story) err(`${mat}: "line" needs story.json in the story folder`);
        else if (!lines.has(m.line)) err(`${mat}: line ${m.line} is not in story.json`);
        else {
          const l = lines.get(m.line);
          if (l.kind !== "dialogue") err(`${mat}: line ${m.line} is ${l.kind}; only dialogue is spoken on screen`);
          else if (!(s.cast || []).includes(l.speaker)) err(`${mat}: ${l.speaker} speaks ${m.line} but is not in this shot's cast`);
          coveredLines.add(m.line);
          spoken += words(l.text).length;
        }
      }
      if (m.say) {
        if (!str(m.say.speaker) || !str(m.say.text)) err(`${mat}: say needs speaker and text`);
        else if (!(s.cast || []).includes(m.say.speaker)) err(`${mat}: ${m.say.speaker} speaks but is not in this shot's cast`);
        else spoken += words(m.say.text).length;
      }
      if (str(m.action)) {
        for (const n of names) if (new RegExp(`\\b${n}\\b`).test(m.action)) warn(`${mat}: action names "${n}"; the video model does not know names, use the tag`);
      }
    }
    if (Number.isFinite(s.seconds) && spoken > s.seconds * WORDS_PER_SECOND) warn(`${at}: ${spoken} spoken words in ${s.seconds} s; more than ${WORDS_PER_SECOND} words a second sounds rushed`);
    if (eng.speech === "none" && spoken) warn(`${at}: engine.speech is "none" but the shot has dialogue`);
    const text = [s.frame, s.camera, s.sound, ...(s.moments || []).map((m) => m.action)].filter(str).join(" ");
    const ws = words(text.toLowerCase());
    const hit = FILTER_WORDS.filter((x) => ws.includes(x));
    if (hit.length) warn(`${at}: uses "${hit.join('", "')}"; filters often refuse it. Show the moment without the violent word`);
    const tw = TEXT_WORDS.filter((x) => ws.includes(x));
    if (tw.length) warn(`${at}: asks for readable text; image and video models misspell it`);
    for (const n of influences) if (new RegExp(`\\b${n}\\b`).test(text)) warn(`${at}: names the influence "${n}"; describe what you take from it instead`);
  }
  for (const b of beatIds) if (!coveredBeats.has(b)) warn(`bible beat ${b} is in no shot`);
  if (story) for (const [id, l] of lines) if (l.kind === "dialogue" && !coveredLines.has(id)) warn(`story line ${id} (dialogue) is in no shot`);
  const runtime = bible.runtime_seconds;
  if (Number.isFinite(runtime) && total && (total < runtime * 0.75 || total > runtime * 1.25)) warn(`shots add up to ${total} s against a ${runtime} s target`);

  if (!errors.length) {
    for (const s of list) {
      const p = videoPrompt({ bible, story, shots }, s);
      if (p.length > PROMPT_WARN_CHARS) warn(`${s.id}: video prompt is ${p.length} characters; check the engine's limit`);
    }
  }
  return { errors, warnings, total };
}

// One constant line per character on screen, led by the look tag rather than
// the name: the video model never learns who "Mara" is.
function castConstants(bible, shots, cast) {
  return cast.map((id) => {
    const c = bible.characters.find((x) => x.id === id);
    return `${cap(shots.tags[id])}: ${c.constant.trim()}`;
  }).join("\n");
}

function worldRules(bible) {
  return ["location", "light", "colour", "objects", "camera", "never"].map((k) => bible.world[k].trim()).join("\n\n");
}

export function videoPrompt({ bible, story, shots }, s) {
  const ms = resolveMoments(s, story);
  const music = s.music ? "" : ", no music, no score";
  const form = str(s.form) ? s.form.trim()
    : ms.length === 1 ? `One continuous ${s.seconds} second shot, no cuts${music}.`
    : `One continuous ${s.seconds} second piece in ${NUM[ms.length - 1]} beats, no cuts${music}.`;
  const out = [form, ""];
  ms.forEach((m, i) => {
    const lead = ms.length === 1 ? "" : `Beat ${NUM[i]}: `;
    out.push(`${lead}${dot(m.action)}`);
    if (m.text) {
      const who = cap(shots.tags[m.speaker]);
      out.push("", `${who} says, ${m.delivery.trim()}:`, "", `"${m.text.trim()}"`);
    }
    out.push("");
  });
  const voices = str(s.voices) ? ` ${dot(s.voices)}` : "";
  out.push(`${dot(cap(bible.world.summary))} Camera: ${dot(s.camera)}${voices}`);
  const sound = str(s.sound) ? s.sound : bible.world.sound;
  let soundLine = `Sound: ${dot(sound)}`;
  if (!s.music && !/no music/i.test(soundLine)) soundLine += " No music. No score.";
  const consts = castConstants(bible, shots, s.cast);
  out.push(soundLine, "", ...(consts ? [consts, ""] : []), worldRules(bible), "");
  return out.join("\n");
}

export function framePrompt({ bible, shots }, s) {
  const p = bible.production || {};
  const aspect = (p.format && p.format.aspect) || "16:9";
  return [
    `${dot(shots.style)} ${aspect} frame. ${dot(s.frame)}`,
    "",
    ...(s.cast.length ? [castConstants(bible, shots, s.cast), ""] : []),
    worldRules(bible),
    "",
    "One single frame, no text and no labels.",
    "",
  ].join("\n");
}

export function manifest({ bible, story, shots }, dir = null) {
  const p = bible.production || {};
  const fm = p.format || {};
  const spokeIn = new Map();
  const entries = [];
  for (const s of shots.shots) {
    const ms = resolveMoments(s, story);
    const speakers = [...new Set(ms.filter((m) => m.text).map((m) => m.speaker))];
    const images = [];
    for (const id of s.cast) {
      const c = bible.characters.find((x) => x.id === id);
      const path = `characters/${c.slug}/images/turnaround.png`;
      images.push({ role: `${id} reference sheet`, path, exists: dir ? existsSync(join(dir, path)) : null });
    }
    const frame = `shots/frames/${s.id}.png`;
    images.unshift({ role: "start frame", path: frame, exists: dir ? existsSync(join(dir, frame)) : null });
    const video = [];
    if (shots.engine.speech === "in-video") {
      for (const sp of speakers) if (spokeIn.has(sp)) video.push({ role: `${sp} voice reference`, path: `shots/clips/${spokeIn.get(sp)}.mp4` });
    }
    for (const sp of speakers) if (!spokeIn.has(sp)) spokeIn.set(sp, s.id);
    entries.push({
      id: s.id, seconds: s.seconds, beats: s.beats, cast: s.cast,
      aspect: fm.aspect, fps: fm.fps, resolution: fm.resolution,
      speech: shots.engine.speech, speakers,
      frame_prompt: `shots/prompts/${s.id}.frame.txt`,
      video_prompt: `shots/prompts/${s.id}.video.txt`,
      references: { images, video },
      output: `shots/clips/${s.id}.mp4`,
    });
  }
  return { version: 1, video_engine: p.video || { engine: "decide later" }, image_engine: p.image || null, shots: entries };
}

export function shotsMarkdown(ctx, man) {
  const { bible } = ctx;
  const out = [`# Shots: ${bible.title}`, "", "<!-- Generated by build-shots.mjs from shots/shots.json. Edit shots.json, then rebuild. -->", ""];
  const total = man.shots.reduce((a, s) => a + s.seconds, 0);
  const ve = man.video_engine;
  out.push(`${man.shots.length} shots, ${total} s (target ${bible.runtime_seconds} s). Video engine: ${ve.engine}${ve.where ? ` (${ve.where})` : ""}. Speech: ${ctx.shots.engine.speech}.`, "");
  out.push("| Shot | Seconds | Beats | Cast | Speaks | References |", "|---|---|---|---|---|---|");
  for (const s of man.shots) {
    const refs = [...s.references.images, ...s.references.video].map((r) => `${r.path}${r.exists === false ? " (missing)" : ""}`).join("<br>");
    out.push(`| ${s.id} | ${s.seconds} | ${s.beats.join(", ")} | ${s.cast.join(", ") || "none"} | ${s.speakers.join(", ") || ""} | ${refs} |`);
  }
  out.push("");
  return out.join("\n");
}

function main() {
  const args = process.argv.slice(2);
  const dir = args.find((a) => !a.startsWith("--"));
  if (!dir) { console.error("usage: build-shots.mjs <story-folder> [--check]"); process.exit(2); }
  for (const f of ["bible.json", join("shots", "shots.json")]) {
    if (!existsSync(join(dir, f))) { console.error(`missing ${join(dir, f)}`); process.exit(2); }
  }
  let ctx;
  try { ctx = load(dir); } catch (e) { console.error(`cannot read the story folder: ${e.message}`); process.exit(2); }
  const { errors, warnings, total } = validate(ctx, dir);
  for (const m of errors) console.log(`error: ${m}`);
  for (const m of warnings) console.log(`warning: ${m}`);
  if (errors.length) { console.log(`\n${errors.length} error(s); nothing written.`); process.exit(1); }
  const man = manifest(ctx, dir);
  if (!args.includes("--check")) {
    const pdir = join(dir, "shots", "prompts");
    mkdirSync(pdir, { recursive: true });
    for (const s of ctx.shots.shots) {
      writeFileSync(join(pdir, `${s.id}.frame.txt`), framePrompt(ctx, s));
      writeFileSync(join(pdir, `${s.id}.video.txt`), videoPrompt(ctx, s));
    }
    writeFileSync(join(dir, "shots", "manifest.json"), JSON.stringify(man, null, 2) + "\n");
    writeFileSync(join(dir, "shots", "shots.md"), shotsMarkdown(ctx, man));
    console.log(`wrote ${ctx.shots.shots.length * 2} prompts, manifest.json and shots.md in ${join(dir, "shots")}`);
  }
  const missing = man.shots.flatMap((s) => s.references.images).filter((r) => r.exists === false && !r.path.startsWith("shots/frames/")).map((r) => r.path);
  console.log(`\n${ctx.bible.title}: ${man.shots.length} shots, ${total} s against ${ctx.bible.runtime_seconds} s, ${warnings.length} warning(s).`);
  if (missing.length) console.log(`Reference sheets not made yet: ${[...new Set(missing)].join(", ")}`);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
