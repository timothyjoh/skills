#!/usr/bin/env node
// Prepares a cut of the film for review: frames with timecodes, contact sheets,
// detected cuts mapped to shots, and (when whisper.cpp is available) a transcript
// checked against the script's dialogue.
// Usage: node prepare-cut.mjs <story-folder> <cut.mp4> --version v2 [--every 2] [--scene 0.3] [--no-audio]
// Writes <story>/review/<version>/: frames/, sheets/, frames.json, cuts.json,
// transcript.srt and lines.json (when transcribed).
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export function tc(t) {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}

export function parseTc(s) {
  const m = /^(\d+):(\d{1,2}(?:\.\d+)?)$/.exec(String(s).trim());
  if (!m || Number(m[2]) >= 60) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

// Shot ranges from detected cuts when they match the shot count, else from the
// shot lengths laid end to end (approximate).
export function shotRanges(shots, cuts, duration) {
  if (!shots.length) return { ranges: [], method: "none" };
  if (cuts.length === shots.length - 1) {
    const edges = [0, ...cuts, duration];
    return { ranges: shots.map((s, i) => ({ id: s.id, start: edges[i], end: edges[i + 1] })), method: "cuts" };
  }
  let at = 0;
  const ranges = shots.map((s) => { const r = { id: s.id, start: at, end: at + s.seconds }; at += s.seconds; return r; });
  return { ranges, method: "lengths" };
}

export function shotAt(ranges, t) {
  const r = ranges.find((x) => t >= x.start && t < x.end) || (ranges.length && t >= ranges.at(-1).end ? ranges.at(-1) : null);
  return r ? r.id : null;
}

export function parseSrt(text) {
  const out = [];
  for (const block of String(text).replace(/\r/g, "").split(/\n\n+/)) {
    const m = /(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)\n([\s\S]*)/.exec(block);
    if (!m) continue;
    const t = (h, mi, s, ms) => Number(h) * 3600 + Number(mi) * 60 + Number(s) + Number(ms) / 1000;
    out.push({ start: t(m[1], m[2], m[3], m[4]), end: t(m[5], m[6], m[7], m[8]), text: m[9].replace(/\n/g, " ").trim() });
  }
  return out;
}

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter(Boolean);

// Words of the line heard in order: longest common subsequence over the line's length.
// Extra words in the heard text do not lower it, because whisper often puts several
// lines in one segment.
export function coverage(want, got) {
  if (!want.length) return 0;
  const dp = Array(got.length + 1).fill(0);
  for (const w of want) {
    let prev = 0;
    for (let j = 1; j <= got.length; j++) {
      const tmp = dp[j];
      dp[j] = w === got[j - 1] ? prev + 1 : Math.max(dp[j], dp[j - 1]);
      prev = tmp;
    }
  }
  return dp[got.length] / want.length;
}

// Word-level whisper output: drop empty and [BLANK_AUDIO] segments, and pull in the
// start of a word that "began" in a long silence (whisper times it from the last
// segment boundary).
// Whisper stretches a word over the silence before it, and sometimes several words in a
// row. A stretched word keeps its end and gets half a second; the words stretched before
// it are packed in just ahead of it, 0.3 s each.
export function tidyWords(segments) {
  const words = segments.filter((s) => s.text && !/^\[.*\]$/.test(s.text.trim())).map((s) => ({ ...s }));
  const stretched = (s) => s.end - s.start > 1.5 && !/\s/.test(s.text.trim());
  for (let i = 0; i < words.length; i++) {
    if (!stretched(words[i]) || (i + 1 < words.length && stretched(words[i + 1]))) continue;
    words[i].start = words[i].end - 0.5;
    for (let k = i - 1; k >= 0 && stretched(words[k]); k--) {
      words[k].end = words[k + 1].start;
      words[k].start = words[k].end - 0.3;
    }
  }
  return words;
}

// For each expected line, the tightest window of consecutive segments that holds the
// most of its words in order.
export function matchLines(expected, segments) {
  return expected.map((e) => {
    const want = norm(e.text);
    let best = { score: 0, n: Infinity, start: null, heard: "" };
    const maxN = want.length + 6;
    for (let i = 0; i < segments.length; i++) {
      for (let n = 1; n <= maxN && i + n <= segments.length; n++) {
        const win = segments.slice(i, i + n);
        const heard = win.map((s) => s.text.trim()).join(" ");
        const score = coverage(want, norm(heard));
        if (score > best.score + 1e-9 || (score > 0 && Math.abs(score - best.score) < 1e-9 && n < best.n)) best = { score, n, start: win[0].start, heard };
      }
    }
    const status = best.score >= 0.8 ? "ok" : best.score >= 0.5 ? "partial" : "missing";
    return { id: e.id, speaker: e.speaker, text: e.text, shot: e.shot || null, status, score: Number(best.score.toFixed(2)), at: status === "missing" || best.start === null ? null : tc(best.start), heard: status === "missing" ? "" : best.heard };
  });
}

// The dialogue the cut should contain: story.json dialogue lines, else shots.json "say" lines,
// limited to the shots in the manifest when one is given.
export function expectedLines(dir, inCut = null) {
  const keep = (l) => !inCut || !l.shot || inCut.has(l.shot);
  const read = (p) => (existsSync(join(dir, p)) ? JSON.parse(readFileSync(join(dir, p), "utf8")) : null);
  const story = read("story.json");
  const shots = read(join("shots", "shots.json"));
  const shotOf = new Map();
  for (const s of (shots && shots.shots) || []) for (const m of s.moments || []) if (m.line) shotOf.set(m.line, s.id);
  if (story) {
    const out = [];
    for (const sc of story.scenes || []) for (const l of sc.lines || []) if (l.kind === "dialogue") out.push({ id: l.id, speaker: l.speaker, text: l.text, shot: shotOf.get(l.id) || null });
    return out.filter(keep);
  }
  const out = [];
  for (const s of (shots && shots.shots) || []) (s.moments || []).forEach((m, i) => { if (m.say) out.push({ id: `${s.id}.${i + 1}`, speaker: m.say.speaker, text: m.say.text, shot: s.id }); });
  return out.filter(keep);
}

function run(cmd, args, opts = {}) {
  return spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 26, ...opts });
}

