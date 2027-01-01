#!/usr/bin/env node
// Checks a round of review notes and builds the fix list and the version log.
// Usage: node build-review.mjs <story-folder> --version v2 [--check]
// Reads <story>/review/<version>/notes.json, <story>/review/versions.json and,
// when present, <story>/shots/manifest.json. Writes review/<version>/fix-list.txt,
// review/<version>/notes.md and review/versions.md. Writes nothing on an error.
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseTc } from "./prepare-cut.mjs";

export const FIXES = ["regenerate", "transform", "edit", "leave"];
const SOURCES = ["human", "agent"];
const MAX_NOTES = 5;
const str = (v) => typeof v === "string" && v.trim().length > 0;


function checkNote(n, at, ctx, err, warn) {
  if (!str(n.time) || parseTc(n.time) === null) err(`${at}: time must look like 1:42.0 (minutes:seconds)`);
  else if (Number.isFinite(ctx.seconds) && parseTc(n.time) > ctx.seconds) err(`${at}: ${n.time} is after the end of the cut`);
  if (!str(n.what)) err(`${at}: "what" (what is wrong, as seen or heard) is required`);
  if (!str(n.should)) err(`${at}: "should" (what it should be) is required`);
  if (!FIXES.includes(n.fix)) err(`${at}: fix must be one of ${FIXES.join(", ")}`);
  if (!SOURCES.includes(n.source)) err(`${at}: source must be "human" or "agent"`);
  if (str(n.shot) && ctx.shots && !ctx.shots.has(n.shot)) err(`${at}: shot ${n.shot} is not in shots/manifest.json`);
  if (!str(n.shot) && n.fix !== "edit") warn(`${at}: no shot; name the shot so the fix can find it`);
  for (const k of ["what", "should"]) if (str(n[k]) && /\bprompt\b/i.test(n[k])) warn(`${at}: "${k}" talks about the prompt; describe what is on screen, not what made it`);
  for (const k of ["what", "should"]) for (const name of ctx.names) if (str(n[k]) && new RegExp(`\\b${name}\\b`).test(n[k])) warn(`${at}: "${k}" names ${name}; the fix list may go to a model that has never heard the name, so describe the person by look`);
  if (n.fix === "regenerate" && str(n.rule) && /^world\.(colour|light)$/.test(n.rule)) warn(`${at}: a ${n.rule.split(".")[1]} problem can usually be transformed (regraded) rather than regenerated`);
}

