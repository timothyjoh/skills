#!/usr/bin/env node
// Make a Bloodshot film that lives in its own folder.
//
//   node film.mjs doctor                          is the engine here and ready?
//   node film.mjs setup                           get the pinned engine and its toolchain
//   node film.mjs new <folder> --look <look>      start a film: ink-toon | painted | mono | tabletop | plain
//   node film.mjs sound <folder> --from a.wav     level a recording into media/narration.wav
//   node film.mjs build <folder>                  compile it
//   node film.mjs lint <folder>                   build, then the engine's motion, layout and sound check
//   node film.mjs still <folder> --at 1.2,3.4     build, then frames as they will render, in out/stills (f27.png is frame 27)
//   node film.mjs render <folder> [-o file.mp4]   build, then the video, with its speed
//   node film.mjs check <folder> [file.mp4]       lint, then flash and sound checks on the video (--strict: small patches too)
//   node film.mjs clean <folder>                  delete the binary and stills it made
//
// The engine only compiles films that sit inside its own source tree as real files, and one film
// that does not compile stops every other film from building. So a film's source stays in your
// folder: `build` copies it in under a lock, compiles, takes the binary out and removes the copy.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

export const REPO = "https://github.com/anomalyco/bloodshot";
export const PIN = "ee299a0";
export const LOOKS = ["ink-toon", "painted", "mono", "tabletop", "plain"];
const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXE = process.platform === "win32" ? ".exe" : "";

export function homes(env = process.env) {
  if (env.BLOODSHOT_HOME) return [path.resolve(env.BLOODSHOT_HOME)];
  return [path.join(os.homedir(), "wrk/bloodshot"), path.join(os.homedir(), ".local/share/bloodshot")];
}
const isEngine = (d) => fs.existsSync(path.join(d, "scripts/bloodshot")) && fs.existsSync(path.join(d, "src/examples"));
const findEngine = () => homes().find(isEngine);

function engine() {
  const home = findEngine();
  if (!home) throw new Error(`no Bloodshot engine in ${homes().join(" or ")}; run: node film.mjs setup`);
  return home;
}

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28, ...opts });
  if (r.error) throw new Error(`${cmd}: ${r.error.message}`);
  return r;
}
function must(cmd, args, opts) {
  const r = run(cmd, args, opts);
  if (r.status !== 0) throw new Error(`${path.basename(cmd)} ${args[0] ?? ""} failed\n${(r.stderr || "") + (r.stdout || "")}`.trim());
  return r.stdout ?? "";
}
const has = (cmd) => spawnSync(cmd, ["-version"], { stdio: "ignore" }).error === undefined;

export function doctor() {
  const home = findEngine();
  const at = home ? run("git", ["-C", home, "rev-parse", "--short=7", "HEAD"]).stdout.trim() : null;
  const report = {
    engine: home ?? null,
    commit: at,
    pinned: PIN,
    same_commit: at === PIN,
    workspace: home ? fs.existsSync(path.join(home, "pkg")) : false,
    ffmpeg: has("ffmpeg") && has("ffprobe"),
    platform: `${process.platform} ${process.arch}`,
  };
  return { ...report, ready: Boolean(home && report.workspace && report.ffmpeg) };
}

function setup() {
  let home = findEngine();
  if (!home) {
    home = homes().at(-1);
    fs.mkdirSync(path.dirname(home), { recursive: true });
    must("git", ["clone", REPO, home], { stdio: ["ignore", "inherit", "inherit"] });
    must("git", ["-C", home, "checkout", "--quiet", PIN]);
  }
  // A clone that was already here is never moved to another commit: it may hold someone's work.
  must(path.join(home, "scripts/bloodshot"), ["setup"], { cwd: home, stdio: ["ignore", "inherit", "inherit"] });
  return doctor();
}

