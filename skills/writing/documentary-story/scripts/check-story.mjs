#!/usr/bin/env node
// Checks a documentary-story folder (story.md and facts.md), and writes texts from it. Node 20 or newer, no packages.
//   node check-story.mjs <folder>                   errors and warnings; exit 1 on errors
//   node check-story.mjs <folder> --plan            the same for the plan and the facts, before any scene is written
//   node check-story.mjs <folder> --retime          keeps the length of every row and counts all times anew, in story.md
//   node check-story.mjs <folder> --readers <dir>   order, reveals, script, pictures and cold/chapter-N (.txt) for fresh readers
//   node check-story.mjs <folder> --script <dir>    one script file for each chapter, in the format of the narrate skill
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const KINDS = ["filmed", "photo", "document", "graphic", "rebuilt", "imagined"];
const SURE = ["certain", "one source", "disputed", "unknown"];
const DOUBT = /\b(allegedly|reportedly|supposedly|apparently|perhaps|maybe|probably|possibly|unclear|unknown|disputed?s?|disagrees?|differ|nobody (knows|has proved)|no one (knows|has proved)|not known|not proven|never known|we do not know|we don't know|uncertain|according to|by (most|some|his|her|their) (own )?accounts?|claims?|claimed|suspects?|suspected|believes?|believed|says?|said|writes|wrote|may|might|could have|would have|estimates?|some say|others say|no published|found no|(about|around|between) (an?|half|\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(thir|four|fif|six|seven|eigh|nine)teen|(twen|thir|for|fif|six|seven|eigh|nine)ty|hundreds?|thousands?|millions?))\b/i;
const WORDS_PER_SECOND = 3; // while a narrator speaks, measured on narrate; rests come on top
const words = (s) => (s.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,:%-]*/gu) ?? []).length;
export const seconds = (t) => t.split(":").reduce((a, b) => a * 60 + Number(b), 0);
export const stamp = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}` : `${Math.floor(s / 60)}`) + `:${String(Math.round(s % 60)).padStart(2, "0")}`;

/** Every Markdown table outside code fences: { heading, line, header, rows: [{ line, cells }] }, cells keyed by lower-case header. */
export function tables(md) {
  const out = []; let heading = "", fence = false, t = null;
  const split = (l) => l.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
  const lines = md.split(/\r?\n/);
  lines.forEach((l, i) => {
    if (/^\s*(```|~~~)/.test(l)) fence = !fence;
    if (fence) return;
    if (/^#{1,6}\s/.test(l)) { heading = l.replace(/^#+\s*/, "").trim(); t = null; return; }
    if (!l.trim().startsWith("|")) { t = null; return; }
    if (!t) {
      if (/^\s*\|?[\s:|-]+$/.test(lines[i + 1] ?? "")) { t = { heading, line: i + 1, header: split(l).map((h) => h.toLowerCase()), rows: [] }; out.push(t); }
      return;
    }
    if (/^[\s:|-]+$/.test(l)) return;
    const c = split(l); if (c.every((x) => !x)) return;
    t.rows.push({ line: i + 1, count: c.length, cells: Object.fromEntries(t.header.map((h, k) => [h, c[k] ?? ""])) });
  });
  return out;
}
const col = (row, start) => { const k = Object.keys(row.cells).find((h) => h.startsWith(start)); return k ? row.cells[k] : ""; };
const find = (ts, ...starts) => ts.filter((t) => starts.every((s) => t.header.some((h) => h.startsWith(s))));

