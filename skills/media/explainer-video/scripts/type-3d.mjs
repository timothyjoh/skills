#!/usr/bin/env node
// The type-3d style: words as solid objects on a floor, one film file drawn by three.js or Bloodshot.
//
//   node type-3d.mjs new --dir <project>/hyperframes/type-3d --narration <narrate out dir> [--aspect 16:9] [--title "T"]
//        Start the film in HyperFrames, or bring in a changed narration or bed.wav (assets/film.mjs stays yours).
//   node type-3d.mjs audit <hyperframes folder>
//        Is every spoken word on the set, spelled right, inside the picture, big enough and not hidden?
//   node type-3d.mjs bake <hyperframes folder> --film <project>/bloodshot/type-3d
//        Make or refresh the same film for Bloodshot, sound included.
//   node type-3d.mjs flash <file.mp4>
//        Check a finished film for unsafe flashing (needs the Bloodshot engine).
//   node type-3d.mjs letters --font <static .ttf> --to <letters.json>
//        Letter shapes from another font. Kerning needs hb-shape (HarfBuzz) on the PATH.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { bloodshotHome } from "./bloodshot-media.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), KIT = path.resolve(HERE, "../type-3d"), THREE = "0.184.0", FPS = 30;
const J = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const url = (...p) => pathToFileURL(path.join(...p)).href;
export const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .,:;!?&%$€£¢#@+-–\u2014=×/*()°’“”…ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜÝŒŠŽ";

