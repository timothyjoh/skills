#!/usr/bin/env node
// Check story.json and write screenplay.fountain, story.script and chapters.json beside it.
// Usage: node build-screenplay.mjs <story.json> [--check] [--chapter-minutes 5] [--plain-tags] [--renumber]
import { readFileSync, writeFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const EMOTIONS = ["neutral", "warm", "happy", "excited", "sad", "angry", "afraid", "whisper"];
export const INTENSITY = {
  calm: { exaggeration: 0.35, cfg: 0.5 },
  normal: { exaggeration: 0.5, cfg: 0.5 },
  heightened: { exaggeration: 0.7, cfg: 0.3 },
  intense: { exaggeration: 1.0, cfg: 0.3 },
};
const KINDS = ["narration", "dialogue", "visual"];
const ROLES = ["narrator", "main", "supporting", "minor"];
const ORIGINS = ["quote", "adapted", "invented"];
const SOURCE_KINDS = ["fiction", "news", "blog", "essay", "transcript", "other"];
const HEADING = /^(INT\.\/EXT\.|INT\.|EXT\.|I\/E\.?) .+ - .+$/;
const LINE_ID = /^L(\d{4,})$/;
const SCENE_ID = /^S(\d{2,})$/;
const CHAR_ID = /^[A-Z][A-Z0-9_]*$/;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const WARN_CHARS = 250;
const MAX_CHARS = 400;
const MIN_CHARS = 12;
const ABBREVIATION = /(^|[^A-Za-z])(Mr|Mrs|Ms|Dr|St|Jr|Sr|Mt|Ft|Prof|Capt|Lt|Sgt|Gen|vs|etc|e\.g|i\.e|a\.m|p\.m|A\.M|P\.M)\./;
const GARMENT = /\b(hats?|bonnets?|caps?|helmets?|hoods?|veils?|coats?|overcoats?|jackets?|cloaks?|robes?|shawls?|scarf|scarves|aprons?|gloves?|mittens?|boots?|uniforms?|sweaters?|hoodies?|necklaces?|vests?)\b/gi;
const LINE_GAP_SECONDS = 0.4;

const spoken = (l) => l.kind === "narration" || l.kind === "dialogue";
const words = (t) => (t.match(/[A-Za-z0-9À-ɏ'’]+/g) || []).length;

const NUMBER_WORDS = new Set(("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen " +
  "sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion").split(" "));
// Words for comparing quotes: lower case, no punctuation, and any number (1958, 31,000, "nineteen fifty-eight") as "#".
const toWords = (t) => t.toLowerCase().replace(/[‘’]/g, "'").replace(/[^a-z0-9']+/g, " ").split(" ")
  .map((w) => w.replace(/^'+|'+$/g, "")).filter(Boolean)
  .map((w) => (/^\d+$/.test(w) || NUMBER_WORDS.has(w) ? "#" : w))
  .filter((w, i, a) => !(w === "#" && a[i - 1] === "#"));
const TAG_GAP = 12;
// A quote passes when each phrase (split at punctuation) appears word for word in the source, in order,
// with at most TAG_GAP source words between phrases (room for a removed speech tag such as "said Theo").
export function quoteFound(text, source) {
  const phrases = text.split(/[.,;:!?\u2013\u2014()"“”]+|\s-\s|--/).map(toWords).filter((p) => p.length);
  if (!phrases.length) return true;
  return [source, dropSpeechTags(source)].some((text) => fitPhrases(phrases, toWords(text)));
}

// Remove short speech tags between two quoted parts: “..., ” she said to herself, “ ...”
function dropSpeechTags(text) {
  return text.replace(/”[^“”]{1,80}?“/g, " ").replace(/([,.!?])"\s+[^"]{1,80}?\s+"/g, "$1 ");
}

function fitPhrases(phrases, src) {
  const at = (p, from, to) => {
    const hits = [];
    for (let i = from; i <= Math.min(to, src.length - p.length); i++) if (p.every((w, k) => src[i + k] === w)) hits.push(i);
    return hits;
  };
  const fit = (k, from, to) => {
    if (k === phrases.length) return true;
    return at(phrases[k], from, to).some((i) => fit(k + 1, i + phrases[k].length, i + phrases[k].length + TAG_GAP));
  };
  return fit(0, 0, src.length);
}

export function lineSeconds(line, wpm = 150) {
  if (!spoken(line)) return 0;
  return (words(line.text) / wpm) * 60 + (line.pause ?? LINE_GAP_SECONDS);
}

export function voiceSettings(line) {
  const level = INTENSITY[line.intensity ?? "normal"] ?? INTENSITY.normal;
  const exaggeration = line.exaggeration ?? level.exaggeration;
  return { emotion: line.emotion ?? "neutral", exaggeration, cfg: exaggeration >= 0.7 ? 0.3 : level.cfg };
}

export function validate(story, sourceText = null) {
  const errors = [];
  const warnings = [];
  const err = (where, msg) => errors.push(`${where}: ${msg}`);
  const warn = (where, msg) => warnings.push(`${where}: ${msg}`);
  if (story.version !== 1) err("story", "version must be 1");
  if (!story.title) err("story", "title is required");
  if (!story.source || !story.source.file) err("story.source", "file is required");
  else if (!SOURCE_KINDS.includes(story.source.kind)) err("story.source", `kind must be one of ${SOURCE_KINDS.join(", ")}`);
  if (!["dramatized", "documentary"].includes(story.adaptation)) err("story", "adaptation must be dramatized or documentary");

  const chars = new Map();
  const slugs = new Set();
  for (const [i, c] of (story.characters || []).entries()) {
    const where = `characters[${i}]${c.id ? ` ${c.id}` : ""}`;
    if (!CHAR_ID.test(c.id || "")) err(where, "id must be capitals, digits and _");
    else if (chars.has(c.id)) err(where, "duplicate id");
    if (!c.name) err(where, "name is required");
    if (!SLUG.test(c.slug || "")) err(where, "slug must be lower case with hyphens");
    else if (slugs.has(c.slug)) err(where, "duplicate slug");
    if (!ROLES.includes(c.role)) err(where, `role must be one of ${ROLES.join(", ")}`);
    if (!c.summary) err(where, "summary is required");
    for (const [j, f] of (c.facts || []).entries()) {
      if (!f.text) err(`${where}.facts[${j}]`, "text is required");
      if (!f.invented && !f.quote) warn(`${where}.facts[${j}]`, "no quote and not marked invented");
    }
    const outfitIds = new Set();
    for (const o of c.outfits || []) {
      if (!o.id || !o.text) err(where, "each outfit needs id and text");
      if (outfitIds.has(o.id)) err(where, `duplicate outfit ${o.id}`);
      outfitIds.add(o.id);
    }
    if (c.id) chars.set(c.id, { ...c, outfitIds });
    if (c.slug) slugs.add(c.slug);
  }
  if (!chars.size) err("story", "characters must not be empty");
  const narrators = [...chars.values()].filter((c) => c.role === "narrator");
  if (narrators.length > 1) err("characters", "only one character may have role narrator");

  const sceneIds = new Set();
  const lineIds = new Set();
  let lastLine = -1;
  let lastScene = -1;
  if (!Array.isArray(story.scenes) || !story.scenes.length) err("story", "scenes must not be empty");
  for (const [i, s] of (story.scenes || []).entries()) {
    const where = `scenes[${i}]${s.id ? ` ${s.id}` : ""}`;
    const m = SCENE_ID.exec(s.id || "");
    if (!m) err(where, "id must look like S01");
    else {
      if (sceneIds.has(s.id)) err(where, "duplicate id");
      if (Number(m[1]) <= lastScene) err(where, "scene ids must increase");
      lastScene = Number(m[1]);
      sceneIds.add(s.id);
    }
    if (!HEADING.test(s.heading || "")) err(where, `heading "${s.heading}" must look like "INT. PLACE - TIME"`);
    if (!s.summary) err(where, "summary is required");
    const cast = s.cast || {};
    for (const [cid, oid] of Object.entries(cast)) {
      const c = chars.get(cid);
      if (!c) err(where, `cast names unknown character ${cid}`);
      else if (c.role === "narrator") err(where, `cast must not include the narrator ${cid}`);
      else if (!c.outfitIds.has(oid)) err(where, `cast gives ${cid} outfit "${oid}", which ${cid} does not have`);
    }
    if (!Array.isArray(s.lines) || !s.lines.length) { err(where, "lines must not be empty"); continue; }
    if (spoken(s.lines[0])) warn(where, "starts with a spoken line; put a visual line first so the panel knows what to show");
    for (const l of s.lines) {
      const lw = `${s.id || where} ${l.id || "(no id)"}`;
      const lm = LINE_ID.exec(l.id || "");
      if (!lm) err(lw, "id must look like L0010");
      else {
        if (lineIds.has(l.id)) err(lw, "duplicate line id");
        if (Number(lm[1]) <= lastLine) err(lw, "line ids must increase through the story");
        lastLine = Number(lm[1]);
        lineIds.add(l.id);
      }
      if (!KINDS.includes(l.kind)) { err(lw, `kind must be one of ${KINDS.join(", ")}`); continue; }
      if (!l.text || !l.text.trim()) err(lw, "text is required");
      if (l.kind === "visual") {
        if (l.speaker) err(lw, "a visual line has no speaker");
        continue;
      }
      const c = chars.get(l.speaker);
      if (!c) { err(lw, `speaker ${l.speaker} is not a character`); continue; }
      if (l.kind === "narration" && c.role !== "narrator") err(lw, `narration must be spoken by the narrator, not ${l.speaker}`);
      if (l.kind === "dialogue") {
        if (c.role === "narrator") err(lw, "the narrator speaks narration lines, not dialogue");
        // A voice with no body (no outfits) is heard, never seen, so it needs no cast entry.
        else if (!(l.speaker in cast) && (c.outfits || []).length) err(lw, `${l.speaker} speaks but is not in the scene cast`);
        if (!ORIGINS.includes(l.origin)) err(lw, `origin must be one of ${ORIGINS.join(", ")}`);
        if (c.real_person && l.origin !== "quote") err(lw, `${l.speaker} is a real person, so dialogue must be a quote from the source`);
      }
      if (l.emotion !== undefined && !EMOTIONS.includes(l.emotion)) err(lw, `emotion must be one of ${EMOTIONS.join(", ")}`);
      if (l.intensity !== undefined && !(l.intensity in INTENSITY)) err(lw, `intensity must be one of ${Object.keys(INTENSITY).join(", ")}`);
      if (l.exaggeration !== undefined && !(l.exaggeration >= 0.25 && l.exaggeration <= 2)) err(lw, "exaggeration must be 0.25 to 2.0");
      const n = (l.text || "").length;
      if (n > MAX_CHARS) err(lw, `${n} characters; split it (limit ${MAX_CHARS})`);
      else if (n > WARN_CHARS) warn(lw, `${n} characters; consider splitting (aim under ${WARN_CHARS})`);
      const t = (l.text || "").trim();
      if (n && t.length < MIN_CHARS) warn(lw, `only ${t.length} characters; a very short line renders badly, so fold it into the speaker's next sentence or keep it calm or normal`);
      const ab = ABBREVIATION.exec(t);
      if (ab) warn(lw, `abbreviation "${ab[2]}."; write it as it is spoken ("Mister", "Doctor", "Saint", "in the morning")`);
      if (/\d/.test(t)) warn(lw, "contains digits; write numbers, years and times as words so the voice reads them one way");
      if (/^[a-z]/.test(t)) warn(lw, "starts in lower case; each spoken line must be a whole sentence, because each is voiced on its own");
      const sentences = (t.match(/[.!?]+(?=["'’”)]*(\s|$))/g) || []).length;
      if (sentences > 2) warn(lw, `${sentences} sentences; keep a spoken line to one or two`);
      if ((l.emotion ?? "neutral") === "neutral" && ["heightened", "intense"].includes(l.intensity))
        warn(lw, `neutral at ${l.intensity}; raise intensity only for a feeling the emotion names, or keep it normal`);
      if (l.kind === "dialogue" && l.origin === "quote" && sourceText !== null && !quoteFound(t, sourceText))
        warn(lw, "marked quote but its words are not in source.md in this order; restore every source word or mark it adapted");
    }
    const worn = Object.entries(cast).map(([cid, oid]) => ((chars.get(cid)?.outfits || []).find((o) => o.id === oid)?.text || "").toLowerCase()).join(" ");
    s.lines.forEach((l, k) => {
      if (l.kind !== "visual") return;
      if (Object.keys(cast).length) {
        const missing = [...new Set([...(l.text || "").matchAll(GARMENT)].map((g) => g[1].toLowerCase()))]
          .filter((g) => !worn.includes(g === "scarves" ? "scarf" : g.replace(/s$/, "")));
        if (missing.length) warn(`${s.id} ${l.id}`, `shows ${missing.join(", ")}, which no cast outfit in this scene names; if a character wears it, add it to that outfit so character sheets and panels agree`);
      }
      const next = s.lines.slice(k + 1).find((x) => x.kind === "visual" || spoken(x));
      if (!next || next.kind === "visual") warn(`${s.id} ${l.id}`, "no spoken line follows this visual line before the next one, so its panel gets no screen time");
    });
  }
  const use = new Map();
  for (const s of story.scenes || []) for (const l of s.lines || []) {
    if (!spoken(l) || !chars.has(l.speaker)) continue;
    const m = use.get(l.speaker) || new Map();
    const e = l.emotion ?? "neutral";
    m.set(e, (m.get(e) || 0) + 1);
    use.set(l.speaker, m);
  }
  for (const [id, m] of use) {
    const total = [...m.values()].reduce((a, b) => a + b, 0);
    const limit = chars.get(id).role === "narrator" ? 3 : 4;
    if (m.size > limit) warn(id, `uses ${m.size} emotions (${[...m.keys()].join(", ")}); each costs a voice reference, aim for ${limit} or fewer`);
    const once = [...m].filter(([e, c]) => c === 1 && e !== "neutral").map(([e]) => e);
    if (total >= 4 && once.length) warn(id, `uses ${once.join(", ")} on only one line; fold it into a nearby emotion and let intensity carry the difference`);
  }
  if ([...story.scenes || []].some((s) => (s.lines || []).some((l) => l.kind === "narration")) && !narrators.length)
    err("characters", "narration lines need a character with role narrator");
  return { errors, warnings };
}

function cue(story, id) {
  const c = story.characters.find((x) => x.id === id);
  if (c.role === "narrator") return "NARRATOR (V.O.)";
  const name = c.name.toUpperCase();
  return /[A-Z]/.test(name) ? name : `@${name}`;
}

export function toFountain(story) {
  const out = [`Title: ${story.title}`];
  if (story.source.author) out.push(`Credit: Adapted from a work by`, `Author: ${story.source.author}`);
  if (story.source.url) out.push(`Source: ${story.source.url}`);
  out.push(`Draft date: ${new Date().toISOString().slice(0, 10)}`, "", "");
  for (const s of story.scenes) {
    out.push(s.heading.toUpperCase(), "");
    for (const l of s.lines) {
      if (l.kind === "visual") {
        const t = l.text.trim();
        out.push(t === t.toUpperCase() && /[A-Z]/.test(t) ? `!${t}` : t, "");
        continue;
      }
      const v = voiceSettings(l);
      out.push(cue(story, l.speaker));
      if (l.direction) out.push(`(${l.direction.replace(/^\(|\)$/g, "")})`);
      out.push(`${l.text.trim()} [[${l.id} ${v.emotion} ${l.intensity ?? "normal"}]]`, "");
    }
    out.push("");
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}

export function toScript(story, { plainTags = false } = {}) {
  const out = [`# ${story.title}`];
  for (const s of story.scenes) {
    out.push("", `# ${s.id} ${s.heading}`);
    for (const l of s.lines.filter(spoken)) {
      const v = voiceSettings(l);
      const tag = plainTags ? l.speaker : `${l.speaker}|${v.emotion}|${v.exaggeration}`;
      out.push(`[${tag}] ${l.text.replace(/\s+/g, " ").trim()}`);
    }
  }
  return out.join("\n") + "\n";
}

export function chapters(story, minutes = 5) {
  const target = minutes * 60;
  const wpm = story.wpm || 150;
  const scenes = story.scenes.map((s) => ({
    id: s.id,
    seconds: s.lines.reduce((a, l) => a + lineSeconds(l, wpm), 0),
    first: s.lines[0].id,
    last: s.lines.at(-1).id,
  }));
  // Choose scene breaks that keep every chapter close to the target. The cost is the squared log of
  // each chapter's ratio to the target, so a chapter half as long costs as much as one twice as long.
  const n = scenes.length;
  const best = Array(n + 1).fill(Infinity);
  const from = Array(n + 1).fill(0);
  best[0] = 0;
  for (let j = 1; j <= n; j++) {
    let sec = 0;
    for (let i = j - 1; i >= 0; i--) {
      sec += scenes[i].seconds;
      const cost = best[i] + Math.log(Math.max(sec, 1) / target) ** 2;
      if (cost < best[j]) { best[j] = cost; from[j] = i; }
    }
  }
  const result = [];
  for (let j = n; j > 0; j = from[j]) {
    const part = scenes.slice(from[j], j);
    result.unshift({ scenes: part.map((x) => x.id), first_line: part[0].first, last_line: part.at(-1).last, seconds: part.reduce((a, x) => a + x.seconds, 0) });
  }
  const long = scenes.filter((s) => s.seconds > target).map((s) => `${s.id} runs ${(s.seconds / 60).toFixed(1)} min, longer than a chapter; split it at a change of moment so chapters can break inside it`);
  if (result.length > 1) for (const [i, c] of result.entries())
    if (c.seconds > target * 1.5 || c.seconds < target * 0.4) long.push(`chapter ${i + 1} runs ${(c.seconds / 60).toFixed(1)} min against a ${minutes} min target; split the long scenes near it`);
  return {
    chapters: result.map((c, i) => ({ id: `C${String(i + 1).padStart(2, "0")}`, scenes: c.scenes, first_line: c.first_line, last_line: c.last_line, seconds: Math.round(c.seconds) })),
    warnings: long,
  };
}

export function sourceSeconds(sourceText, wpm = 150) {
  return (words(sourceText) / wpm) * 60;
}

export function summary(story) {
  const wpm = story.wpm || 150;
  const per = new Map(story.characters.map((c) => [c.id, { lines: 0, seconds: 0, emotions: new Set() }]));
  for (const s of story.scenes) for (const l of s.lines.filter(spoken)) {
    const p = per.get(l.speaker);
    p.lines++;
    p.seconds += lineSeconds(l, wpm);
    p.emotions.add(voiceSettings(l).emotion);
  }
  return story.characters.map((c) => ({ id: c.id, role: c.role, lines: per.get(c.id).lines, seconds: Math.round(per.get(c.id).seconds), emotions: [...per.get(c.id).emotions].sort() }));
}

export function renumber(story) {
  let n = 0;
  for (const s of story.scenes) for (const l of s.lines) l.id = `L${String((n += 10)).padStart(4, "0")}`;
  return story;
}

function main(argv) {
  const args = argv.slice(2);
  const flags = new Set();
  let file;
  let minutes = 5;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--chapter-minutes") minutes = Number(args[++i]);
    else if (args[i].startsWith("--")) flags.add(args[i]);
    else file = args[i];
  }
  const opt = (name) => flags.has(name);
  const usage = "usage: node build-screenplay.mjs <story.json> [--check] [--chapter-minutes 5] [--plain-tags] [--renumber]";
  const unknown = [...flags].filter((f) => !["--check", "--plain-tags", "--renumber"].includes(f));
  if (!file || unknown.length || !(minutes > 0)) {
    console.error(unknown.length ? `unknown option ${unknown.join(", ")}\n${usage}` : usage);
    return 2;
  }
  let story;
  try {
    story = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    console.error(`error: cannot read ${file}: ${e.message}`);
    return 1;
  }
  if (opt("--renumber")) {
    renumber(story);
    writeFileSync(file, JSON.stringify(story, null, 2) + "\n");
    console.error(`renumbered lines in steps of 10 in ${file}`);
  }
  let sourceText = null;
  try {
    sourceText = readFileSync(join(dirname(file), story.source?.file || "source.md"), "utf8");
  } catch {
    console.error(`warning: cannot read ${story.source?.file || "source.md"} beside story.json; quotes not checked`);
  }
  const { errors, warnings } = validate(story, sourceText);
  for (const w of warnings) console.error(`warning: ${w}`);
  if (errors.length) {
    for (const e of errors) console.error(`error: ${e}`);
    console.error(`${errors.length} error(s); nothing written`);
    return 1;
  }
  const ch = chapters(story, minutes);
  for (const w of ch.warnings) console.error(`warning: ${w}`);
  const total = ch.chapters.reduce((a, c) => a + c.seconds, 0);
  if (!opt("--check")) {
    const dir = dirname(file);
    writeFileSync(join(dir, "screenplay.fountain"), toFountain(story));
    writeFileSync(join(dir, "story.script"), toScript(story, { plainTags: opt("--plain-tags") }));
    writeFileSync(join(dir, "chapters.json"), JSON.stringify({ target_minutes: minutes, chapters: ch.chapters }, null, 2) + "\n");
  }
  const lines = story.scenes.reduce((a, s) => a + s.lines.length, 0);
  console.log(`${story.title}: ${story.scenes.length} scenes, ${lines} lines, about ${(total / 60).toFixed(1)} min spoken`);
  if (sourceText !== null) {
    const src = sourceSeconds(sourceText, story.wpm || 150);
    const pct = Math.round((total / src) * 100);
    console.log(`  the source reads aloud in about ${(src / 60).toFixed(1)} min; this adaptation is ${pct}% of that`);
    if (pct < 75 || pct > 125) console.error(`warning: running time is ${pct}% of the source read aloud; the default is 75% to 125% unless the user asked for another length`);
  }
  for (const c of summary(story)) console.log(`  ${c.id.padEnd(16)} ${c.role.padEnd(10)} ${String(c.lines).padStart(4)} lines ${String(c.seconds).padStart(5)} s  emotions: ${c.emotions.join(", ") || "-"}`);
  for (const c of ch.chapters) console.log(`  ${c.id} ${c.scenes[0]}-${c.scenes.at(-1)} ${c.first_line}..${c.last_line} ${(c.seconds / 60).toFixed(1)} min`);
  console.log(opt("--check") ? "check passed; nothing written" : `wrote screenplay.fountain, story.script, chapters.json in ${dirname(file)}`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) process.exitCode = main(process.argv);