/** The film's name and namespace, from its main.blood. */
export function readFilm(folder) {
  const dir = path.resolve(folder);
  const main = path.join(dir, "main.blood");
  if (!fs.existsSync(main)) throw new Error(`${main} is missing; start a film with: node film.mjs new <folder> --look <look>`);
  const ns = /^namespace\s+bloodshot\.([a-z][a-z0-9_]*)\s*;?\s*$/m.exec(fs.readFileSync(main, "utf8"));
  if (!ns) throw new Error(`${main} needs a line "namespace bloodshot.<name>", the name in small letters, digits and _`);
  const sources = fs.readdirSync(dir).filter((f) => f.endsWith(".blood"));
  return { dir, name: ns[1], sources, binary: path.join(dir, `film${EXE}`) };
}

function newFilm(folder, look, size, fps) {
  if (!LOOKS.includes(look)) throw new Error(`--look must be one of ${LOOKS.join(", ")}`);
  const dir = path.resolve(folder);
  if (fs.existsSync(path.join(dir, "main.blood"))) throw new Error(`${dir} already holds a film`);
  const name = path.basename(dir).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^[^a-z]+|_+$/g, "") || "film";
  const [w, h] = (size ?? "1080x1920").split("x").map(Number);
  if (!(w > 0 && h > 0) || w % 2 || h % 2) throw new Error("--size must be even numbers, such as 1080x1920");
  const rate = Number(fps ?? 30);
  if (!Number.isInteger(rate) || rate < 1 || rate > 120) throw new Error("--fps must be a whole number from 1 to 120");
  fs.mkdirSync(path.join(dir, "media"), { recursive: true });
  // Points are output pixels / 2. Upright films keep clear of the phone app's buttons on the right
  // and its text at the foot; wide ones centre the picture and put captions low.
  const tall = h > w;
  const values = {
    film: name, width: w, height: h, fps: rate, high: tall ? "0.13" : "0.05", side: tall ? "-0.03" : "0.0",
    cap_x: (tall ? w * 0.2176 : w / 4).toFixed(1), cap_y: (tall ? h * 0.2896 : h * 0.41).toFixed(1), cap_w: (tall ? w * 0.361 : w * 0.36).toFixed(1),
    art_y: (tall ? h * 0.0964 : h * 0.06).toFixed(1),
  };
  const from = [path.join(SKILL, "kit"), path.join(SKILL, "looks", look)];
  const wrote = [];
  for (const src of from) {
    for (const f of fs.readdirSync(src).filter((n) => n.endsWith(".blood"))) {
      const text = fs.readFileSync(path.join(src, f), "utf8").replace(/__([a-z]+(?:_[a-z])?)__/g, (all, key) => String(values[key] ?? all));
      fs.writeFileSync(path.join(dir, f), text);
      wrote.push(f);
    }
  }
  return { film: dir, name, look, wrote };
}

// ── Sound ───────────────────────────────────────────────────────────────────

// The engine's sound check fails a film whose first or last 20 ms is over -45 dB.
const EDGE = 0.022;

/**
 * Bring one recording to the level the engine's sound check wants: 48 kHz stereo, -16 LUFS, peaks
 * under -2 dB, and silent edges with short fades so it does not chop. `start` and `end` (in
 * seconds) take a slice; `name` is the file's name in media/. `gain` (dB) changes the level by a
 * fixed amount instead, for a track that is already mixed.
 */
