#!/usr/bin/env node
// Draw a screenplay's visual lines as panels with the local MOSS-Image model.
// Usage:
//   node story-panels.mjs <story-folder> --init                      write panels/identities.json and panels/shots.json to review
//   node story-panels.mjs <story-folder> --refresh slug[,slug]       rebuild those characters' entries (after a re-cast or new sheets)
//   node story-panels.mjs <story-folder> --trial --scene S01         one scene in all five styles, with a picker page
//   node story-panels.mjs <story-folder> --style cinematic [--chapter C01 | --scene S01] [--aspect 9:16]
// Common: --dry-run, --force, --quality draft|standard|high
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));

export const STYLES = {
  realistic: { before: "Photorealistic documentary photograph", after: "natural light, true-to-life colour, sharp focus, 35mm lens" },
  cinematic: { before: "Cinematic film still, widescreen", after: "dramatic motivated lighting, rich colour grade, shallow depth of field, anamorphic lens" },
  illustrated: { before: "Painterly storybook illustration", after: "gouache and watercolour textures, soft edges, warm hand-painted colour" },
  // "comic book panel" made MOSS letter a caption box; describe the drawing instead.
  comic: { before: "Bold American comic art illustration", after: "thick black ink outlines, flat colours, halftone dot shading, dynamic framing, full-bleed artwork with no borders" },
  // Outfit colours still tint MOSS's manga, so the image is made greyscale after drawing.
  manga: { before: "Black-and-white manga panel", after: "monochrome black ink on white paper with no colour, clean linework, screentone shading, expressive faces, dramatic angles", gray: true },
};
// Comic styles invite caption boxes, and MOSS letters them as garbled words, so ban them by name.
const NO_TEXT = "No text, no lettering, no caption boxes, no speech bubbles, no signs with writing, no logos.";
// A line that says what a sign or card reads needs that writing, so the sign clause is dropped.
const NO_TEXT_BUT_SIGNS = "No other text, no caption boxes, no speech bubbles, no logos.";
const noText = (line) => (/\bread(s|ing)?\b/i.test(line.text) ? NO_TEXT_BUT_SIGNS : NO_TEXT);
// Without a count MOSS sometimes draws a lone character twice. The count names who is in the
// picture: "two people" with a cat in the shot drew two men and two cats.
export const countSentence = (names) =>
  names.length === 0 ? "No people in the picture."
  : names.length === 1 ? `Only ${names[0]} in the picture, drawn once.`
  : names.length === 2 ? `Only ${names[0]} and ${names[1]} in the picture, each drawn once.`
  : "";
const SIZE = { "16:9": [1344, 768], "9:16": [768, 1344] };

const wearsSentence = /\s*(?:He|She|They|It) wears?\b[^.]*\./g;