function node(script, args) {
  const r = spawnSync(process.execPath, [script, ...args], { encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`${path.basename(script)}: ${(r.stderr || r.stdout).trim()}`);
  return r.stdout;
}

// ---------------------------------------------------------------- new
export async function fresh({ dir, narration, aspect = "16:9", title }, kit = { dir: KIT, files: ["set.mjs", "film.mjs", "scene.js", "letters.json"], tool: "type-3d.mjs" }) {
  if (!dir || !narration) throw new Error("new needs --dir and --narration");
  dir = path.resolve(dir);
  const assets = path.join(dir, "assets"), index = path.join(dir, "index.html"), first = !fs.existsSync(path.join(dir, "hf"));
  let lib = [];
  if (first) lib = await Promise.all(["three.module.min.js", "three.core.min.js"].map(async (f) => { const r = await fetch(`https://cdn.jsdelivr.net/npm/three@${THREE}/build/${f}`); if (!r.ok) throw new Error(`could not download three.js (${r.status})`); return [f, await r.text()]; }));
  node(path.join(HERE, "new-hyperframes.mjs"), ["--dir", dir, "--narration", narration, "--aspect", aspect, ...(title ? ["--title", title] : [])]);
  if (first) {
    for (const [f, text] of lib) fs.writeFileSync(path.join(assets, f), text);
    for (const f of kit.files) fs.copyFileSync(path.join(kit.dir, f), path.join(assets, f));
    fs.writeFileSync(index, page(fs.readFileSync(index, "utf8")));
  } else if (kit.files.some((f) => !fs.existsSync(path.join(assets, f)))) throw new Error(`${dir} is a HyperFrames project of another style`);
  const html = fs.readFileSync(index, "utf8").replace(/\n *<div id="captions"[\s\S]*?\n {6}<\/div>/, ""); // the words are the picture
  fs.writeFileSync(index, html);
  const num = (k) => Number(new RegExp(`<div id="root"[^>]*data-${k}="([\\d.]+)"`).exec(html)[1]);
  const data = { width: num("width"), height: num("height"), fps: FPS, seconds: num("duration"), words: J(path.join(narration, "words.json")), beats: J(path.join(narration, "beats.json")), letters: J(path.join(assets, "letters.json")) };
  fs.writeFileSync(path.join(assets, "data.js"), `// Written by ${kit.tool} new. Do not edit.\nexport const DATA = ${JSON.stringify(data)};\n`);
  return { dir, created: first, edit: path.join(assets, "film.mjs"), seconds: data.seconds, words: data.words.length, bed: fs.existsSync(path.join(assets, "bed.wav")) };
}

/** Turn the canvas page of new-hyperframes.mjs into one that waits for the three.js scene. */
export function page(html, fps = FPS) {
  const a = html.indexOf('    <script src="assets/scene.js"></script>'), b = html.indexOf("  </body>");
  if (a < 0 || b < a) throw new Error("index.html is not the page new-hyperframes.mjs makes");
  return html.slice(0, a) + `    <script>
      const film = (window.__film = { t: 0, render: null, ready: null });
      window.__hf = window.__hf || {};
      window.__hf.buildReady = window.__hf.buildReady || {};
      window.__hf.buildReady.set = new Promise((done) => { film.ready = done; });
      const tl = gsap.timeline({ paused: true });
      tl.set({}, {}, +document.getElementById("root").dataset.duration);
      window.addEventListener("hf-seek", (e) => { film.t = Math.round(e.detail.time * ${fps}) / ${fps}; if (film.render) film.render(film.t); });
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = tl;
    </script>
    <script type="module" src="assets/scene.js"></script>
` + html.slice(b);
}

/** The film of a HyperFrames folder, ready to ask for frames. */
export async function open(dir) {
  const assets = path.join(path.resolve(dir), "assets");
  if (!fs.existsSync(path.join(assets, "film.mjs"))) throw new Error(`${dir} has no assets/film.mjs: start it with type-3d.mjs new`);
  const [{ makeSet, project }, { film, COLOR }, { DATA }] = await Promise.all(["set.mjs", "film.mjs", "data.js"].map((f) => import(url(assets, f))));
  const set = makeSet(DATA); film(set); set.frame(0);
  return { set, project, COLOR, data: DATA, assets };
}

// ---------------------------------------------------------------- audit
/** Each problem as { word, text, at, why }. Looks 0.12 s and 0.35 s after every word starts. */
export function audit({ set, project, data }) {
  const { width: W, height: H, words, seconds } = data, least = Math.round(Math.min(W, H) * (H > W ? 0.05 : 0.037)), bad = [];
  const at3 = (o, a, b) => [0, 1, 2].map((j) => o.o[j] + a * o.ax[j] + b * o.ay[j]);
  const extent = (o) => (data.letters.glyphs[o.g]?.a ?? 1);
  words.forEach((w, i) => {
    const want = set.text(i).replace(/ /g, ""), say = (at, why) => bad.push({ word: i, text: w.text, at: +at.toFixed(2), why });
    [w.start + 0.12, Math.min(w.start + 0.35, seconds - 0.01)].forEach((t, late) => {
      const F = set.frame(t); if (![F.cam.eye, F.cam.target, ...F.items.flatMap((o) => [o.o, o.ax, o.ay, o.az])].flat().every(Number.isFinite)) return say(t, "is on screen with a solid or a camera whose position is not a number");
      const mine = F.items.filter((o) => o.w?.i === i), got = mine.map((o) => o.g).join("");
      if (got !== want) return say(t, got ? `shows "${got}"` : "is not on the set");
      const on = (p) => project(F.cam, p, W, H), pts = mine.flatMap((o) => [[0, 0], [extent(o), 0], [0, 1], [extent(o), 1]].map(([a, b]) => on(at3(o, a, b))));
      const [x0, x1, y0, y1] = [0, 1].flatMap((c) => [Math.min(...pts.map((p) => p[c])), Math.max(...pts.map((p) => p[c]))]);
      if (x0 < 0 || x1 > W || y0 < 0 || y1 > H) say(t, `leaves the picture (x ${Math.round(x0)} to ${Math.round(x1)}, y ${Math.round(y0)} to ${Math.round(y1)})`);
      const [a, b] = [on(at3(mine[0], 0, 0)), on(at3(mine[0], 0, 1))], high = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (high < least) say(t, `is ${Math.round(high)} px high, under ${least}`);
      if (!late) return;
      // Hidden: nine points on each letter, against the front face of every solid nearer the camera.
      const others = F.items.filter((o) => o.w !== mine[0].w).map((o) => ({ o, q: (o.g === "ball" ? [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]] : o.g === "box" ? [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]] : [[0, 0], [extent(o), 0], [extent(o), 1], [0, 1]]).map(([a, b]) => on([0, 1, 2].map((j) => o.o[j] + a * o.ax[j] + b * o.ay[j] + (o.g === "box" ? 0.5 : 0.2) * o.az[j]))) }));
      const hits = {}; let all = 0, hid = 0;
      for (const o of mine) for (const a of [0.2, 0.5, 0.8]) for (const b of [0.15, 0.5, 0.85]) { all++; const p = on(at3(o, a * extent(o), b)), by = others.find(({ q }) => q.every((v) => v[2] < p[2] - 0.05) && within(p, q)); if (by) { hid++; const n = by.o.w?.s ?? by.o.id; hits[n] = (hits[n] ?? 0) + 1; } }
      if (hid / all > 0.3) say(t, `is ${Math.round((100 * hid) / all)}% behind ${Object.entries(hits).sort((a, b) => b[1] - a[1])[0][0]}`);
    });
  });
  return bad;
}
/** Words that start almost on top of the word before: the narration's timing is wrong there, not the film. */
export const crowded = (words) => words.filter((w, i) => i && w.start - words[i - 1].start < 0.07);
function within([x, y], q) {
  let sign = 0;
  for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], c = Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])); if (c && sign && c !== sign) return false; sign ||= c; }
  return true;
}