export function sound(folder, { from, start = 0, end, name = "narration.wav", lufs = -16, gain }) {
  if (!from) throw new Error("sound needs --from <recording>");
  const source = path.resolve(from);
  const out = path.join(path.resolve(folder), "media", name);
  if (source === out) throw new Error("--from is the file it would write; keep the recording somewhere else");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const full = Number(must("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", source]));
  const long = Math.min(Number(end ?? full), full) - Number(start);
  if (!(long > 0.2)) throw new Error(`nothing to take: the recording is ${full} s long`);
  const cut = ["-ss", String(start), "-t", String(long), "-i", source];
  const heard = run("ffmpeg", ["-hide_banner", "-nostats", ...cut, "-af", "aformat=sample_rates=48000:channel_layouts=stereo,ebur128", "-f", "null", "-"]).stderr;
  const now = Number(/I:\s+(-?[\d.]+) LUFS\s+Threshold/.exec(heard)?.[1]);
  const db = gain === undefined ? Number(lufs) - now : Number(gain);
  if (!Number.isFinite(now) || !Number.isFinite(db) || now < -60) throw new Error(`no speech or sound found in ${source}`);
  const fade = Math.min(0.15, long / 4);
  must("ffmpeg", ["-v", "error", "-y", ...cut, "-af",
    `aformat=sample_rates=48000:channel_layouts=stereo,volume=${db.toFixed(2)}dB,alimiter=limit=0.76:level=false,afade=t=in:st=${EDGE}:d=0.02,afade=t=out:st=${(long - fade - EDGE).toFixed(3)}:d=${fade.toFixed(3)}`,
    "-ar", "48000", out]);
  return { wrote: out, seconds: +long.toFixed(3), was_lufs: now, lufs: +(now + db).toFixed(1) };
}

// ── Building ────────────────────────────────────────────────────────────────

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === "EPERM";
  }
};

function lock(home) {
  const file = path.join(home, "target/.film-tool.lock");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const until = Date.now() + 10 * 60_000;
  for (;;) {
    try {
      fs.writeFileSync(file, String(process.pid), { flag: "wx" });
      return () => fs.rmSync(file, { force: true });
    } catch (e) {
      if (e.code !== "EEXIST") throw e;
      const owner = Number(fs.readFileSync(file, "utf8")) || 0;
      if (owner && !alive(owner)) fs.rmSync(file, { force: true });
      else if (Date.now() > until) throw new Error(`another film has been building since 10 minutes ago (process ${owner}); lock: ${file}`);
      else Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500);
    }
  }
}

const newest = (film) => Math.max(...film.sources.map((f) => fs.statSync(path.join(film.dir, f)).mtimeMs));

export function build(folder, { force = false } = {}) {
  const film = readFilm(folder);
  if (!force && fs.existsSync(film.binary) && fs.statSync(film.binary).mtimeMs > newest(film)) return { ...film, built: false };
  const home = engine();
  const spot = path.join(home, "src/examples/studies", film.name);
  const release = lock(home);
  const started = Date.now();
  let mine = false;
  try {
    const marker = path.join(spot, ".film-tool");
    if (fs.existsSync(spot)) {
      // Only ever remove a copy this tool made.
      if (!fs.existsSync(marker)) throw new Error(`the engine already has a film called "${film.name}" at ${spot}; rename yours (the namespace line in every .blood file)`);
      fs.rmSync(spot, { recursive: true });
    }
    fs.mkdirSync(spot, { recursive: true });
    mine = true;
    fs.writeFileSync(marker, film.dir);
    for (const f of film.sources) fs.copyFileSync(path.join(film.dir, f), path.join(spot, f));
    const r = run(path.join(home, "scripts/bloodshot"), ["build", film.name], { cwd: home });
    const made = path.join(home, "target", film.name + EXE);
    if (r.status !== 0 || !fs.existsSync(made)) {
      const log = `${r.stdout}${r.stderr}`.replaceAll(path.relative(home, spot) + "/", "").replaceAll(spot + "/", "");
      throw new Error(`build failed\n${log.trim()}`);
    }
    fs.copyFileSync(made, film.binary);
    fs.chmodSync(film.binary, 0o755);
    fs.rmSync(made);
  } finally {
    if (mine) fs.rmSync(spot, { recursive: true, force: true });
    release();
  }
  return { ...film, built: true, seconds: +((Date.now() - started) / 1000).toFixed(1) };
}

// ── Looking at it ───────────────────────────────────────────────────────────

