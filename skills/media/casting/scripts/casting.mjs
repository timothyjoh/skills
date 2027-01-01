#!/usr/bin/env node
// Cast a story: actor options as photoreal turnaround sheets (MOSS) and voice options (Inworld),
// kept in casting/casting-options.json, chosen on one picker page.
// Usage:
//   node casting.mjs <story-folder> --plan [--characters slug,slug] [--supporting] [--force]   write casting/draft.json to fill in
//   node casting.mjs <story-folder> --render [--dry-run]                                        make the draft's images and voices as a new round
//   node casting.mjs <story-folder> --pick <slug> [--actor Label] [--voice Letter]              record a choice
//   node casting.mjs <story-folder> --page                                                      rebuild casting/index.html
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { runScript } from "./run-script.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const ACTORS = 5;
export const VOICES = 3;
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function seedOf(text) {
  return parseInt(createHash("sha1").update(text).digest("hex").slice(0, 8), 16) % 1000000;
}

const spoken = (l) => l.kind === "dialogue" || l.kind === "narration";

// The line each option speaks: the character's longest calm line that fits in one breath,
// so voices are compared on the same real words without a strong emotion steering them.
export function castingLine(story, id) {
  const lines = story.scenes.flatMap((s) => s.lines).filter((l) => spoken(l) && l.speaker === id);
  if (!lines.length) return null;
  const fits = lines.filter((l) => l.text.length <= 200);
  const calm = fits.filter((l) => !l.emotion || ["neutral", "warm"].includes(l.emotion));
  const pool = calm.length ? calm : fits.length ? fits : lines;
  const best = pool.reduce((a, b) => (b.text.length > a.text.length ? b : a));
  return { id: best.id, text: best.text };
}

function usedLabels(options) {
  const actors = new Set();
  const voices = {};
  for (const [slug, c] of Object.entries(options?.characters || {})) {
    voices[slug] = new Set();
    for (const r of c.rounds || []) {
      for (const a of r.actors || []) actors.add(a.label);
      for (const v of r.voices || []) voices[slug].add(v.label);
    }
  }
  return { actors, voices };
}

// A draft lists, per character, empty actor slots and voice slots with their letters set.
// The agent fills labels, identity blocks and Inworld voice IDs; render does the rest.
export function plan(story, options, { characters = null, supporting = false } = {}) {
  const used = usedLabels(options);
  const out = { version: 1, style: "photorealistic", characters: {} };
  for (const c of story.characters) {
    if (characters && !characters.includes(c.slug) && !characters.includes(c.id)) continue;
    const line = castingLine(story, c.id);
    const looks = (c.outfits || []).length > 0 && (c.role === "main" || (supporting && c.role === "supporting"));
    if (!line && !looks) continue;
    const taken = used.voices[c.slug] || new Set();
    const letters = [...LETTERS].filter((x) => !taken.has(x)).slice(0, VOICES);
    out.characters[c.slug] = {
      id: c.id, name: c.name, role: c.role, summary: c.summary || "",
      facts: (c.facts || []).map((f) => f.text + (f.invented ? " (invented)" : "")),
      outfit: c.outfits?.[0]?.text || "",
      line,
      actors: looks ? Array.from({ length: ACTORS }, () => ({ label: "", summary: "", identity: "" })) : [],
      voices: line ? letters.map((label) => ({ label, voice: "", model: "inworld-tts-2", why: "" })) : [],
    };
  }
  out.taken = [...used.actors].sort();
  return out;
}

const SIDE = /\b(left|right)\b/gi;