export function probeDuration(file) {
  const r = run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", file]);
  const d = Number((r.stdout || "").trim());
  if (r.status !== 0 || !Number.isFinite(d)) throw new Error(`ffprobe could not read ${file}: ${r.stderr || "no duration"}`);
  return d;
}

export function detectCuts(file, threshold) {
  const r = run("ffmpeg", ["-hide_banner", "-i", file, "-vf", `select='gt(scene,${threshold})',showinfo`, "-an", "-f", "null", "-"]);
  const times = [...String(r.stderr).matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1]));
  return times.filter((t, i) => i === 0 || t - times[i - 1] > 0.5);
}

function grab(file, t, out, label) {
  const base = ["-y", "-v", "error", "-ss", t.toFixed(2), "-i", file, "-frames:v", "1"];
  const text = label.replace(/:/g, "\\:");
  const withLabel = run("ffmpeg", [...base, "-vf", `scale=480:-2,drawtext=text='${text}':x=8:y=8:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6`, out]);
  if (withLabel.status === 0 && existsSync(out)) return true;
  const plain = run("ffmpeg", [...base, "-vf", "scale=480:-2", out]);
  return plain.status === 0 && existsSync(out);
}

function findWhisper() {
  const bin = process.env.CUT_REVIEW_WHISPER || join(homedir(), ".cache", "narrate", "whisper", process.platform === "win32" ? "main.exe" : "main");
  const model = process.env.CUT_REVIEW_WHISPER_MODEL || join(dirname(bin), "ggml-base.en.bin");
  return existsSync(bin) && existsSync(model) ? { bin, model } : null;
}