// Default identities: the character file's identity block (without its outfit) when character-sheet
// made one, otherwise the story's facts. The agent reviews and edits panels/identities.json.
export function initIdentities(story, readCharacterFile = () => null) {
  const out = {};
  for (const c of story.characters) {
    if (c.role === "narrator" || !(c.outfits || []).length) continue;
    const file = readCharacterFile(c.slug);
    const block = file && /## Identity block\s*```text\s*([\s\S]*?)```/.exec(file)?.[1];
    const seed = file && /^Seed:\s*(\d+)/m.exec(file)?.[1];
    const facts = (c.facts || []).map((f) => f.text.replace(/\.$/, "")).join(". ");
    const base = block ? block.replace(wearsSentence, " ").replace(/\s+/g, " ").trim() : `${facts}.`;
    out[c.id] = { name: c.name, seed: seed ? Number(seed) : seedOf(c.id), base, look: base, outfits: Object.fromEntries(c.outfits.map((o) => [o.id, o.text])) };
    // A look that changes the head (a haircut, an injury) gets its own base without the old hair;
    // its outfit sentence describes the new look.
    const heads = c.outfits.filter((o) => o.changes_head);
    if (heads.length) out[c.id].bases = Object.fromEntries(heads.map((o) => [o.id, base.split(/(?<=\.)\s+/).filter((x) => !/\bhair\b/i.test(x)).join(" ")]));
    // character-sheet writes each look in its Outfits list; a "(changes head)" look carries its own
    // full block (the cast actor's new hair, in their colour), which beats the story's outfit text.
    for (const m of (file && /## Outfits\s*\n([\s\S]*?)(?:\n## |$)/.exec(file)?.[1].matchAll(/^- ([\w-]+)( \(changes head\))?: (.+)$/gm)) || []) {
      const [, id, head, text] = m;
      if (!(id in out[c.id].outfits)) continue;
      if (!head) { out[c.id].outfits[id] = text.trim(); continue; }
      const at = text.search(/\b(?:He|She|They|It) wears?\b/);
      if (at <= 0) continue;
      (out[c.id].bases ||= {})[id] = text.slice(0, at).trim();
      out[c.id].outfits[id] = text.slice(at).trim();
    }
  }
  return { characters: out, settings: Object.fromEntries(story.scenes.map((s) => [s.id, setting(s.heading)])) };
}

// Every visual line starts as its own shot; the agent rewrites each one as a single frozen frame.
export function initShots(story) {
  return Object.fromEntries(visualLines(story).map(({ line }) => [line.id, line.text]));
}

export function seedOf(text) {
  return parseInt(createHash("sha1").update(text).digest("hex").slice(0, 6), 16);
}

// Which cast members a visual line shows: their ID, full name or first name, or a name word no other
// character shares. "Vance" names both Rosa Vance and Theo Vance, so it names neither.
export function inShot(line, scene, kit) {
  const identities = kit.characters;
  const count = {};
  for (const c of Object.values(identities)) for (const w of new Set(c.name.split(/\s+/))) count[w.toLowerCase()] = (count[w.toLowerCase()] || 0) + 1;
  const escape = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return Object.keys(scene.cast || {}).filter((id) => {
    const name = identities[id]?.name || "";
    const parts = name.split(/\s+/).filter(Boolean);
    // A first name two characters share ("Guard Captain", "Guard Sergeant") names neither.
    const first = parts[0] && count[parts[0].toLowerCase()] === 1 ? parts[0] : null;
    const words = [id, id.replace(/_/g, " "), name, first, ...parts.filter((w) => w.length > 2 && count[w.toLowerCase()] === 1)].filter(Boolean);
    return words.some((w) => new RegExp(`\\b${escape(w)}\\b`, "i").test(line.text));
  });
}

// Scene settings default to the slug line; the agent rewrites them in identities.json ("settings").
export function setting(heading) {
  const m = /^(INT\.|EXT\.|INT\.\/EXT\.)\s*(.+?)\s*-\s*(.+)$/.exec(heading) || [];
  const where = (m[2] || heading).toLowerCase();
  const inOut = m[1] === "EXT." ? "outdoors" : "indoors";
  return `${inOut}, ${where}, ${(m[3] || "").toLowerCase()}`;
}

// Names in capitals ("ROSA sits") read as shouting to the model; use the character's name.
function readable(text, kit) {
  let t = text;
  const identities = kit.characters;
  for (const [id, who] of Object.entries(identities)) t = t.replace(new RegExp(`\\b${id}\\b`, "g"), who.name);
  return t;
}

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const escapeRe = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// "He wears a grey coat." reads as "wearing a grey coat" inside a shot.
export const wearing = (outfit) => outfit.trim().replace(/^(?:He|She|They|It) wears?\s+/i, "wearing ").replace(/\.\s*$/, "");

// Each character is described once, in brackets after their first mention in the shot. Describing
// a character twice (in the shot, then again in a look sentence) drew them twice; a 12-panel test
// on one story went from 8 right to 10 right with this change alone.
export function inlineLooks(shot, who, scene, kit) {
  let out = shot;
  for (const cid of who) {
    const c = kit.characters[cid];
    const outfit = scene.cast?.[cid];
    let look = (c.bases?.[outfit] ?? c.look ?? c.base).trim().replace(/\.\s*$/, "");
    look = look.replace(/^(A|An|The)\b/, (m) => m.toLowerCase());
    const desc = [look, c.outfits?.[outfit] ? wearing(c.outfits[outfit]) : ""].filter(Boolean).join(", ");
    // A name word another character shares ("Vance") marks neither of them.
    const parts = c.name.split(/\s+/).filter((w) => w.length > 2 && !Object.entries(kit.characters).some(([o, x]) => o !== cid && x.name.split(/\s+/).includes(w)));
    const words = [c.name, ...parts, cid, cid.replace(/_/g, " ")].sort((x, y) => y.length - x.length);
    const any = new RegExp(`\\b(?:${words.map(escapeRe).join("|")})\\b`);
    // Prefer a plain mention to a possessive one ("Theo's feet").
    const plain = new RegExp(`\\b(?:${words.map(escapeRe).join("|")})\\b(?!['’]s\\b)`);
    const m = plain.exec(out) || any.exec(out);
    out = m ? `${out.slice(0, m.index + m[0].length)} (${desc})${out.slice(m.index + m[0].length)}` : `${out} ${c.name} (${desc}).`;
  }
  return out;
}

export function panelCall(story, scene, line, kit, style, aspect = "16:9") {
  const st = STYLES[style];
  if (!st) throw new Error(`unknown style ${style}; use one of ${Object.keys(STYLES).join(", ")}`);
  const identities = kit.characters;
  // A line ID in settings overrides its scene: a shot out of a bedroom window drew the bedroom.
  const where = kit.settings?.[line.id] ?? kit.settings?.[scene.id] ?? setting(scene.heading);
  // The shot from panels/shots.json (one frozen frame: framing, who is where and how big) leads the
  // prompt and the setting follows as background; without one the visual line stands in. An entry
  // is a string, or { shot, outfits: { ID: outfit } } when the moment changes a look (a hat knocked off).
  const entry = kit.shots?.[line.id];
  const shot = readable(typeof entry === "string" ? entry : entry?.shot ?? line.text, kit);
  for (const [cid, look] of Object.entries(entry?.outfits || {}))
    if (!identities[cid]?.outfits?.[look]) throw new Error(`shots.json ${line.id}: ${cid} has no outfit "${look}"`);
  const cast = entry?.outfits ? { ...scene, cast: { ...scene.cast, ...entry.outfits } } : scene;
  // Everyone the shot names goes in one prompt. Two layout boxes drew a held cat twice, a cat the
  // size of a man, and a woman leaning from a window standing in the street; one prompt with each
  // character described once kept two people's traits apart in every test.
  const who = inShot({ text: shot }, cast, kit);
  const names = who.map((cid) => identities[cid].name);
  const seed = who.length ? identities[who[0]].seed : seedOf(line.id);
  const prompt = `${st.before}. ${inlineLooks(shot, who, cast, kit)} ${countSentence(names)} Background: ${cap(where)}. ${cap(st.after)}. ${noText({ text: shot })}`.replace(/\s+/g, " ");
  return { who, call: { tool: "generate_image", args: { prompt, aspect_ratio: aspect, size: "large", seed } } };
}

export function visualLines(story, { scene = null, chapter = null, chapters = [] } = {}) {
  let range = null;
  if (chapter) {
    const c = chapters.find((x) => x.id === chapter);
    if (!c) throw new Error(`no chapter ${chapter} in chapters.json`);
    range = new Set(c.scenes);
  }
  const out = [];
  for (const s of story.scenes) {
    if (scene && s.id !== scene) continue;
    if (range && !range.has(s.id)) continue;
    for (const l of s.lines) if (l.kind === "visual") out.push({ scene: s, line: l });
  }
  return out;
}

// Panels must change at least once a minute while the audio plays.
export function gaps(timeline, limit = 60) {
  const out = [];
  for (const c of timeline?.chapters || []) {
    const starts = c.visuals.map((v) => v.start).sort((a, b) => a - b).concat(c.seconds);
    for (let i = 1; i < starts.length; i++) if (starts[i] - starts[i - 1] > limit)
      out.push(`${c.id}: no new panel for ${Math.round(starts[i] - starts[i - 1])} s after ${Math.round(starts[i - 1])} s`);
  }
  return out;
}

function parseArgs(argv) {
  const a = { aspect: "16:9", quality: "standard" };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (["--style", "--scene", "--chapter", "--aspect", "--quality"].includes(k)) a[k.slice(2)] = argv[++i];
    else if (k === "--styles") a.styles = argv[++i].split(",").map((x) => x.trim()).filter(Boolean);
    else if (k === "--refresh") a.refresh = argv[++i].split(",").map((x) => x.trim()).filter(Boolean);
    else if (k === "--accept") a.accept = argv[++i].split(",").map((x) => x.trim()).filter(Boolean);
    else if (k === "--reseed") a.reseed = argv[++i].split(",").map((x) => x.trim()).filter(Boolean);
    else if (k === "--trial") a.trial = true;
    else if (k === "--init") a.init = true;
    else if (k === "--force") a.force = true;
    else if (k === "--dry-run") a.dryRun = true;
    else if (k === "-h" || k === "--help") a.help = true;
    else rest.push(k);
  }
  a.folder = rest[0];
  return a;
}