/** Lint findings grouped by rule, so 285 lines become a few. */
export function summarise(report) {
  const groups = new Map();
  if (report.findings?.audio !== 0) for (const [k, ok] of Object.entries(report.audio_qa?.checks ?? {})) if (!ok) groups.set(`sound:${k}`, { rule: `sound:${k}`, count: 1 });
  for (const d of report.defects ?? []) {
    const rule = d.rule ?? d.kind ?? "defect";
    const g = groups.get(rule) ?? { rule, count: 0, first: d };
    g.count++;
    groups.set(rule, g);
  }
  return [...groups.values()].sort((a, b) => b.count - a.count);
}

function lint(film) {
  const r = run(film.binary, ["--lint", "--json"], { cwd: film.dir });
  const line = r.stdout.split("\n").find((l) => l.startsWith("{"));
  if (!line && !r.stdout.trim().startsWith("{")) throw new Error(`lint gave no report\n${r.stderr}${r.stdout}`);
  const report = JSON.parse(line ?? r.stdout);
  return { ok: r.status === 0, report };
}

export function probe(file) {
  const j = JSON.parse(must("ffprobe", ["-v", "error", "-show_streams", "-of", "json", file]));
  const v = j.streams.find((s) => s.codec_type === "video");
  const a = j.streams.find((s) => s.codec_type === "audio");
  const [n, d] = v.r_frame_rate.split("/").map(Number);
  return { width: v.width, height: v.height, fps: n / d, seconds: Number(v.duration), frames: Number(v.nb_frames), audio_seconds: a ? Number(a.duration) : null };
}

function render(film, out, extra) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const started = Date.now();
  const r = run(film.binary, ["-o", out, ...extra], { cwd: film.dir });
  if (r.status !== 0) throw new Error(`render failed\n${(r.stderr + r.stdout).trim().slice(-6000)}`);
  const seconds = (Date.now() - started) / 1000;
  const info = probe(out);
  return { video: out, ...info, render_seconds: +seconds.toFixed(1), frames_per_second: +(info.frames / seconds).toFixed(2) };
}

/**
 * What the engine's picture and sound report means for a pass. full_frame and local_window are the
 * two WCAG 2.3.1 areas and always count. small_patch is the engine's own stricter extra: it counts
 * only with `strict`, and is listed either way so somebody looks at it. The same goes for hf_floor,
 * a jump in quiet high sound: the engine reads the ring of a bell or chime as hiss, so the times are
 * listed for somebody to listen to.
 */
export function judge(qa, { strict = false } = {}) {
  const spans = (qa.report ?? qa).picture?.flash_spans ?? [];
  const audio = (qa.report ?? qa).audio;
  const brief = (s) => ({ kind: s.kind, area: s.scope, frames: [s.start_frame, s.end_frame], per_second: s.peak_flashes_per_s, box: s.bbox });
  const wcag = spans.filter((s) => !s.warning && s.scope !== "small_patch").map(brief);
  const patches = spans.filter((s) => s.scope === "small_patch").map(brief);
  const bad = Object.entries(audio?.checks ?? {}).filter(([k, ok]) => !ok && k !== "hf_floor").map(([k]) => k);
  const hiss = audio?.checks?.hf_floor === false ? (audio.hf_floor_steps ?? []).map((s) => +(s.at_ms / 1000).toFixed(1)) : null;
  return { ok: !wcag.length && !bad.length && !(strict && (patches.length || hiss)), flashes: wcag, small_patches: patches, sound_failed: bad, ...(hiss && { hiss_or_bell_at: hiss }), lufs: audio?.integrated_lufs ?? null };
}