// ---------------------------------------------------------------- bake
/**
 * The film as numbers, for main.blood: W, H, fps, frames, seconds, voice, bed, how many letters and colours, then
 * the letters, the colours and where each frame starts. A frame is the camera at the opening and the closing of
 * the shutter, a count, and for each solid its shape, colour, finish, whether it moves, and both poses.
 */
export function bakeMoves({ set, COLOR, data }, { voice, bed }) {
  const letters = set.letters().filter((c) => data.letters.glyphs[c].p.length), shapes = [...letters, "box", "ball", "coin"], colors = Object.keys(COLOR);
  const frames = Math.ceil(data.seconds * FPS - 1e-6), start = [], body = [];
  const cam = (c) => [...c.eye, ...c.target, c.fov, c.focus], pose = (o) => [...o.ax, ...o.ay, ...o.az, ...o.o];
  const head = [data.width, data.height, FPS, frames, data.seconds, voice ? 1 : 0, bed ? 1 : 0, letters.length, colors.length, ...letters.map((c) => c.codePointAt(0)), ...colors.map((c) => [COLOR[c]].flat().at(-1))];
  for (let f = 0; f < frames; f++) {
    const a = set.frame(f / FPS), b = set.frame((f + 0.5) / FPS), late = new Map(b.items.map((o) => [o.id, o])), seen = new Set(a.items.map((o) => o.id));
    const list = [...a.items.map((o) => [o, late.get(o.id) ?? o]), ...b.items.filter((o) => !seen.has(o.id)).map((o) => [o, o])];
    start.push(head.length + frames + body.length); body.push(...cam(a.cam), ...cam(b.cam), list.length);
    for (const [o, c] of list) { const p = pose(o), q = pose(c); if (!colors.includes(o.color)) throw new Error(`COLOR has no "${o.color}"`); body.push(shapes.indexOf(o.g), colors.indexOf(o.color), o.mat, p.some((v, i) => Math.abs(v - q[i]) > 1e-4) ? 1 : 0, ...p, ...q); }
  }
  const all = [...head, ...start]; for (const v of body) all.push(v);
  if (all.length > 2 ** 24) throw new Error("the film is too long to bake in one piece: a 32-bit number cannot point past 16.7 million");
  return { floats: new Float32Array(all), letters, frames };
}

async function bake(dir, { film }) {
  if (!film) throw new Error("bake needs --film <bloodshot folder>");
  film = path.resolve(film);
  const it = await open(dir), home = bloodshotHome(), tool = path.join(home, "scripts/film.mjs");
  if (!fs.existsSync(tool)) throw new Error(`no bloodshot skill at ${home}: install it beside explainer-video, or set EXPLAINER_BLOODSHOT to its folder`);
  const { toBlood } = await import(url(home, "scripts/letters.mjs")), main = path.join(film, "main.blood"), first = !fs.existsSync(main);
  if (first) node(tool, ["new", film, "--look", "plain", "--size", `${it.data.width}x${it.data.height}`, "--fps", String(FPS)]);
  const ns = /^namespace\s+([\w.]+)/m.exec(fs.readFileSync(main, "utf8"))[1];
  if (first) fs.writeFileSync(main, fs.readFileSync(path.join(KIT, "main.blood"), "utf8").replace(/__namespace__/g, ns).replace(/__film__/g, ns.split(".").at(-1)));
  const has = {};
  for (const [key, file] of [["voice", "narration.wav"], ["bed", "bed.wav"]]) {
    const from = path.join(it.assets, file); has[key] = fs.existsSync(from);
    // The voice is levelled for the engine; the bed is already mixed under it.
    if (has[key]) node(tool, ["sound", film, "--from", from, "--name", file, ...(key === "bed" && has.voice ? ["--gain", "0"] : [])]);
  }
  const made = bakeMoves(it, has), glyphs = made.letters.map((c) => ({ code: c.codePointAt(0), advance: it.data.letters.glyphs[c].a, parts: it.data.letters.glyphs[c].p.map((p) => p.map((r) => r.flatMap((v, i) => (i % 2 ? [] : [[v, r[i + 1]]])))) }));
  fs.writeFileSync(path.join(film, "media/moves.f32"), Buffer.from(made.floats.buffer));
  const file = path.join(film, "glyphs.blood"), text = toBlood({ glyphs }, ns, it.data.letters.font);
  if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== text) fs.writeFileSync(file, text); // unchanged letters need no new build
  return { film, created: first, frames: made.frames, letters: made.letters.join(""), ...has };
}