function main() {
  const args = process.argv.slice(2);
  const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
  const pos = [];
  for (let i = 0; i < args.length; i++) {
    if (["--version", "--every", "--scene"].includes(args[i])) i++;
    else if (!args[i].startsWith("--")) pos.push(args[i]);
  }
  const [dir, cut] = pos;
  const version = opt("--version");
  if (!dir || !cut || !version) { console.error("usage: prepare-cut.mjs <story-folder> <cut.mp4> --version v2 [--every 2] [--scene 0.3] [--no-audio]"); process.exit(2); }
  if (!/^v\d+$/.test(version)) { console.error(`--version must look like v1, v2 (got ${version})`); process.exit(2); }
  if (!existsSync(cut)) { console.error(`missing cut: ${cut}`); process.exit(2); }
  for (const tool of ["ffmpeg", "ffprobe"]) if (run(tool, ["-version"]).status !== 0) { console.error(`${tool} is required and was not found on PATH`); process.exit(3); }
  const every = Number(opt("--every", "2"));
  const scene = Number(opt("--scene", "0.3"));
  const out = join(dir, "review", version);
  for (const sub of ["frames", "sheets"]) { rmSync(join(out, sub), { recursive: true, force: true }); mkdirSync(join(out, sub), { recursive: true }); }
  for (const f of ["transcript.srt", "lines.json"]) rmSync(join(out, f), { force: true });

  const duration = probeDuration(cut);
  const cuts = detectCuts(cut, scene);
  const manifestPath = join(dir, "shots", "manifest.json");
  const shots = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")).shots.map((s) => ({ id: s.id, seconds: s.seconds })) : [];
  const { ranges, method } = shotRanges(shots, cuts, duration);
  writeFileSync(join(out, "cuts.json"), JSON.stringify({ cut: resolve(cut), duration: Number(duration.toFixed(2)), cuts: cuts.map((t) => tc(t)), shot_ranges: ranges.map((r) => ({ id: r.id, start: tc(r.start), end: tc(r.end) })), mapping: method }, null, 2) + "\n");

  const times = new Set();
  for (let t = every / 2; t < duration; t += every) times.add(Number(t.toFixed(2)));
  for (const c of cuts) if (c + 0.3 < duration) times.add(Number((c + 0.3).toFixed(2)));
  const sorted = [...times].sort((a, b) => a - b);
  const frames = [];
  sorted.forEach((t, i) => {
    const shot = shotAt(ranges, t);
    const name = `f${String(i + 1).padStart(4, "0")}.jpg`;
    const label = `${tc(t)}${shot ? `  ${shot}` : ""}`;
    if (grab(cut, t, join(out, "frames", name), label)) frames.push({ t: tc(t), shot, file: `frames/${name}`, sheet: `sheets/sheet-${String(Math.floor(i / 9) + 1).padStart(2, "0")}.jpg`, cell: (i % 9) + 1 });
  });
  run("ffmpeg", ["-y", "-v", "error", "-framerate", "1", "-i", join(out, "frames", "f%04d.jpg"), "-vf", "tile=3x3:padding=4:color=black", join(out, "sheets", "sheet-%02d.jpg")]);
  writeFileSync(join(out, "frames.json"), JSON.stringify(frames, null, 2) + "\n");
  // A legend per sheet, because many ffmpeg builds cannot draw text on frames.
  const bySheet = new Map();
  for (const f of frames) { if (!bySheet.has(f.sheet)) bySheet.set(f.sheet, []); bySheet.get(f.sheet).push(f); }
  for (const [sheet, fs] of bySheet) {
    const rows = fs.map((f) => `cell ${f.cell} (row ${Math.ceil(f.cell / 3)}, column ${((f.cell - 1) % 3) + 1}): ${f.t}${f.shot ? ` ${f.shot}` : ""}`);
    writeFileSync(join(out, sheet.replace(/\.jpg$/, ".txt")), `Cells are read left to right, top to bottom.\n${rows.join("\n")}\n`);
  }
  const sheets = readdirSync(join(out, "sheets")).filter((f) => f.endsWith(".jpg")).length;

  let lineReport = "no transcript";
  if (!args.includes("--no-audio")) {
    const w = findWhisper();
    if (!w) lineReport = "whisper.cpp not found (run the narrate skill's narrate.mjs setup --whisper, or set CUT_REVIEW_WHISPER and CUT_REVIEW_WHISPER_MODEL); dialogue not checked";
    else {
      const wav = join(out, "audio.16k.wav");
      run("ffmpeg", ["-y", "-v", "error", "-i", cut, "-ar", "16000", "-ac", "1", wav]);
      run(w.bin, ["-m", w.model, "-f", wav, "-osrt", "-ml", "1", "-sow", "-of", join(out, "transcript"), "-np"]);
      rmSync(wav, { force: true });
      if (existsSync(join(out, "transcript.srt"))) {
        const lines = matchLines(expectedLines(dir, shots.length ? new Set(shots.map((s) => s.id)) : null), tidyWords(parseSrt(readFileSync(join(out, "transcript.srt"), "utf8"))));
        writeFileSync(join(out, "lines.json"), JSON.stringify(lines, null, 2) + "\n");
        const c = (s) => lines.filter((l) => l.status === s).length;
        lineReport = `dialogue: ${c("ok")} ok, ${c("partial")} partial, ${c("missing")} missing of ${lines.length}`;
      } else lineReport = "whisper.cpp ran but wrote no transcript; dialogue not checked";
    }
  }
  console.log(`${version}: ${tc(duration)} long, ${cuts.length} cuts detected, shots mapped by ${method}${method === "lengths" ? " (approximate: detected cuts do not match the shot count)" : ""}.`);
  console.log(`${frames.length} frames in ${sheets} contact sheet(s) at ${out}/sheets; ${lineReport}.`);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