function check(film, video, strict) {
  const home = engine();
  const first = lint(film);
  const info = probe(video);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bloodshot-check-"));
  try {
    must("ffmpeg", ["-v", "error", "-i", video, "-vf", "scale='min(960,iw)':-2", path.join(dir, "f%06d.png")]);
    const args = ["qa", "--frames", dir, "--fps", String(info.fps), "--json"];
    if (info.audio_seconds) {
      must("ffmpeg", ["-v", "error", "-i", video, "-vn", "-ar", "48000", path.join(dir, "mix.wav")]);
      args.push("--audio", path.join(dir, "mix.wav"));
    }
    const r = run(path.join(home, "scripts/bloodshot"), args, { cwd: home });
    if (!r.stdout.includes("{")) throw new Error(`the flash check gave no report\n${r.stderr}`);
    const verdict = judge(JSON.parse(r.stdout.slice(r.stdout.indexOf("{"))), { strict });
    const gap = info.audio_seconds === null ? 0 : Math.abs(info.audio_seconds - info.seconds);
    return { ok: first.ok && verdict.ok && gap < 0.15, lint: { ok: first.ok, findings: summarise(first.report) }, picture_and_sound: verdict, video: info, sound_and_picture_differ_by: +gap.toFixed(3) };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function clean(film) {
  for (const f of [film.binary, path.join(film.dir, "out/stills")]) fs.rmSync(f, { recursive: true, force: true });
}

// ── Command line ────────────────────────────────────────────────────────────

const HELP = fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 14).map((l) => l.replace(/^\/\/ ?/, "")).join("\n");

function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const opt = {};
  const bare = [];
  const extra = [];
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === "--") {
      extra.push(...rest.slice(i + 1));
      break;
    }
    if (rest[i] === "-o") opt.o = rest[++i];
    else if (rest[i] === "--force" || rest[i] === "--strict") opt[rest[i].slice(2)] = true;
    else if (rest[i].startsWith("--")) opt[rest[i].slice(2)] = rest[++i];
    else bare.push(rest[i]);
  }
  const say = (x) => console.log(JSON.stringify(x, null, 2));
  if (cmd === "doctor") return say(doctor());
  if (cmd === "setup") return say(setup());
  if (!cmd || cmd === "help" || cmd === "--help" || !bare[0]) {
    console.log(HELP);
    process.exit(cmd && cmd !== "help" && cmd !== "--help" ? 2 : 0);
  }
  if (cmd === "new") return say(newFilm(bare[0], opt.look ?? "plain", opt.size, opt.fps));
  if (cmd === "clean") return clean(readFilm(bare[0]));
  if (cmd === "sound") return say(sound(bare[0], opt));
  const film = build(bare[0], { force: opt.force });
  if (cmd === "build") return say({ binary: film.binary, built: film.built, seconds: film.seconds });
  if (cmd === "lint") {
    const { ok, report } = lint(film);
    say({ ok, findings: summarise(report), report: ok ? undefined : report });
    process.exit(ok ? 0 : 1);
  }
  if (cmd === "still") {
    const dir = path.resolve(opt.o ?? path.join(film.dir, "out/stills"));
    fs.mkdirSync(dir, { recursive: true });
    const at = (opt.at ?? "0").split(",").map((t) => (/^[\d.]+$/.test(t) ? `${t}s` : t)).join(",");
    const started = Date.now();
    must(film.binary, ["--stills", dir, "--at", at, ...extra], { cwd: film.dir });
    const files = fs.readdirSync(dir).filter((f) => fs.statSync(path.join(dir, f)).mtimeMs >= started - 1000);
    return say({ stills: dir, files: files.sort((a, b) => a.localeCompare(b, "en", { numeric: true })), seconds: +((Date.now() - started) / 1000).toFixed(1) });
  }
  const video = path.resolve(opt.o ?? bare[1] ?? path.join(film.dir, "out", `${film.name}.mp4`));
  if (cmd === "render") return say(render(film, video, extra));
  if (cmd === "check") {
    const r = check(film, video, opt.strict);
    say(r);
    process.exit(r.ok ? 0 : 1);
  }
  throw new Error(`unknown command: ${cmd}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  try {
    main();
  } catch (e) {
    console.error(`film: ${e.message}`);
    process.exit(1);
  }
}