export function check(draft, story, options) {
  const errors = [];
  const warnings = [];
  const used = usedLabels(options);
  const firstNames = new Set(story.characters.map((c) => c.name.split(/\s+/)[0].toLowerCase()));
  const seen = new Set();
  for (const [slug, c] of Object.entries(draft.characters || {})) {
    if (!story.characters.some((x) => x.slug === slug)) errors.push(`${slug}: not a character slug in story.json`);
    for (const a of c.actors || []) {
      const where = `${slug} actor ${a.label || "(no label)"}`;
      if (!/^[A-Z][a-z]+$/.test(a.label || "")) errors.push(`${where}: label must be one capitalised first name ("Darlene")`);
      else if (seen.has(a.label) || used.actors.has(a.label)) errors.push(`${where}: label already used in this story; every actor label is unique across characters and rounds`);
      else if (firstNames.has(a.label.toLowerCase())) errors.push(`${where}: label is a character's first name; pick a name no character has`);
      seen.add(a.label);
      if ((a.identity || "").length < 120) errors.push(`${where}: identity block missing or too short (who, build, hair, face, eyes, skin, details, outfit)`);
      else {
        if (!/\bwears?\b/i.test(a.identity)) warnings.push(`${where}: identity has no outfit sentence ("She wears ...")`);
        const bare = [...a.identity.matchAll(SIDE)].filter((m) => !/own\s+$/i.test(a.identity.slice(Math.max(0, m.index - 4), m.index)));
        if (bare.length) warnings.push(`${where}: bare "${bare[0][0]}"; write "her own ${bare[0][0].toLowerCase()}" so the side is the character's`);
      }
    }
    const ids = (c.actors || []).map((a) => a.identity.trim());
    if (new Set(ids).size < ids.length) errors.push(`${slug}: two actors share the same identity block; each option must look different`);
    const letters = new Set();
    for (const v of c.voices || []) {
      if (!/^[A-Z]$/.test(v.label || "")) errors.push(`${slug} voice: label must be one capital letter`);
      else if (letters.has(v.label) || used.voices[slug]?.has(v.label)) errors.push(`${slug} voice ${v.label}: letter already used for this character`);
      letters.add(v.label);
      if (!v.voice) errors.push(`${slug} voice ${v.label}: no Inworld voice ID`);
    }
    const names = (c.voices || []).map((v) => v.voice);
    if (new Set(names).size < names.length) errors.push(`${slug}: the same Inworld voice is offered twice`);
    if ((c.voices || []).length && !c.line?.text) errors.push(`${slug}: voices but no line to speak`);
    if (!(c.actors || []).length && !(c.voices || []).length) warnings.push(`${slug}: nothing to cast`);
  }
  return { errors, warnings };
}

// The same turnaround template the character-sheet skill uses, so a chosen actor's sheet
// is already the first sheet of that character.
export function actorCall(identity, seed, style = "photorealistic") {
  const prompt = `Professional character reference sheet of one original character, ${style}. Two rows of panels on a seamless light grey background, evenly spaced and aligned. Top row: three full-body views at the same scale, front view, side profile view facing right, back view, whole body from head to shoes in each. Bottom row: three head-and-shoulders close-ups, front, three-quarter view, side profile. The same character in every panel: ${identity.trim()} Outfit identical in every panel. Soft even three-point studio lighting, consistent colour. No text, no labels, no logos.`;
  return { tool: "generate_image", args: { prompt, aspect_ratio: "16:9", size: "large", seed } };
}

const draftHash = (c) => createHash("sha1").update(JSON.stringify({ a: c.actors, v: c.voices, l: c.line })).digest("hex").slice(0, 12);

// One new round per drafted character; a rerun of the same draft reuses its round and fills gaps.
export function rounds(draft, options) {
  const out = [];
  for (const [slug, c] of Object.entries(draft.characters || {})) {
    const existing = options.characters?.[slug]?.rounds || [];
    const hash = draftHash(c);
    const same = existing.find((r) => r.draft === hash);
    const n = same ? same.round : existing.reduce((m, r) => Math.max(m, r.round), 0) + 1;
    const dir = `casting/${slug}`;
    const round = same || {
      round: n, draft: hash, line: c.line || null,
      actors: (c.actors || []).map((a) => ({
        label: a.label, summary: a.summary || "", identity: a.identity.trim(),
        call: actorCall(a.identity, seedOf(`${slug}:${a.label}`), draft.style || "photorealistic"),
        image: `${dir}/r${n}-${a.label.toLowerCase()}.png`, status: "option",
      })),
      voices: (c.voices || []).map((v) => ({
        label: v.label, engine: "inworld", voice: v.voice, model: v.model || "inworld-tts-2", why: v.why || "",
        text: c.line.text, audio: `${dir}/r${n}-${v.label.toLowerCase()}.mp3`, status: "option",
      })),
    };
    out.push({ slug, name: c.name, round, isNew: !same });
  }
  return out;
}