function trialPage(sceneId, styles, items) {
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const rows = items.map(({ line }) => `<section><p class="line">${esc(line.id)}: ${esc(line.text)}</p><div class="grid">${styles
    .map((s) => `<figure><img loading="lazy" src="${s}/${line.id}.png" alt="${esc(s)}: ${esc(line.text)}"><figcaption>${s}</figcaption></figure>`).join("")}</div></section>`).join("\n");
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Panel styles</title>
<style>:root{color-scheme:light dark;--bg:#fafaf7;--fg:#1d1d1b;--mute:#6b6b66;--line:#e2e0da}@media (prefers-color-scheme:dark){:root{--bg:#161615;--fg:#eceae4;--mute:#9a978f;--line:#2e2d2a}}
body{background:var(--bg);color:var(--fg);font:15px/1.45 system-ui,sans-serif;margin:0;padding:16px}section{border-top:1px solid var(--line);padding:12px 0}.line{color:var(--mute);max-width:70ch}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px}figure{margin:0}img{width:100%;height:auto;border-radius:6px;display:block}figcaption{font-weight:600;padding-top:4px}</style>
<h1>Panel styles: scene ${esc(sceneId)}</h1><p class="line">The same panels in each style, same seeds. Pick one style for the whole story.</p>${rows}`;
}

function main() {
  const a = parseArgs(process.argv.slice(2));
  if (a.help || !a.folder) {
    console.log("Usage: node story-panels.mjs <story-folder> (--init | --refresh slug[,slug] | --trial --scene S01 | --style NAME [--chapter C01 | --scene S01]) [--aspect 16:9|9:16] [--quality draft|standard|high] [--reseed L0010,..] [--accept L0010,..] [--force] [--dry-run]");
    process.exit(a.help ? 0 : 2);
  }
  const folder = resolve(a.folder);
  const story = JSON.parse(readFileSync(join(folder, "story.json"), "utf8"));
  const idFile = join(folder, "panels", "identities.json");
  const read = (slug) => { const f = join(folder, "characters", slug, "character.md"); return existsSync(f) ? readFileSync(f, "utf8") : null; };
  if (a.refresh) {
    // Only the named characters change; hand-edited settings and other characters stay.
    if (!existsSync(idFile)) { console.error(`no ${idFile}; run --init first`); process.exit(2); }
    const kit = JSON.parse(readFileSync(idFile, "utf8"));
    const fresh = initIdentities(story, read);
    for (const slug of a.refresh) {
      const c = story.characters.find((x) => x.slug === slug || x.id === slug);
      if (!c || !fresh.characters[c.id]) { console.error(`no drawable character ${slug}`); process.exit(2); }
      kit.characters[c.id] = fresh.characters[c.id];
      console.log(`refreshed ${c.id}${read(c.slug) ? " from its character file" : " from story facts"}`);
    }
    writeFileSync(idFile, JSON.stringify(kit, null, 2) + "\n");
    return;
  }
  if (a.init || !existsSync(idFile)) {
    if (existsSync(idFile) && !a.force) { console.error(`${idFile} exists; edit it, or pass --force to rebuild it`); process.exit(2); }
    mkdirSync(dirname(idFile), { recursive: true });
    writeFileSync(idFile, JSON.stringify(initIdentities(story, read), null, 2) + "\n");
    console.log(`wrote ${idFile}; check each "base" reads as one picture-ready description (age, gender, build, hair, face, eyes, skin), and shorten each "look"`);
    const shotsFile = join(folder, "panels", "shots.json");
    if (!existsSync(shotsFile)) {
      writeFileSync(shotsFile, JSON.stringify(initShots(story), null, 2) + "\n");
      console.log(`wrote ${shotsFile}; rewrite each visual line as one shot before drawing`);
    }
    if (a.init) return;
  }
  const identities = JSON.parse(readFileSync(idFile, "utf8"));
  const shotsFile = join(folder, "panels", "shots.json");
  identities.shots = existsSync(shotsFile) ? JSON.parse(readFileSync(shotsFile, "utf8")) : {};
  if (!SIZE[a.aspect]) { console.error("--aspect must be 16:9 or 9:16"); process.exit(2); }
  const chapters = existsSync(join(folder, "chapters.json")) ? JSON.parse(readFileSync(join(folder, "chapters.json"), "utf8")).chapters : [];
  const styles = a.trial ? (a.styles || Object.keys(STYLES)) : [a.style];
  for (const st of styles) if (!STYLES[st]) { console.error(`unknown style ${st}; use ${Object.keys(STYLES).join(", ")}`); process.exit(2); }
  if (!a.trial && !STYLES[a.style]) { console.error(`--style must be one of ${Object.keys(STYLES).join(", ")} (or use --trial)`); process.exit(2); }
  if (a.trial && !a.scene) { console.error("--trial needs --scene"); process.exit(2); }
  const items = visualLines(story, { scene: a.scene, chapter: a.chapter, chapters });
  if (!items.length) { console.error("no visual lines in that selection"); process.exit(2); }
  if (a.reseed && a.reseed.some((id) => !items.some((x) => x.line.id === id))) { console.error("--reseed names a line outside this selection"); process.exit(2); }
  if (a.accept && a.accept.some((id) => !items.some((x) => x.line.id === id))) { console.error("--accept names a line outside this selection"); process.exit(2); }

  const suffix = a.aspect === "9:16" ? "-vertical" : "";
  const jobs = [];
  for (const style of styles) {
    const dir = a.trial ? join(folder, "panels", "trial", style + suffix) : join(folder, "panels", style + suffix);
    const recordFile = join(dir, "panels.json");
    const record = existsSync(recordFile) ? JSON.parse(readFileSync(recordFile, "utf8")) : {};
    for (const { scene, line } of items) {
      const { who, call } = panelCall(story, scene, line, identities, style, a.aspect);
      // A redraw with a new seed (a doubled figure, a wrong pose) is kept as a take number.
      const take = (record[line.id]?.take || 0) + (a.reseed?.includes(line.id) ? 1 : 0);
      if (take) call.args.seed += 7919 * take;
      if (a.quality !== "standard") call.args.quality = a.quality;
      const hash = createHash("sha1").update(JSON.stringify(call)).digest("hex").slice(0, 12);
      const out = join(dir, `${line.id}.png`);
      // --accept keeps a panel you checked when only the prompt wording changed: it is stamped
      // with the new prompt instead of drawn again.
      const fresh = existsSync(out) && (record[line.id]?.hash === hash || !!a.accept?.includes(line.id));
      jobs.push({ style, dir, recordFile, line, scene, who, call, hash, out, take, todo: a.force || !fresh });
    }
  }
  const unshot = items.filter(({ line }) => { const e = identities.shots[line.id]; return !e || (typeof e === "string" ? e : e.shot) === line.text; });
  if (unshot.length) console.log(`warning: ${unshot.length} of ${items.length} panels use their visual line as the shot (${unshot.slice(0, 8).map((x) => x.line.id).join(", ")}${unshot.length > 8 ? ", ..." : ""}); write each one in panels/shots.json`);
  const todo = jobs.filter((j) => j.todo);
  console.log(`${jobs.length} panels (${styles.join(", ")}, ${a.aspect}); ${todo.length} to draw, about ${Math.round(todo.length * 2)} min on MOSS`);
  for (const j of todo.slice(0, 50)) console.log(`  ${j.style}/${j.line.id} ${j.call.tool} seed ${j.call.args.seed}${j.who.length ? ` [${j.who.join(", ")}]` : ""}`);
  if (todo.length > 50) console.log(`  ... and ${todo.length - 50} more`);
  if (a.dryRun) { if (todo[0]) console.log(`\nfirst call:\n${JSON.stringify(todo[0].call, null, 2)}`); return; }

  let failed = 0;
  if (todo.length) {
    const moss = process.env.STORY_PANELS_MOSS || join(HERE, "..", "..", "moss-image", "scripts", "moss-image.sh");
    if (!existsSync(moss)) { console.error(`error: moss-image.sh not found at ${moss}. Install moss-image beside story-panels, or set STORY_PANELS_MOSS.`); process.exit(3); }
    const tmp = mkdtempSync(join(tmpdir(), "story-panels-"));
    const batch = join(tmp, "batch.json");
    writeFileSync(batch, JSON.stringify(todo.map((j) => j.call)));
    const r = spawnSync(moss, ["run", "--batch", batch], { stdio: ["ignore", "pipe", "inherit"], encoding: "utf8", maxBuffer: 1 << 26 });
    rmSync(tmp, { recursive: true, force: true });
    const rows = (r.stdout || "").split("\n").filter((x) => x.startsWith("{")).map((x) => JSON.parse(x));
    for (const row of rows) {
      const j = todo[row.call];
      if (!j) continue;
      if (row.error || !row.path) { failed++; console.error(`  failed ${j.style}/${j.line.id}: ${row.error}`); continue; }
      mkdirSync(j.dir, { recursive: true });
      if (STYLES[j.style].gray) {
        const g = spawnSync("ffmpeg", ["-y", "-v", "error", "-i", row.path, "-vf", "format=gray", j.out], { encoding: "utf8" });
        if (g.status !== 0) { failed++; console.error(`  ffmpeg could not make ${j.out} greyscale: ${g.stderr}`); continue; }
      } else copyFileSync(row.path, j.out);
      j.drawn = { seconds: row.wall_seconds };
    }
    if (!rows.length) { console.error("error: moss-image returned nothing; run its status check"); process.exit(3); }
  }
  // Record what each panel was drawn from, so a changed prompt or identity redraws it.
  for (const recordFile of new Set(jobs.map((j) => j.recordFile))) {
    const record = existsSync(recordFile) ? JSON.parse(readFileSync(recordFile, "utf8")) : {};
    for (const j of jobs.filter((x) => x.recordFile === recordFile && existsSync(x.out) && (!x.todo || x.drawn)))
      record[j.line.id] = { scene: j.scene.id, file: `${j.line.id}.png`, characters: j.who, take: j.take, hash: j.hash, call: j.call };
    mkdirSync(dirname(recordFile), { recursive: true });
    writeFileSync(recordFile, JSON.stringify(record, null, 2) + "\n");
  }
  console.log(`drew ${todo.length - failed} panels${failed ? `, ${failed} failed (rerun to retry)` : ""}`);
  if (a.trial) {
    const page = join(folder, "panels", "trial", "index.html");
    const drawn = Object.keys(STYLES).map((st) => st + suffix).filter((st) => existsSync(join(folder, "panels", "trial", st)));
    writeFileSync(page, trialPage(a.scene, drawn, items));
    console.log(`picker page: ${page}`);
  }
  const tlFile = join(folder, "timeline.json");
  if (existsSync(tlFile)) for (const g of gaps(JSON.parse(readFileSync(tlFile, "utf8")))) console.log(`  warning: ${g}; add a visual line in story.json there`);
  if (failed) process.exit(1);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