// ---------------------------------------------------------------- flash
export async function flash(file) {
  const home = bloodshotHome(), tool = path.join(home, "scripts/film.mjs");
  const lib = fs.existsSync(tool) ? await import(url(tool)) : null, engine = lib?.homes().find((d) => fs.existsSync(path.join(d, "scripts/bloodshot")));
  if (!engine) return { checked: false, why: "the flash check is part of the Bloodshot engine, and it is not on this machine" };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "type-3d-flash-"));
  try {
    const ff = spawnSync("ffmpeg", ["-v", "error", "-i", path.resolve(file), "-vf", "scale='min(960,iw)':-2", "-q:v", "2", path.join(dir, "f%06d.jpg")], { encoding: "utf8" });
    if (ff.status !== 0) throw new Error(`ffmpeg: ${ff.stderr}`);
    const r = spawnSync(path.join(engine, "scripts/bloodshot"), ["qa", "--frames", dir, "--fps", String(lib.probe(path.resolve(file)).fps), "--json"], { cwd: engine, encoding: "utf8", maxBuffer: 1 << 28 });
    if (!r.stdout?.includes("{")) throw new Error(`the flash check gave no report\n${r.stderr}`);
    const { flashes, small_patches } = lib.judge(JSON.parse(r.stdout.slice(r.stdout.indexOf("{"))));
    return { checked: true, ok: !flashes.length, flashes, small_patches };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

// ---------------------------------------------------------------- letters
/** flat: letters that stand on no floor keep their tails and the font's own space. */
export async function letters({ font, to }, { chars = CHARS, flat = false } = {}) {
  if (!font || !to) throw new Error("letters needs --font and --to");
  const { lettersFor, openFont } = await import(url(bloodshotHome(), "scripts/letters.mjs")), buf = fs.readFileSync(font), { glyphs: raw, missing } = lettersFor(buf, chars);
  if (missing.some((c) => /[A-Z0-9.,?]/.test(c))) throw new Error(`the font has no ${missing.join(" ")}`);
  const glyphs = {}, r = (v) => +v.toFixed(3);
  for (const g of raw) {
    // Nothing may hang below the floor. A comma is lifted until it stands; the tail of a tall letter (Q) is flattened first.
    const c = String.fromCodePoint(g.code), ys = g.parts.flat(2).map((p) => p[1]), low = Math.min(0, ...ys), tail = flat ? 1 : low >= -0.06 ? 0 : Math.max(...ys) > 0.9 && c !== ";" ? 0.4 : 1;
    glyphs[c] = { a: r(c === " " && !flat ? 0.3 : g.advance), p: g.parts.map((p) => p.map((ring) => ring.flatMap(([x, y]) => [r(x), r(!tail ? y : (y < 0 ? y * tail : y) - (flat ? 0 : low * tail))]))) };
  }
  // Kerning: shape every pair and keep the ones that are not simply two advances.
  const kern = {}, plain = Object.keys(glyphs).filter((c) => c !== " "), f = openFont(buf), cap = Math.max(...f.contours(f.glyphIndex(72)).flat().map((q) => q.y));
  const pairs = plain.flatMap((a) => plain.map((b) => a + b)), hb = spawnSync("hb-shape", [font, "--output-format=json", "--no-glyph-names", "--features=-liga,-clig,-dlig,-calt"], { input: pairs.join("\n") + "\n", encoding: "utf8", maxBuffer: 1 << 28 });
  if (!hb.error && hb.status === 0) hb.stdout.trim().split("\n").forEach((line, i) => { const [a] = JSON.parse(line), k = a.ax / cap - f.advance(a.g) / cap; if (Math.abs(k) > 0.008) kern[pairs[i]] = r(k); });
  fs.writeFileSync(to, JSON.stringify({ font: path.basename(font), glyphs, kern }));
  return { wrote: path.resolve(to), letters: plain.length, missing, kerned: Object.keys(kern).length };
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2), opt = {}, bare = [];
  for (let i = 0; i < rest.length; i++) rest[i].startsWith("--") ? (opt[rest[i].slice(2)] = rest[++i]) : bare.push(rest[i]);
  const say = (x) => console.log(JSON.stringify(x, null, 1));
  if (cmd === "new") return say(await fresh(opt));
  if (cmd === "letters") return say(await letters(opt));
  if (bare[0] && cmd === "bake") return say(await bake(bare[0], opt));
  if (bare[0] && cmd === "audit") {
    const it = await open(bare[0]), bad = audit(it), odd = crowded(it.data.words);
    say({ ok: !bad.length, words: it.data.words.length, problems: bad.map((b) => `${b.at} s, word ${b.word} "${b.text}" ${b.why}`), ...(odd.length && { check_times_by_ear: odd.map((w) => `"${w.text}" at ${w.start} s starts on top of the word before it`) }) });
    process.exit(bad.length ? 1 : 0);
  }
  if (bare[0] && cmd === "flash") { const r = await flash(bare[0]); say(r); process.exit(r.ok === false ? 1 : 0); }
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 15).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
  process.exit(cmd ? 2 : 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) main().catch((e) => { console.error(`type-3d: ${e.message}`); process.exit(1); });