export function findLabel(character, kind, label) {
  for (const r of character?.rounds || []) {
    const x = (r[kind] || []).find((o) => o.label.toLowerCase() === String(label).toLowerCase());
    if (x) return { round: r.round, option: x };
  }
  // A voice can also be named by its Inworld ID ("voice Niamh"); the latest round wins.
  if (kind === "voices") for (const r of [...(character?.rounds || [])].sort((a, b) => b.round - a.round)) {
    const x = (r.voices || []).find((o) => String(o.voice).toLowerCase() === String(label).toLowerCase());
    if (x) return { round: r.round, option: x };
  }
  return null;
}

export function pick(options, slug, { actor = null, voice = null } = {}) {
  const c = options.characters?.[slug];
  if (!c) throw new Error(`no casting rounds for ${slug}`);
  c.chosen = { ...(c.chosen || {}) };
  for (const [kind, key, label] of [["actors", "actor", actor], ["voices", "voice", voice]]) {
    if (!label) continue;
    const hit = findLabel(c, kind, label);
    if (!hit) throw new Error(`${slug}: no ${key} option ${label}`);
    for (const r of c.rounds) for (const o of r[kind] || []) if (o.status === "chosen") o.status = "option";
    hit.option.status = "chosen";
    c.chosen[key] = hit.option.label;
    // voice-kit reads the voice from chosen.round.
    if (key === "voice") c.chosen.round = hit.round;
    else c.chosen.actor_round = hit.round;
  }
  return c.chosen;
}

const esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// A link for the page: / between folders on Windows too.
const link = (from, to) => relative(from, to).split(sep).join("/");