/** "Hear" cell to parts: { who, kind, text }. The narrator has kind "narrator". */
export function voices(cell) {
  return cell.split(/<br\s*\/?>/i).map((s) => s.trim()).filter((s) => s && !/^(nothing|silence|none|-)\.?$/i.test(s)).map((s) => {
    const m = s.match(/^\**([^:*"“]{2,60}?)\s*\((archive|interview|read)\)\**\s*:\s*\**\s*(.*)$/i);
    const text = (m ? m[3] : s.replace(/^\**narrator\**\s*(\([^)]*\))?\s*:\s*\**/i, "")).trim().replace(/^["“](.*)["”]$/, "$1");
    return m ? { who: m[1].trim(), kind: m[2].toLowerCase(), text } : { who: "Narrator", kind: "narrator", text };
  });
}

export function load(dir) {
  const read = (f) => { const p = join(dir, f); if (!existsSync(p)) throw new Error(`${p} is missing`); return readFileSync(p, "utf8"); };
  const story = tables(read("story.md")), facts = tables(read("facts.md"));
  const title = readFileSync(join(dir, "story.md"), "utf8").match(/^#\s+(.+)$/m)?.[1] ?? "";
  const factRows = find(facts, "id", "fact", "source").flatMap((t) => t.rows);
  const chapters = find(story, "time", "hear", "see").map((t) => ({ name: t.heading, line: t.line, header: t.header, rows: t.rows.map((r) => {
    const m = r.cells.time.match(/^(\d+(?::\d\d){1,2})\s*(?:to|-|–)\s*(\d+(?::\d\d){1,2})$/);
    return { ...r, from: m ? seconds(m[1]) : null, to: m ? seconds(m[2]) : null, voices: voices(r.cells.hear), kind: col(r, "picture") };
  }) }));
  return { title, factRows, chapters, plan: find(story, "chapter", "who wants")[0], reveals: find(story, "reveal")[0], people: find(story, "person", "closing")[0] };
}

export function check(dir, planOnly = false) {
  const s = load(dir), errors = [], warnings = [], info = [];
  const err = (l, m) => errors.push(`${l}: ${m}`), warn = (l, m) => warnings.push(`${l}: ${m}`);
  const facts = new Map();
  if (!s.factRows.length) err("facts.md", "no table with the columns Id, Fact, Source, Sure");
  for (const r of s.factRows) {
    const at = `facts.md:${r.line}`, id = r.cells.id; if (!id) continue;
    if (facts.has(id)) err(at, `${id} is there twice`);
    const sure = col(r, "sure").toLowerCase();
    facts.set(id, { sure, used: 0 });
    if (!col(r, "source").trim() || /^(-|\?|todo|tbd)$/i.test(col(r, "source"))) err(at, `${id} has no source`);
    if (!SURE.some((x) => sure.startsWith(x))) err(at, `${id}: Sure is "${sure}", use ${SURE.join(", ")}`);
    if (sure.startsWith("disputed") && !col(r, "who disagrees")) warn(at, `${id} is disputed, but nobody is named under Who disagrees`);
  }
  for (const [t, name] of [[s.plan, "chapters (Chapter, Who wants what)"], [s.reveals, "reveals (Reveal, Hint)"], [s.people, "people (Person, Closing line)"]]) if (!t) err("story.md", `no table for ${name}`);
  for (const r of s.reveals?.rows ?? []) if (!col(r, "hint")) err(`story.md:${r.line}`, `reveal without a hint: ${col(r, "reveal").slice(0, 60)}`);
  for (const r of s.people?.rows ?? []) if (!col(r, "closing")) err(`story.md:${r.line}`, `${col(r, "person")} has no closing line`);
  let planEnd = 0;
  s.plan?.rows.forEach((r, k) => {
    const at = `story.md:${r.line}`, name = col(r, "chapter"), m = col(r, "from").match(/^(\d+(?::\d\d){1,2})\s*(?:to|-|–)\s*(\d+(?::\d\d){1,2})$/);
    if (!m) err(at, `chapter "${name}": From, to is "${col(r, "from")}", not like 0:00 to 1:30`);
    else { if (seconds(m[1]) !== planEnd) err(at, `chapter "${name}" starts at ${m[1]}, but the one before ends at ${stamp(planEnd)}`); planEnd = seconds(m[2]); }
    if (k && !/^(but|so|because)\b/i.test(col(r, "link"))) warn(at, `chapter "${name}" has no link that starts with but, so or because`);
    if (!/[+-]?[0-3]/.test(col(r, "mood"))) warn(at, `chapter "${name}" has no mood`);
    const ids = col(r, "facts").match(/[A-Za-z]+\d+/g) ?? [];
    if (!ids.length) warn(at, `chapter "${name}" names no facts`);
    for (const id of ids) if (!facts.has(id)) err(at, `${id} is not in facts.md`); else if (planOnly) facts.get(id).used++;
  });
  if (planOnly) {
    if (planEnd) info.push(`planned length: ${stamp(planEnd)}, at most ${Math.round(planEnd * 2.5)} words`);
    const open = [...facts].filter(([, x]) => x.used && !x.sure.startsWith("certain")).map(([id, x]) => `${id} (${x.sure})`);
    if (open.length) info.push(`the plan leans on facts that are not certain: ${open.join(", ")}`);
    return { ok: !errors.length, errors, warnings, info };
  }
  if (!s.chapters.length) err("story.md", "no scene table with the columns Time, Hear, See (before the scenes are written, use --plan)");
  if (s.plan && s.chapters.length && s.plan.rows.length !== s.chapters.length) warn("story.md", `${s.plan.rows.length} chapters are planned and ${s.chapters.length} scene tables written`);
  let last = 0, total = 0;
  for (const c of s.chapters) {
    let n = 0; const start = c.rows[0]?.from ?? last;
    for (const need of ["facts", "picture"]) if (!c.header.some((h) => h.startsWith(need))) err(`story.md:${c.line}`, `the scene table has no column ${need}`);
    c.rows.forEach((r, k) => {
      const at = `story.md:${r.line}`;
      if (r.count !== c.header.length) err(at, `${r.count} cells in a table of ${c.header.length} columns (write \\| for a bar inside a cell)`);
      if (r.from === null) return err(at, `time "${r.cells.time}" is not like 4:10 to 4:22`);
      if (r.to <= r.from) err(at, "the row ends before it starts");
      if (r.from !== last) err(at, `starts at ${stamp(r.from)}, but the row before ends at ${stamp(last)}`);
      last = r.to;
      const w = r.voices.reduce((a, v) => a + words(v.text), 0), d = r.to - r.from; n += w;
      if (d > 0 && w / d > 3.3) warn(at, `${w} words in ${d} seconds is too fast to say`);
      const link = (r.cells.link ?? "").toLowerCase();
      if (/^(and|and then|then|also|next)$/.test(link)) warn(at, `link "${link}": the row is a list item`);
      if (!link && k) warn(at, "no link to the row before");
      const f = col(r, "facts"), ids = f.match(/[A-Za-z]+\d+/g) ?? [];
      if (!ids.length && !/^(-|none)$/i.test(f)) err(at, "no fact id; write - when the row claims nothing");
      if (!ids.length && w > 0) warn(at, `words without a fact: "${r.voices[0].text.slice(0, 60)}"`);
      for (const id of ids) {
        const x = facts.get(id); if (!x) { err(at, `${id} is not in facts.md`); continue; }
        x.used++;
        if (/^(disputed|unknown)/.test(x.sure) && w && !r.voices.some((v) => DOUBT.test(v.text))) warn(at, `${id} is ${x.sure}, and no doubt is heard`);
      }
      const kinds = r.kind.split(/<br\s*\/?>|;/i).map((x) => x.trim()).filter(Boolean);
      if (!kinds.length) err(at, "no kind of picture");
      for (const x of kinds) {
        const [, kind, mark] = x.match(/^(\w+)\s*(?::\s*(.*))?$/) ?? [, x, ""];
        if (!KINDS.includes(kind.toLowerCase())) err(at, `kind of picture "${x}", use ${KINDS.join(", ")}`);
        else if (/^(rebuilt|imagined)$/i.test(kind) && !mark) err(at, `${kind} without its mark, for example "${kind}: white figures"`);
      }
      if (!r.cells["still open"] && !(c === s.chapters.at(-1) && k === c.rows.length - 1)) warn(at, "nothing is still open after this row");
    });
    const len = last - start; total += n;
    if (len > 0) { info.push(`${c.name}: ${stamp(start)} to ${stamp(last)}, ${n} words, ${Math.round(n / (len / 60))} a minute`); if (n / (len / 60) > 170) warn(`story.md:${c.line}`, `${c.name} has ${Math.round(n / (len / 60))} words a minute and leaves little room for the picture`); }
  }
  // the longest stretch in which nobody of the People table is heard or seen
  const rows = s.chapters.flatMap((c) => c.rows).filter((r) => r.from !== null);
  if (s.people?.rows.length && rows.length) {
    const keys = s.people.rows.map((p) => col(p, "person").replace(/\(.*?\)|,.*$/g, "")).join(" ").split(/\s+/).filter((x) => x.length > 2 && !/^(the|and|his|her|their)$/i.test(x)).map((x) => x.toLowerCase());
    let seen = rows[0].from, gap = [0, 0];
    for (const r of rows) { if (keys.some((k) => `${r.cells.hear} ${r.cells.see}`.toLowerCase().includes(k))) seen = r.to; else if (r.to - seen > gap[1] - gap[0]) gap = [seen, r.to]; }
    if (gap[1] - gap[0] > 120) warn("story.md", `nobody of the People table is named from ${stamp(gap[0])} to ${stamp(gap[1])}: who carries the film there?`);
  }
  const unused = [...facts].filter(([, x]) => !x.used).map(([id]) => id);
  if (unused.length) info.push(`facts not used in a scene: ${unused.join(", ")}`);
  if (planEnd && last > planEnd * 1.05) warn("story.md", `the film runs ${stamp(last)}, planned were ${stamp(planEnd)}: cut, or change the plan`);
  if (last) info.push(`whole film: ${stamp(last)}, ${total} words, ${Math.round(total / (last / 60))} a minute`);
  return { ok: !errors.length, errors, warnings, info };
}

const row = (r) => [`HEAR: ${r.voices.length ? r.voices.map((v) => (v.kind === "narrator" ? "" : `${v.who}${v.kind === "read" ? " (an actor reads)" : ""}: `) + v.text).join(" / ") : "nothing"}`, `SEE: ${r.cells.see}${mark(r)}`, r.cells.sound && `SOUND: ${r.cells.sound}`].filter(Boolean).join("\n");
/** The mark as a viewer meets it: how the picture looks, and the words of a label in quotes. */
const mark = (r) => r.kind.split(/<br\s*\/?>|;/i).map((x) => x.split(/:(.*)/s)[1]?.trim()).filter(Boolean).map((m) => {
  const label = m.match(/,?\s*label\s*["“](.+?)["”]/i), look = (label ? m.replace(label[0], "") : m).trim();
  return (look ? ` [it looks like this: ${look}]` : "") + (label ? ` [words on screen: ${label[1]}]` : "");
}).join("");
function outDir(dir, pattern) {
  mkdirSync(dir, { recursive: true });
  for (const f of readdirSync(dir)) if (pattern.test(f)) rmSync(join(dir, f)); // only files of an earlier run
}
export function readers(dir, out) {
  const s = load(dir), cold = join(out, "cold"); outDir(out, /^(order|reveals|script|pictures)\.txt$/);
  // a fixed shuffle, so that a second run gives the same order
  const plan = (s.plan?.rows ?? []).map((r, i) => ({ t: [col(r, "who wants"), col(r, "attempt"), col(r, "price")].filter(Boolean).join(". ").replace(/\.\./g, "."), k: ((i + 3) * 7919) % 101 })).sort((a, b) => a.k - b.k);
  if (plan.length) writeFileSync(join(out, "order.txt"), plan.map((p, i) => `${String.fromCharCode(65 + i)}. ${p.t}`).join("\n\n") + "\n");
  const files = plan.length ? ["order.txt"] : [];
  if (s.reveals?.rows.length) { writeFileSync(join(out, "reveals.txt"), s.reveals.rows.map((r, i) => `${i + 1}. ${col(r, "reveal")}\n   The viewer is meant to believe before: ${col(r, "viewer")}`).join("\n") + "\n"); files.push("reveals.txt"); }
  if (!s.chapters.length) return files;
  outDir(cold, /^chapter-\d+\.txt$/);
  const parts = s.chapters.map((c) => c.rows.map(row).join("\n\n") + "\n");
  parts.forEach((p, i) => writeFileSync(join(cold, `chapter-${i + 1}.txt`), (i ? "" : `Title of the film: ${s.title}\n\n`) + p));
  writeFileSync(join(out, "script.txt"), `Title of the film: ${s.title}\n\n` + parts.map((p, i) => `PART ${i + 1}\n\n${p}`).join("\n"));
  writeFileSync(join(out, "pictures.txt"), s.chapters.flatMap((c) => c.rows).map((r, i) => `${i + 1}. ${r.cells.see}${mark(r)}`).join("\n") + "\n");
  return [...files, ...parts.map((_, i) => `cold/chapter-${i + 1}.txt`), "script.txt", "pictures.txt"];
}
/** Stacks all rows from 0:00 on, each with its own length, and writes the times into the scene tables and the chapter table. */
export function retime(dir) {
  const s = load(dir), p = join(dir, "story.md"), text = readFileSync(p, "utf8"), lines = text.split("\n");
  const bad = s.chapters.flatMap((c) => c.rows).find((r) => r.from === null || r.to <= r.from);
  if (bad) throw new Error(`story.md:${bad.line}: time "${bad.cells.time}" has no length; nothing was changed`);
  const put = (line, header, name, span) => { const k = header.findIndex((h) => h.startsWith(name)) + 1, cells = lines[line - 1].split(/(?<!\\)\|/); cells[k] = ` ${span} `; lines[line - 1] = cells.join("|"); };
  let t = 0; const ends = [];
  for (const c of s.chapters) { const start = t; for (const r of c.rows) { const d = r.to - r.from; put(r.line, c.header, "time", `${stamp(t)} to ${stamp(t + d)}`); t += d; } ends.push([start, t]); }
  if (s.plan?.rows.length === ends.length) s.plan.rows.forEach((r, i) => put(r.line, s.plan.header, "from", `${stamp(ends[i][0])} to ${stamp(ends[i][1])}`));
  writeFileSync(p, lines.join("\n"));
  return t;
}
/** Sentences joined to beats of at most 40 words, so that narrate never cuts one off. */
const beats = (text) => text.split(/(?<=[.!?]["”’]?)\s+(?=\S)/).reduce((a, x) => { if (a.length && words(a.at(-1)) + words(x) <= 40) a[a.length - 1] += " " + x; else a.push(x); return a; }, []);
export function script(dir, out) {
  const s = load(dir), notes = [], own = new Map(); // what somebody wrote into "say" in an earlier run
  if (existsSync(out)) for (const f of readdirSync(out)) if (/^chapter-\d+\.json$/.test(f)) for (const l of JSON.parse(readFileSync(join(out, f), "utf8")).lines ?? []) if (l.show && l.say !== l.show) own.set(l.show, l.say);
  outDir(out, /^chapter-\d+\.json$/);
  s.chapters.forEach((c, i) => {
    const lines = []; let lead = 0; const file = `chapter-${i + 1}.json`;
    const wait = (x) => { if (lines.length) lines.at(-1).pause = +((lines.at(-1).pause ?? 0) + x).toFixed(1); else lead += x; };
    for (const r of c.rows) {
      const talk = r.voices.reduce((a, v) => a + words(v.text), 0) / WORDS_PER_SECOND;
      for (const v of r.voices) {
        if (v.kind !== "narrator") {
          const d = words(v.text) / WORDS_PER_SECOND; wait(d);
          notes.push(`${file}: ${r.cells.time}, not in this file: ${v.who} (${v.kind}), left a pause of about ${Math.ceil(d)} s: ${v.text}`);
          continue;
        }
        for (const b of beats(v.text)) {
          lines.push({ say: b, pause: 0.25 });
          if (/[\d$€£%&]/.test(b)) { lines.at(-1).show = b; if (own.has(b)) lines.at(-1).say = own.get(b); else notes.push(`${file}: write "say" in words: ${b}`); }
        }
      }
      wait(Math.max(0, r.to - r.from - talk));
    }
    if (lead) notes.push(`${file}: the voice starts after ${lead.toFixed(1)} seconds; production adds them before the file`);
    if (!lines.length) return notes.push(`${file}: not written, no narrator in ${c.name}`);
    writeFileSync(join(out, file), JSON.stringify({ gap: 0.25, lines }, null, 2) + "\n");
  });
  return notes;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === (await import("node:fs")).realpathSync(process.argv[1])) {
  const [dir, mode, out] = process.argv.slice(2);
  if (!dir || dir.startsWith("--") || (mode && !["--plan", "--retime"].includes(mode) && (!["--readers", "--script"].includes(mode) || !out))) { console.error("usage: check-story.mjs <folder> [--plan | --retime | --readers <dir> | --script <dir>]"); process.exit(2); }
  try {
    if (mode === "--readers") console.log(`${out}: ${readers(dir, out).join(", ") || "nothing to write yet"}`);
    else if (mode === "--retime") console.log(`times counted anew, the film runs ${stamp(retime(dir))}`);
    else if (mode === "--script") { const n = script(dir, out); console.log(n.length ? n.join("\n") : "written, nothing to change by hand"); }
    else {
      const r = check(dir, mode === "--plan");
      for (const e of r.errors) console.log("ERROR   " + e);
      for (const w of r.warnings) console.log("warning " + w);
      for (const i of r.info) console.log("        " + i);
      console.log(r.ok ? `OK, ${r.warnings.length} warnings` : `${r.errors.length} errors, ${r.warnings.length} warnings`);
      process.exit(r.ok ? 0 : 1);
    }
  } catch (e) { console.error(e.message); process.exit(2); }
}