// First names of the bible's characters, so notes can be checked for them.
export function namesFrom(bible) {
  const out = new Set();
  for (const c of (bible && bible.characters) || []) if (str(c.name)) out.add(c.name.trim().split(/\s+/)[0].replace(/[^A-Za-z'-]/g, ""));
  return [...out].filter((n) => n.length > 1);
}

export function validate(notes, versions, manifest, bible) {
  const errors = [];
  const warnings = [];
  const err = (m) => errors.push(m);
  const warn = (m) => warnings.push(m);
  const ctx = { seconds: notes.seconds, shots: manifest ? new Set(manifest.shots.map((s) => s.id)) : null, names: namesFrom(bible) };
  if (!/^v\d+$/.test(notes.version || "")) err(`notes.json: version must look like v1`);
  if (!Number.isFinite(notes.seconds) || notes.seconds <= 0) err(`notes.json: seconds (the cut's length) is required`);
  if (!str(notes.cut)) err(`notes.json: cut (the file reviewed) is required`);
  if (typeof notes.watched_cold !== "boolean") err(`notes.json: watched_cold must be true or false`);
  else if (!notes.watched_cold) warn(`notes.json: no cold watch yet; the human's notes catch what frames cannot (music, mouths, pacing)`);
  const list = Array.isArray(notes.notes) ? notes.notes : [];
  if (!list.length) err(`notes.json: at least one note`);
  if (list.length > MAX_NOTES) warn(`notes.json: ${list.length} notes this round; keep the four that matter most and move the rest to "later"`);
  list.forEach((n, i) => checkNote(n, `notes[${i}]`, ctx, err, warn));
  (notes.later || []).forEach((n, i) => checkNote(n, `later[${i}]`, ctx, err, warn));
  const tops = list.filter((n) => n.top === true).length;
  if (tops !== 1) err(`notes.json: exactly one note must have "top": true (has ${tops})`);
  if (!list.some((n) => n.source === "human")) warn(`notes.json: no human notes; the agent cannot hear the score or judge a mouth`);
  for (const id of new Set(list.filter((n) => n.fix === "regenerate" && str(n.shot)).map((n) => n.shot))) {
    const others = list.filter((n) => n.shot === id && (n.fix === "regenerate" || n.fix === "transform")).length - 1;
    if (others > 0) warn(`notes.json: ${id} is regenerated and has ${others} other note(s); fold them into the regenerate note and use the freed place for another shot`);
  }
  const times = list.map((n) => n.time);
  for (const t of new Set(times)) if (times.filter((x) => x === t).length > 1) warn(`notes.json: two notes at ${t}; one fix per moment`);

  const vs = Array.isArray(versions) ? versions : [];
  const ids = new Set();
  vs.forEach((v, i) => {
    const at = `versions[${i}]`;
    if (!/^v\d+$/.test(v.version || "")) err(`${at}: version must look like v1`);
    if (ids.has(v.version)) err(`${at}: duplicate ${v.version}`);
    ids.add(v.version);
    if (!Number.isFinite(v.seconds)) err(`${at}: seconds is required`);
    for (const k of ["date", "changed"]) if (!str(v[k])) err(`${at}: "${k}" is required`);
  });
  if (vs.length && !ids.has(notes.version)) warn(`versions.json: ${notes.version} is not logged yet`);
  vs.slice(0, -1).forEach((v, i) => { if (!str(v.lesson)) warn(`versions[${i}] ${v.version}: no lesson; write what this version taught`); });
  return { errors, warnings };
}

export function fixList(notes) {
  const sorted = [...notes.notes].filter((n) => n.fix !== "leave").sort((a, b) => parseTc(a.time) - parseTc(b.time));
  const out = ["Here is every change I want in this cut, in one list. Fix only these and leave everything else exactly as it is.", ""];
  sorted.forEach((n, i) => {
    const where = n.shot ? `${n.time}, ${n.shot}` : n.time;
    out.push(`${i + 1}. ${where}${n.top ? " (most important)" : ""}. Now: ${n.what.trim().replace(/\.?$/, ".")} Should be: ${n.should.trim().replace(/\.?$/, ".")}`);
  });
  out.push("");
  return out.join("\n");
}

export function notesMarkdown(notes) {
  const top = notes.notes.find((n) => n.top);
  const cell = (v) => String(v || "").replace(/\|/g, "\\|").replace(/\n/g, " ");
  const row = (n) => `| ${n.time} | ${cell(n.shot)} | ${cell(n.what)} | ${cell(n.should)} | ${n.fix} | ${cell(n.rule)} | ${n.source} |`;
  const out = [
    `# Review ${notes.version}`, "",
    "<!-- Generated from notes.json by build-review.mjs. Edit notes.json, then rebuild. -->", "",
    `Cut: \`${notes.cut}\`, ${notes.seconds} s. Watched cold: ${notes.watched_cold ? "yes" : "not yet"}.`, "",
    `**Most important fix:** ${top.time}${top.shot ? ` (${top.shot})` : ""}: ${top.should}`, "",
    "## This round", "",
    "| Time | Shot | Now | Should be | Fix | Rule | From |", "|---|---|---|---|---|---|---|",
    ...notes.notes.map(row), "",
  ];
  if ((notes.later || []).length) out.push("## Later", "", "| Time | Shot | Now | Should be | Fix | Rule | From |", "|---|---|---|---|---|---|---|", ...notes.later.map(row), "");
  const byFix = Object.fromEntries(FIXES.map((f) => [f, notes.notes.filter((n) => n.fix === f).map((n) => n.shot || n.time)]));
  out.push("## Work", "");
  if (byFix.regenerate.length) out.push(`- Regenerate from the references: ${byFix.regenerate.join(", ")}`);
  if (byFix.transform.length) out.push(`- Transform the existing clip: ${byFix.transform.join(", ")}`);
  if (byFix.edit.length) out.push(`- Change in the edit: ${byFix.edit.join(", ")}`);
  if (byFix.leave.length) out.push(`- Leave: ${byFix.leave.join(", ")}`);
  out.push("");
  return out.join("\n");
}

export function versionsMarkdown(versions) {
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
  const out = ["# Versions", "", "<!-- Generated from versions.json by build-review.mjs. -->", "", "| Version | Date | Length | What changed | Lesson |", "|---|---|---|---|---|"];
  const cell = (v) => String(v || "").replace(/\|/g, "\\|").replace(/\n/g, " ");
  for (const v of versions) out.push(`| ${v.version} | ${v.date} | ${mmss(v.seconds)} | ${cell(v.changed)} | ${cell(v.lesson)} |`);
  out.push("");
  return out.join("\n");
}

function main() {
  const args = process.argv.slice(2);
  const vi = args.indexOf("--version");
  const version = vi >= 0 ? args[vi + 1] : null;
  const dir = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--version");
  if (!dir || !version) { console.error("usage: build-review.mjs <story-folder> --version v2 [--check]"); process.exit(2); }
  const nPath = join(dir, "review", version, "notes.json");
  if (!existsSync(nPath)) { console.error(`missing ${nPath}`); process.exit(2); }
  const read = (p) => JSON.parse(readFileSync(p, "utf8"));
  let notes, versions, manifest, bible;
  try {
    notes = read(nPath);
    versions = existsSync(join(dir, "review", "versions.json")) ? read(join(dir, "review", "versions.json")) : [];
    manifest = existsSync(join(dir, "shots", "manifest.json")) ? read(join(dir, "shots", "manifest.json")) : null;
    bible = existsSync(join(dir, "bible.json")) ? read(join(dir, "bible.json")) : null;
  } catch (e) { console.error(`cannot read the review files: ${e.message}`); process.exit(2); }
  const { errors, warnings } = validate(notes, versions, manifest, bible);
  for (const m of errors) console.log(`error: ${m}`);
  for (const m of warnings) console.log(`warning: ${m}`);
  if (errors.length) { console.log(`\n${errors.length} error(s); nothing written.`); process.exit(1); }
  if (!args.includes("--check")) {
    writeFileSync(join(dir, "review", version, "fix-list.txt"), fixList(notes));
    writeFileSync(join(dir, "review", version, "notes.md"), notesMarkdown(notes));
    if (versions.length) writeFileSync(join(dir, "review", "versions.md"), versionsMarkdown(versions));
    console.log(`wrote fix-list.txt and notes.md in ${join(dir, "review", version)}${versions.length ? ", and review/versions.md" : ""}`);
  }
  const top = notes.notes.find((n) => n.top);
  console.log(`\n${version}: ${notes.notes.length} notes this round, ${(notes.later || []).length} later, ${warnings.length} warning(s). Most important: ${top.time}${top.shot ? ` ${top.shot}` : ""}.`);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