export function pickerPage(story, options) {
  const title = story.title || "Casting";
  const sections = story.characters.map((ch) => {
    const c = options.characters?.[ch.slug];
    if (!c?.rounds?.length) return "";
    // Picks are said by first name ("For Rosa, I pick ..."), or the full name when two share it.
    const first = ch.name.split(/\s+/)[0];
    const who = story.characters.filter((x) => x.name.split(/\s+/)[0] === first).length > 1 ? ch.name : first;
    const latest = c.rounds.reduce((m, r) => Math.max(m, r.round), 0);
    const roundHtml = (r) => {
      const actors = (r.actors || []).map((a) => `<button class="card actor${a.status === "chosen" ? " chosen" : ""}" data-char="${esc(who)}" data-kind="image" data-label="${esc(a.label)}">
<span class="label">${esc(a.label)}</span><img loading="lazy" src="${esc(link("casting", a.image))}" alt="${esc(a.label)}: ${esc(a.summary)}"><span class="note">${esc(a.summary)}</span><a class="full" href="${esc(link("casting", a.image))}" target="_blank">full size</a></button>`).join("\n");
      const voices = (r.voices || []).map((v) => `<div class="card voice${v.status === "chosen" ? " chosen" : ""}" data-char="${esc(who)}" data-kind="voice" data-label="${esc(v.label)}" role="button" tabindex="0">
<span class="label">${esc(v.label)}</span><audio controls preload="none" src="${esc(link("casting", v.audio))}"></audio><span class="note">${esc(v.voice)}${v.why ? `: ${esc(v.why)}` : ""}</span></div>`).join("\n");
      return `${r.line ? `<p class="line">Line ${esc(r.line.id)}: &ldquo;${esc(r.line.text)}&rdquo;</p>` : ""}
${actors ? `<div class="actors">${actors}</div>` : ""}
${voices ? `<div class="voices">${voices}</div>` : ""}`;
    };
    const older = c.rounds.filter((r) => r.round !== latest).sort((a, b) => b.round - a.round)
      .map((r) => `<details><summary>Round ${r.round}</summary>${roundHtml(r)}</details>`).join("\n");
    const chosen = c.chosen ? [c.chosen.actor && `image ${esc(c.chosen.actor)}`, c.chosen.voice && `voice ${esc(c.chosen.voice)}`].filter(Boolean).join(", ") : "";
    return `<section id="${esc(ch.slug)}"><h2>${esc(ch.name)} <small>${esc(ch.role)}${chosen ? ` &middot; chosen: ${chosen}` : ""}</small></h2>
${ch.summary ? `<p class="summary">${esc(ch.summary)}</p>` : ""}
<h3>Round ${latest}</h3>
${roundHtml(c.rounds.find((r) => r.round === latest))}
${older}</section>`;
  }).join("\n");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Casting</title>
<style>
:root{--bg:#f6f5f2;--fg:#1d1d1b;--muted:#6b6a66;--card:#fff;--line:#dcdad4;--accent:#c2410c}
@media (prefers-color-scheme:dark){:root{--bg:#161615;--fg:#eeece8;--muted:#a3a19b;--card:#21211f;--line:#3a3936;--accent:#fb923c}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.45 system-ui,-apple-system,sans-serif}
header{position:sticky;top:0;z-index:2;background:var(--bg);border-bottom:1px solid var(--line);padding:12px 16px}
header h1{margin:0 0 6px;font-size:20px}main{max-width:1400px;margin:0 auto;padding:0 16px 80px}
#say{width:100%;min-height:44px;font:15px/1.4 inherit;padding:8px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--fg)}
.bar{display:flex;gap:8px;align-items:flex-start}.bar button{padding:10px 14px;border:0;border-radius:6px;background:var(--accent);color:#fff;font-weight:600;cursor:pointer}
section{border-top:1px solid var(--line);padding-top:8px;margin-top:24px}h2 small{font-weight:400;color:var(--muted);font-size:14px}
.summary,.line,.note{color:var(--muted)}.line{font-style:italic}
.actors{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px}
.voices{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;margin-top:12px}
.card{display:flex;flex-direction:column;gap:6px;text-align:left;font:inherit;color:inherit;background:var(--card);border:2px solid var(--line);border-radius:8px;padding:8px;cursor:pointer}
.card.selected{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent)}.card.chosen .label::after{content:" \\2713";color:var(--accent)}
.label{font-size:28px;font-weight:800;letter-spacing:.01em}img{width:100%;height:auto;border-radius:4px;display:block}audio{width:100%}
.full{font-size:13px;color:var(--muted)}details{margin-top:12px}summary{cursor:pointer;color:var(--muted)}
</style></head><body>
<header><h1>${esc(title)}: casting</h1>
<div class="bar"><textarea id="say" readonly placeholder="Click an image and a voice for each character; your picks appear here to paste into chat."></textarea><button id="copy">Copy</button></div></header>
<main>${sections}</main>
<script>
const picks = {};
const say = document.getElementById("say");
function render() {
  say.value = Object.entries(picks).map(([who, p]) => "For " + who + ", I pick " + [p.image && "image " + p.image, p.voice && "voice " + p.voice].filter(Boolean).join(" and ") + ".").join(" ");
}
function choose(el) {
  const who = el.dataset.char, kind = el.dataset.kind;
  document.querySelectorAll('.card[data-char="' + who + '"][data-kind="' + kind + '"]').forEach((x) => x.classList.remove("selected"));
  el.classList.add("selected");
  (picks[who] = picks[who] || {})[kind] = el.dataset.label;
  render();
}
document.querySelectorAll(".card").forEach((el) => {
  el.addEventListener("click", (e) => { if (e.target.closest("audio, a")) return; choose(el); });
  el.addEventListener("keydown", (e) => { if (e.key === "Enter") choose(el); });
});
document.getElementById("copy").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(say.value); } catch { say.select(); document.execCommand("copy"); }
});
</script></body></html>
`;
}

function parseArgs(argv) {
  const a = {};
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (["--pick", "--actor", "--voice"].includes(k)) a[k.slice(2)] = argv[++i];
    else if (k === "--characters") a.characters = argv[++i].split(",").map((x) => x.trim()).filter(Boolean);
    else if (["--plan", "--render", "--page", "--supporting", "--force", "--dry-run"].includes(k)) a[k.slice(2).replace("-r", "R")] = true;
    else if (k === "-h" || k === "--help") a.help = true;
    else rest.push(k);
  }
  a.folder = rest[0];
  return a;
}

const readJson = (f, fallback) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : fallback);
const writeJson = (f, v) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(v, null, 2) + "\n"); };

function main() {
  const a = parseArgs(process.argv.slice(2));
  if (a.help || !a.folder || !(a.plan || a.render || a.pick || a.page)) {
    console.log("Usage: node casting.mjs <story-folder> (--plan [--characters a,b] [--supporting] [--force] | --render [--dry-run] | --pick slug [--actor Label] [--voice Letter] | --page)");
    process.exit(a.help ? 0 : 2);
  }
  const folder = resolve(a.folder);
  const story = readJson(join(folder, "story.json"), null);
  if (!story) { console.error(`no story.json in ${folder}`); process.exit(2); }
  const optionsFile = join(folder, "casting", "casting-options.json");
  const draftFile = join(folder, "casting", "draft.json");
  const pageFile = join(folder, "casting", "index.html");
  const options = readJson(optionsFile, { version: 1, characters: {} });

  if (a.plan) {
    const old = readJson(draftFile, null);
    if (old && !old.rendered && !a.force) { console.error(`${draftFile} has not been rendered; finish it, or pass --force to replace it`); process.exit(2); }
    const draft = plan(story, options, { characters: a.characters, supporting: a.supporting });
    if (!Object.keys(draft.characters).length) { console.error("nobody to cast in that selection"); process.exit(2); }
    writeJson(draftFile, draft);
    for (const [slug, c] of Object.entries(draft.characters))
      console.log(`  ${slug}: ${c.actors.length} actors, ${c.voices.length} voices (${c.voices.map((v) => v.label).join(", ") || "none"})${c.line ? `, line ${c.line.id}` : ""}`);
    console.log(`wrote ${draftFile}; fill each actor's label and identity and each voice's Inworld ID, then run --render`);
    return;
  }

  if (a.pick) {
    const slug = story.characters.find((c) => c.slug === a.pick || c.id === a.pick)?.slug || a.pick;
    if (!a.actor && !a.voice) { console.error("--pick needs --actor, --voice or both"); process.exit(2); }
    try { pick(options, slug, { actor: a.actor, voice: a.voice }); } catch (e) { console.error(e.message); process.exit(2); }
    writeJson(optionsFile, options);
    writeFileSync(pageFile, pickerPage(story, options));
    console.log(`${slug}: chosen ${JSON.stringify(options.characters[slug].chosen)}`);
    return;
  }

  if (a.page) {
    writeFileSync(pageFile, pickerPage(story, options));
    console.log(`picker page: ${pageFile}`);
    return;
  }

  const draft = readJson(draftFile, null);
  if (!draft) { console.error(`no ${draftFile}; run --plan first`); process.exit(2); }
  // Rounds the draft already made are part of `options`; check labels against the others only.
  const others = { characters: Object.fromEntries(Object.entries(options.characters).map(([slug, c]) => {
    const hash = draft.characters?.[slug] && draftHash(draft.characters[slug]);
    return [slug, { ...c, rounds: (c.rounds || []).filter((r) => r.draft !== hash) }];
  })) };
  const { errors, warnings } = check(draft, story, others);
  for (const w of warnings) console.log(`  warning: ${w}`);
  if (errors.length) { for (const e of errors) console.error(`  error: ${e}`); process.exit(2); }

  const made = rounds(draft, options);
  const images = made.flatMap((m) => m.round.actors.filter((x) => !existsSync(join(folder, x.image))).map((x) => ({ slug: m.slug, x })));
  const voices = made.flatMap((m) => m.round.voices.filter((x) => !existsSync(join(folder, x.audio))).map((x) => ({ slug: m.slug, x })));
  const chars = voices.reduce((n, v) => n + v.x.text.length, 0);
  console.log(`${made.length} characters; ${images.length} actor sheets to draw (up to ${images.length * 2} min on MOSS), ${voices.length} voice samples (${chars} characters of Inworld TTS)`);
  for (const m of made) console.log(`  ${m.slug} round ${m.round.round}${m.isNew ? " (new)" : ""}: ${m.round.actors.map((x) => x.label).join(", ") || "no actors"}; voices ${m.round.voices.map((v) => `${v.label}=${v.voice}`).join(", ") || "none"}`);
  if (a.dryRun) { if (images[0]) console.log(`\nfirst call:\n${JSON.stringify(images[0].x.call, null, 2)}`); return; }

  // Record the rounds first, so a stopped run resumes with the same labels and seeds.
  for (const m of made) {
    const c = (options.characters[m.slug] ||= { chosen: null, rounds: [] });
    if (m.isNew) c.rounds.push({ ...m.round, date: new Date().toISOString().slice(0, 10) });
  }
  writeJson(optionsFile, options);

  let failed = 0;
  if (voices.length) {
    const inworld = process.env.CASTING_INWORLD || join(HERE, "..", "..", "inworld-tts", "scripts", "inworld-tts.sh");
    if (!existsSync(inworld)) { console.error(`error: inworld-tts.sh not found at ${inworld}. Install inworld-tts beside casting, or set CASTING_INWORLD.`); process.exit(3); }
    if (!process.env.INWORLD_API_KEY) { console.error("error: INWORLD_API_KEY is not set"); process.exit(3); }
    for (const { slug, x } of voices) {
      const out = join(folder, x.audio);
      mkdirSync(dirname(out), { recursive: true });
      const r = runScript(inworld, [x.text, "--voice", x.voice, "--model", x.model, "--format", "mp3", "-o", out], { encoding: "utf8" });
      if (r.status !== 0 || !existsSync(out)) { failed++; console.error(`  failed ${slug} voice ${x.label} (${x.voice}): ${(r.stderr || r.stdout || "").trim().split("\n").slice(-2).join(" ")}`); }
      else console.log(`  voiced ${x.audio}`);
    }
  }
  if (images.length) {
    const moss = process.env.CASTING_MOSS || join(HERE, "..", "..", "moss-image", "scripts", "moss-image.sh");
    if (!existsSync(moss)) { console.error(`error: moss-image.sh not found at ${moss}. Install moss-image beside casting, or set CASTING_MOSS.`); process.exit(3); }
    const tmp = mkdtempSync(join(tmpdir(), "casting-"));
    const batch = join(tmp, "batch.json");
    writeFileSync(batch, JSON.stringify(images.map((i) => i.x.call)));
    const r = spawnSync(moss, ["run", "--batch", batch], { stdio: ["ignore", "pipe", "inherit"], encoding: "utf8", maxBuffer: 1 << 26 });
    rmSync(tmp, { recursive: true, force: true });
    const rows = (r.stdout || "").split("\n").filter((x) => x.startsWith("{")).map((x) => JSON.parse(x));
    if (!rows.length) { console.error("error: moss-image returned nothing; run its status check"); process.exit(3); }
    for (const row of rows) {
      const i = images[row.call];
      if (!i) continue;
      if (row.error || !row.path) { failed++; console.error(`  failed ${i.slug} actor ${i.x.label}: ${row.error}`); continue; }
      const out = join(folder, i.x.image);
      mkdirSync(dirname(out), { recursive: true });
      copyFileSync(row.path, out);
      console.log(`  drew ${i.x.image} (${Math.round(row.wall_seconds || 0)} s)`);
    }
  }
  if (!failed) writeJson(draftFile, { ...draft, rendered: true });
  writeFileSync(pageFile, pickerPage(story, options));
  console.log(`${failed ? `${failed} failed; rerun --render to retry them. ` : ""}picker page: ${pageFile}`);
  if (failed) process.exit(1);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
