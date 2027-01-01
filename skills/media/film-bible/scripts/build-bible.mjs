#!/usr/bin/env node
// Checks a film bible (bible.json) and builds the files the later stages read.
// Usage: node build-bible.mjs <story-folder>/bible.json [--check]
// Writes next to bible.json: bible.md, world.txt, constants.txt, playbook.txt,
// treatment.md and story-characters.json. Writes nothing when there is an error.
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROLES = ["main", "supporting", "minor"];
const WORLD_RULES = ["location", "light", "colour", "objects", "camera", "never"];
const ID_RE = /^[A-Z][A-Z0-9_]*$/;
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const HEX_RE = /^#[0-9A-Fa-f]{6}$/;
const BEAT_RE = /^B\d{2}$/;
// Words that get a generation refused by video and image filters, or that ask
// the model for lettering it cannot spell.
const FILTER_WORDS = ["kill", "kills", "killing", "killed", "stab", "stabs", "murder", "blood", "bloody", "gun", "guns", "corpse", "shoots", "shooting", "gore", "suicide"];
const TEXT_WORDS = ["reads", "lettering", "caption", "captions", "headline", "written", "spelled", "signage"];

const words = (s) => (s.match(/[A-Za-z0-9']+/g) || []);
const lc = (s) => String(s || "").toLowerCase();

export function validate(b) {
  const errors = [];
  const warnings = [];
  const err = (m) => errors.push(m);
  const warn = (m) => warnings.push(m);
  const str = (v) => typeof v === "string" && v.trim().length > 0;
  const need = (obj, key, where) => { if (!obj || !str(obj[key])) err(`${where}: "${key}" is required`); };

  if (b.version !== 1) err(`version must be 1`);
  need(b, "title", "top level");
  need(b, "logline", "top level");
  if (!Number.isFinite(b.runtime_seconds) || b.runtime_seconds <= 0) err(`top level: "runtime_seconds" must be a positive number`);

  // Characters
  const chars = Array.isArray(b.characters) ? b.characters : [];
  if (!chars.length) err(`characters: at least one is required`);
  const ids = new Set();
  const slugs = new Set();
  for (const [i, c] of chars.entries()) {
    const at = `characters[${i}]${c && c.id ? ` ${c.id}` : ""}`;
    for (const k of ["id", "name", "slug", "role", "summary"]) need(c, k, at);
    if (str(c.id) && !ID_RE.test(c.id)) err(`${at}: id must be capitals, digits and _`);
    if (str(c.slug) && !SLUG_RE.test(c.slug)) err(`${at}: slug must be lower case with hyphens`);
    if (ids.has(c.id)) err(`${at}: duplicate id`);
    if (slugs.has(c.slug)) err(`${at}: duplicate slug`);
    ids.add(c.id); slugs.add(c.slug);
    if (str(c.role) && !ROLES.includes(c.role)) err(`${at}: role must be one of ${ROLES.join(", ")}`);
    if (c.role === "main" || c.role === "supporting") {
      for (const k of ["want", "fear", "contradiction"]) need(c, k, at);
      if (str(c.want) && str(c.fear) && lc(c.want).trim() === lc(c.fear).trim()) warn(`${at}: want and fear say the same thing`);
    } else if (c.role === "minor") {
      need(c, "job", at);
    }
    need(c, "constant", at);
    if (str(c.constant) && words(c.constant).length > 40) warn(`${at}: constant is ${words(c.constant).length} words; keep it under 40 so it fits under every prompt`);
    if (!Array.isArray(c.facts) || !c.facts.length) err(`${at}: "facts" needs at least one body or face fact`);
    if (!Array.isArray(c.locked) || !c.locked.length) err(`${at}: "locked" needs at least one detail`);
    else if (c.role === "main" && (c.locked.length < 3 || c.locked.length > 5)) warn(`${at}: ${c.locked.length} locked details; a main character holds best with 3 to 5`);
    if (!Array.isArray(c.outfits) || !c.outfits.length) err(`${at}: "outfits" needs at least a default`);
    else {
      const oids = new Set();
      for (const [j, o] of c.outfits.entries()) {
        if (!str(o.id) || !str(o.text)) err(`${at}.outfits[${j}]: id and text are required`);
        if (oids.has(o.id)) err(`${at}.outfits[${j}]: duplicate outfit id ${o.id}`);
        oids.add(o.id);
      }
      if (!oids.has("default")) err(`${at}: outfits need one with id "default"`);
    }
    const cast = c.casting || {};
    if (!["invented", "photo"].includes(cast.method)) err(`${at}: casting.method must be "invented" or "photo"`);
    if (cast.method === "photo") {
      if (!str(cast.photo)) err(`${at}: casting.photo is required for a photo cast`);
      if (!str(cast.consent)) err(`${at}: casting.consent must say who agreed to be cast and when`);
    }
    for (const [field, list] of [["facts", c.facts], ["locked", c.locked], ["outfits", (c.outfits || []).map((o) => o.text)]]) {
      for (const t of list || []) {
        if (typeof t !== "string") continue;
        if (/\b(left|right)\b/i.test(t) && !/\b(own|their own|his own|her own)\s+(left|right)\b/i.test(t)) warn(`${at}.${field}: "${t}" has a bare left or right; write "own left" or "own right"`);
      }
    }
  }
  if (chars.length && !chars.some((c) => c.role === "main")) err(`characters: at least one must be "main"`);

  // World
  const w = b.world || {};
  for (const k of [...WORLD_RULES, "summary", "sound"]) need(w, k, "world");
  for (const k of WORLD_RULES) if (str(w[k]) && words(w[k]).length > 45) warn(`world.${k}: ${words(w[k]).length} words; keep each rule to one or two sentences`);
  const pal = Array.isArray(w.palette) ? w.palette : [];
  if (pal.length < 2 || pal.length > 5) err(`world.palette: needs 2 to 5 colours (has ${pal.length})`);
  for (const [i, p] of pal.entries()) {
    if (!str(p.name) || !str(p.role)) err(`world.palette[${i}]: name and role are required`);
    if (!HEX_RE.test(p.hex || "")) err(`world.palette[${i}]: hex must look like #1D4A35`);
  }
  if (!Array.isArray(w.motifs) || !w.motifs.length) warn(`world.motifs: none; a recurring object carries meaning between shots`);
  for (const [i, m] of (w.motifs || []).entries()) if (!str(m.object) || !str(m.meaning)) err(`world.motifs[${i}]: object and meaning are required`);
  for (const [i, f] of (w.influences || []).entries()) if (!str(f.work) || !str(f.take)) err(`world.influences[${i}]: work and take are required`);

  // Story
  const s = b.story || {};
  for (const k of ["premise", "want", "obstacle", "turn", "cost", "care_moment"]) need(s, k, "story");
  if (!Array.isArray(s.three_sentences) || s.three_sentences.length !== 3 || !s.three_sentences.every(str)) err(`story.three_sentences: exactly three sentences`);
  if (!Array.isArray(s.moves) || s.moves.length < 3 || s.moves.length > 7 || !s.moves.every(str)) err(`story.moves: 3 to 7 moves`);
  const beats = Array.isArray(s.beats) ? s.beats : [];
  if (beats.length < 3) err(`story.beats: at least 3`);
  const bids = new Set();
  let prev = "";
  for (const [i, bt] of beats.entries()) {
    const at = `story.beats[${i}]${bt && bt.id ? ` ${bt.id}` : ""}`;
    for (const k of ["id", "name", "line", "still"]) need(bt, k, at);
    if (str(bt.id) && !BEAT_RE.test(bt.id)) err(`${at}: id must look like B01`);
    if (bids.has(bt.id)) err(`${at}: duplicate id`);
    if (str(bt.id) && bt.id <= prev) err(`${at}: beat ids must rise in story order`);
    bids.add(bt.id); prev = bt.id || prev;
    if (str(bt.name) && words(bt.name).length > 3) warn(`${at}: name "${bt.name}" is long; two or three words read best on a storyboard`);
    for (const [j, l] of (bt.key_lines || []).entries()) {
      if (!str(l.speaker) || !str(l.text)) err(`${at}.key_lines[${j}]: speaker and text are required`);
      else if (!ids.has(l.speaker)) err(`${at}.key_lines[${j}]: speaker ${l.speaker} is not a character id`);
    }
    if (str(bt.still)) {
      const ws = words(lc(bt.still));
      const hit = FILTER_WORDS.filter((x) => ws.includes(x));
      if (hit.length) warn(`${at}: still uses "${hit.join('", "')}"; filters often refuse it. Show the moment without the violent word`);
      const tw = TEXT_WORDS.filter((x) => ws.includes(x));
      if (tw.length || /"[^"]+"/.test(bt.still)) warn(`${at}: still asks for readable text; image and video models misspell it. Show the object, not its words`);
    }
  }
  if (Number.isFinite(b.runtime_seconds) && beats.length >= 3) {
    const per = b.runtime_seconds / beats.length;
    if (per < 5) warn(`story.beats: ${beats.length} beats in ${b.runtime_seconds} s is ${per.toFixed(1)} s each; under 5 s a beat cannot land`);
    if (per > 40) warn(`story.beats: ${beats.length} beats in ${b.runtime_seconds} s is ${per.toFixed(0)} s each; add beats so each is one shot`);
  }

  // Production
  const pr = b.production || {};
  for (const k of ["image", "voice", "video"]) {
    const e = pr[k];
    if (!e || !str(e.engine)) err(`production.${k}: engine is required ("decide later" is allowed)`);
    else if (e.engine !== "decide later" && !["local", "cloud"].includes(e.where)) err(`production.${k}: where must be "local" or "cloud"`);
  }
  const fm = pr.format || {};
  if (!str(fm.aspect) || !Number.isFinite(fm.fps) || !str(fm.resolution)) err(`production.format: aspect, fps and resolution are required`);

  // Influences must never reach a generation prompt by name.
  const promptFields = [];
  for (const k of [...WORLD_RULES, "summary", "sound"]) if (str(w[k])) promptFields.push([`world.${k}`, w[k]]);
  for (const c of chars) {
    if (str(c.constant)) promptFields.push([`${c.id}.constant`, c.constant]);
    for (const t of c.locked || []) promptFields.push([`${c.id}.locked`, t]);
    for (const o of c.outfits || []) promptFields.push([`${c.id}.outfits.${o.id}`, o.text || ""]);
  }
  for (const bt of beats) if (str(bt.still)) promptFields.push([`${bt.id}.still`, bt.still]);
  for (const f of w.influences || []) {
    const names = (String(f.work || "").match(/\b[A-Z][A-Za-z'-]{3,}\b/g) || []).filter((n) => !["The", "With", "From", "Films", "Film", "Paintings", "Painting", "Photos", "Photographs"].includes(n));
    for (const [field, text] of promptFields) {
      for (const n of names) if (new RegExp(`\\b${n}\\b`).test(text)) warn(`${field}: names the influence "${n}"; say what you take from it in plain words instead`);
    }
  }
  // Unfinished text left from a draft.
  const walk = (v, path) => {
    if (typeof v === "string") {
      if (/\b(TODO|TBD|FIXME|placeholder|lorem)\b|\.\.\.|<[a-z][^>]*>|\[[a-z ]+\]/i.test(v)) warn(`${path}: "${v.length > 60 ? v.slice(0, 60) + "..." : v}" looks unfinished`);
    } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k);
  };
  walk(b, "");
  return { errors, warnings };
}

export function worldText(b) {
  const w = b.world;
  return WORLD_RULES.map((k) => w[k].trim()).join("\n\n") + "\n";
}

export function constantsText(b) {
  const lines = b.characters.map((c) => `${c.name.split(" ")[0]}: ${c.constant.trim()}`);
  lines.push(`World: ${b.world.summary.trim()}`);
  lines.push(`Sound: ${b.world.sound.trim()}`);
  return lines.join("\n") + "\n";
}

export function playbookText(b) {
  const p = b.production;
  const eng = (e) => (e.engine === "decide later" ? "decide later" : `${e.engine} (${e.where})${e.notes ? `, ${e.notes}` : ""}`);
  const named = b.characters.map((c) => c.name.split(" ")[0]);
  const list = named.length > 1 ? `${named.slice(0, -1).join(", ")} and ${named.at(-1)}` : named[0];
  const out = [
    "These rules apply to every generation in this project, with no exceptions.",
    "",
    `Image engine: ${eng(p.image)}.`,
    `Voice engine: ${eng(p.voice)}.`,
    `Video engine: ${eng(p.video)}.`,
    `Format: ${p.format.resolution}, ${p.format.aspect}, ${p.format.fps} fps.`,
    `Characters: every shot of ${list} is generated from their master reference sheet, never from another shot.`,
  ];
  for (const c of b.characters) for (const n of c.never || []) out.push(`${c.name.split(" ")[0]}: ${n.trim().replace(/\.?$/, ".")}`);
  out.push(`World: ${b.world.summary.trim().replace(/\.?$/, ".")}`);
  out.push(`Light: ${b.world.light.trim()}`);
  out.push(`Colour: ${b.world.colour.trim()}`);
  out.push(`Camera: ${b.world.camera.trim()}`);
  out.push(`Never: ${b.world.never.trim()}`);
  for (const r of p.rules || []) out.push(r.trim().replace(/\.?$/, "."));
  return out.join("\n") + "\n";
}

export function storyCharacters(b) {
  return b.characters.map((c) => ({
    id: c.id, name: c.name, slug: c.slug, role: c.role, summary: c.summary,
    facts: c.facts.map((t) => ({ text: t, invented: true })),
    outfits: c.outfits.map((o) => ({ id: o.id, text: o.text, ...(o.changes_head ? { changes_head: true } : {}) })),
  }));
}

export function treatmentText(b) {
  const s = b.story;
  const name = Object.fromEntries(b.characters.map((c) => [c.id, c.name]));
  const out = [`# ${b.title}`, "", `*${b.logline.trim()}*`, ""];
  out.push(`Target running time: ${Math.round(b.runtime_seconds)} seconds. ${s.three_sentences.join(" ")}`, "");
  out.push("## Characters", "");
  for (const c of b.characters) out.push(`- **${c.name}**: ${c.summary.trim()}${c.want ? ` Wants ${lowerFirst(c.want)}` : ""}${c.job ? ` ${c.job.trim()}` : ""}`);
  out.push("", "## Story", "");
  for (const bt of s.beats) {
    let para = bt.line.trim();
    for (const l of bt.key_lines || []) para += ` ${name[l.speaker]} says, "${l.text.trim()}"`;
    out.push(para, "");
  }
  out.push("## Storyboard stills", "", "One frozen picture per beat, in order. Use them for the visual lines.", "");
  for (const bt of s.beats) out.push(`- ${bt.id} ${bt.name}: ${bt.still.trim()}`);
  out.push("");
  return out.join("\n");
}

function lowerFirst(t) {
  t = t.trim().replace(/\.?$/, ".");
  return t[0].toLowerCase() + t.slice(1);
}

export function bibleMarkdown(b) {
  const w = b.world, s = b.story, p = b.production;
  const out = [`# ${b.title}`, "", "<!-- Generated from bible.json by build-bible.mjs. Edit bible.json, then rebuild. -->", "", `*${b.logline.trim()}*`, "", `Running time: ${Math.round(b.runtime_seconds)} s · ${p.format.resolution}, ${p.format.aspect}, ${p.format.fps} fps`, ""];
  out.push("## Characters", "");
  for (const c of b.characters) {
    out.push(`### ${c.name} (${c.role})`, "", c.summary.trim(), "");
    if (c.want) out.push(`- Wants: ${c.want}`, `- Afraid of losing: ${c.fear}`, `- Contradiction: ${c.contradiction}`);
    if (c.job) out.push(`- Job in the story: ${c.job}`);
    out.push(`- Cast: ${c.casting.method === "photo" ? `from a photo (${c.casting.photo}; consent: ${c.casting.consent})` : "invented"}`);
    out.push(`- Facts: ${c.facts.join("; ")}`);
    out.push(`- Locked: ${c.locked.join("; ")}`);
    if (c.never && c.never.length) out.push(`- Never: ${c.never.join("; ")}`);
    for (const o of c.outfits) out.push(`- Outfit \`${o.id}\`: ${o.text}`);
    out.push(`- Constant: ${c.constant}`, "");
  }
  out.push("## World", "");
  for (const k of WORLD_RULES) out.push(`- **${k[0].toUpperCase() + k.slice(1)}**: ${w[k]}`);
  out.push(`- **Sound**: ${w.sound}`, "", "| Colour | Hex | Role |", "|---|---|---|");
  for (const c of w.palette) out.push(`| ${c.name} | \`${c.hex}\` | ${c.role} |`);
  out.push("");
  if (w.motifs && w.motifs.length) { out.push("Motifs:", ""); for (const m of w.motifs) out.push(`- ${m.object}: ${m.meaning}`); out.push(""); }
  if (w.influences && w.influences.length) { out.push("Influences (never named in a prompt):", ""); for (const f of w.influences) out.push(`- ${f.work}: ${f.take}`); out.push(""); }
  out.push("## Story", "", `**Premise:** ${s.premise}`, "", `- Want: ${s.want}`, `- Obstacle: ${s.obstacle}`, `- Turn: ${s.turn}`, `- Cost: ${s.cost}`, "", `**In three sentences:** ${s.three_sentences.join(" ")}`, "", `**Care first:** ${s.care_moment}`, "", "**Moves:**", "");
  s.moves.forEach((m, i) => out.push(`${i + 1}. ${m}`));
  out.push("", "**Beats:**", "", "| Beat | Name | What happens | The still |", "|---|---|---|---|");
  for (const bt of s.beats) {
    const lines = (bt.key_lines || []).map((l) => `${l.speaker}: "${l.text}"`).join(" ");
    out.push(`| ${bt.id} | ${bt.name} | ${bt.line}${lines ? ` ${lines}` : ""} | ${bt.still} |`);
  }
  out.push("", "## Production", "");
  for (const k of ["image", "voice", "video"]) out.push(`- ${k[0].toUpperCase() + k.slice(1)}: ${p[k].engine}${p[k].where ? ` (${p[k].where})` : ""}${p[k].notes ? `, ${p[k].notes}` : ""}`);
  for (const r of p.rules || []) out.push(`- ${r}`);
  out.push("");
  return out.join("\n");
}

function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--"));
  if (!file) { console.error("usage: build-bible.mjs <bible.json> [--check]"); process.exit(2); }
  let b;
  try { b = JSON.parse(readFileSync(file, "utf8")); }
  catch (e) { console.error(`cannot read ${file}: ${e.message}`); process.exit(2); }
  const { errors, warnings } = validate(b);
  for (const m of errors) console.log(`error: ${m}`);
  for (const m of warnings) console.log(`warning: ${m}`);
  if (errors.length) { console.log(`\n${errors.length} error(s); nothing written.`); process.exit(1); }
  if (!args.includes("--check")) {
    const dir = dirname(resolve(file));
    writeFileSync(join(dir, "bible.md"), bibleMarkdown(b));
    writeFileSync(join(dir, "world.txt"), worldText(b));
    writeFileSync(join(dir, "constants.txt"), constantsText(b));
    writeFileSync(join(dir, "playbook.txt"), playbookText(b));
    writeFileSync(join(dir, "treatment.md"), treatmentText(b));
    writeFileSync(join(dir, "story-characters.json"), JSON.stringify(storyCharacters(b), null, 2) + "\n");
    console.log(`wrote bible.md, world.txt, constants.txt, playbook.txt, treatment.md, story-characters.json in ${dir}`);
  }
  const s = b.story;
  const tw = words(treatmentText(b)).length;
  console.log(`\n${b.title}: ${b.characters.length} characters, ${s.beats.length} beats over ${b.runtime_seconds} s (${(b.runtime_seconds / s.beats.length).toFixed(1)} s each), ${b.world.palette.length} colours, ${warnings.length} warning(s).`);
  console.log(`Treatment: ${tw} words (${(tw / 150).toFixed(1)} min read aloud); tell screenplay the ${b.runtime_seconds} s target.`);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
