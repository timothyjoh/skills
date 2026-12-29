#!/usr/bin/env node
// The flat-type-3d style: flat letters that move through 3D space, drawn by three.js in HyperFrames.
//
//   node flat-type-3d.mjs new --dir <project>/hyperframes/flat-type-3d --narration <narrate out dir> [--aspect 16:9] [--title "T"]
//        Start the film, or bring in a changed narration or bed.wav (assets/film.mjs stays yours).
//   node flat-type-3d.mjs audit <hyperframes folder>
//        Does every spoken word face the viewer while it is read: spelled right, inside the picture, large, in strong
//        contrast, not covered, and not on top of another word?
//   node flat-type-3d.mjs flash <file.mp4>
//        Check a finished film for unsafe flashing (needs the Bloodshot engine).
//   node flat-type-3d.mjs letters --font <static .ttf> --to <letters.json>
//        Letter shapes from another font. Kerning needs hb-shape (HarfBuzz) on the PATH.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FOV } from "../flat-type-3d/space.mjs";
import { CHARS, crowded, flash, fresh, letters } from "./type-3d.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT = { dir: path.resolve(HERE, "../flat-type-3d"), files: ["space.mjs", "film.mjs", "scene.js", "letters.json"], tool: "flat-type-3d.mjs" };
export const LIMIT = { turn: 25, contrast: 7, high: 0.05, covered: 0.12 };

/** The film of a HyperFrames folder, ready to ask for frames. */
export async function open(dir) {
  const assets = path.join(path.resolve(dir), "assets");
  if (!fs.existsSync(path.join(assets, "space.mjs"))) throw new Error(`${dir} has no assets/space.mjs: start it with flat-type-3d.mjs new`);
  const [{ makeFilm, project }, { film, COLOR }, { DATA }] = await Promise.all(["space.mjs", "film.mjs", "data.js"].map((f) => import(pathToFileURL(path.join(assets, f)).href)));
  const F = makeFilm(DATA); film(F);
  return { F, project, COLOR, data: DATA };
}

const light = (hex) => { const c = [16, 8, 0].map((s) => ((hex >> s) & 255) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const point = (m, x, y) => [0, 1, 2].map((r) => m[9 + r] + x * m[r] + y * m[3 + r]);
/** How far a flat shape is turned from the picture: 0 is face-on, 90 is edge-on, more is its back. */
const turned = (m, cam) => { const l = Math.hypot(m[6], m[7], m[8]) || 1; return (Math.acos(Math.max(-1, Math.min(1, (m[6] * cam[6] + m[7] * cam[7] + m[8] * cam[8]) / l))) * 180) / Math.PI; };
/** How far away a flat shape is in the direction of a pixel. */
const deep = (m, cam, [x, y], W, H) => { const k = H / 2 / Math.tan((FOV * Math.PI) / 360), a = (x - W / 2) / k, b = (H / 2 - y) / k, ray = [0, 1, 2].map((r) => a * cam[r] + b * cam[3 + r] - cam[6 + r]), dot = (v) => v[0] * m[6] + v[1] * m[7] + v[2] * m[8]; return dot([0, 1, 2].map((r) => m[9 + r] - cam[9 + r])) / (dot(ray) || 1e-9); };
function within([x, y], q) { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], c = Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])); if (c && s && c !== s) return false; s ||= c; } return true; }

/** { problems: [{ at, word, text, why }], turn, high, contrast }. Looks at each word 0.12, 0.35 and 0.6 s after it starts. */
export function audit({ F, project, COLOR, data }) {
  const { width: W, height: H, seconds } = data, { words } = F, least = Math.round(Math.min(W, H) * LIMIT.high), problems = [], turns = [], highs = [], ratios = [];
  const paint = (c) => { if (COLOR[c] === undefined) throw new Error(`COLOR has no "${c}"`); return COLOR[c]; };
  const box = (g) => (g === "sheet" ? [-0.5, 0.5, -0.5, 0.5] : [0, F.glyphs[g].a, 0, 1]);
  words.forEach((w, i) => [0.12, 0.35, 0.6].forEach((dt, late) => {
    const next = words[i + 1]?.start ?? 1e9, t = Math.min(w.start + dt, seconds - 0.02);
    if (late && next < t + [0, 0, 0.3][late]) return; // the voice has moved on, and so may the camera
    const fr = F.frame(t), mine = fr.shapes.filter((s) => s.w.i === i), say = (why) => problems.push({ at: +t.toFixed(2), word: i, text: w.text, why }), seen = mine.map((s) => s.g).join("");
    if (![...fr.cam, ...fr.shapes.flatMap((s) => s.m)].every(Number.isFinite)) return say("is on screen with a shape or a camera whose position is not a number");
    if (seen !== w.text) return say(seen ? `shows "${seen}"` : "is not in the picture's scene");
    const quad = (s) => { const [a, b, c, d] = box(s.g); return [[a, c], [b, c], [b, d], [a, d]].map(([x, y]) => project(fr.cam, point(s.m, x, y), W, H)); };
    const pts = mine.flatMap(quad), [x0, x1, y0, y1] = [0, 1].flatMap((c) => [Math.min(...pts.map((p) => p[c])), Math.max(...pts.map((p) => p[c]))]), edge = 0.01 * W;
    if (pts.some((p) => p[2] < 0.1) || x0 < edge || x1 > W - edge || y0 < edge || y1 > H - edge) say(`leaves the picture (x ${Math.round(x0)} to ${Math.round(x1)}, y ${Math.round(y0)} to ${Math.round(y1)})`);
    const turn = Math.max(...mine.map((s) => turned(s.m, fr.cam))); turns.push(turn); if (turn > LIMIT.turn) say(`is turned ${Math.round(turn)} degrees away`);
    const high = Math.min(...mine.map((s) => { const [a, b] = [0, 1].map((y) => project(fr.cam, point(s.m, 0, y), W, H)); return Math.hypot(a[0] - b[0], a[1] - b[1]); })); highs.push(high); if (high < least) say(`is ${Math.round(high)} px high, under ${least}`);
    const others = fr.shapes.filter((s) => s.w !== mine[0].w).map((s) => ({ s, q: quad(s) })).filter((o) => o.q.every((p) => p[2] > 0.05)), hits = {}; let all = 0, hid = 0, worst = null;
    for (const s of mine) for (const a of [0.2, 0.5, 0.8]) for (const b of [0.15, 0.5, 0.85]) {
      all++; const p = project(fr.cam, point(s.m, a * box(s.g)[1], b), W, H), on = others.filter((o) => within(p, o.q)).map((o) => ({ s: o.s, z: deep(o.s.m, fr.cam, p, W, H) }));
      const over = on.find((o) => o.z < p[2] - (o.s.g === "sheet" ? 0.02 : 0.2)); if (over) { hid++; const n = over.s.w.s ?? "a sheet"; hits[n] = (hits[n] ?? 0) + 1; }
      if (a !== 0.5 || b !== 0.5) continue;
      const under = on.filter((o) => o.s.g === "sheet" && o.z >= p[2] - 0.02).sort((x, y) => x.z - y.z)[0]?.s.color ?? fr.ground, r = contrast(paint(s.color), paint(under)); ratios.push(r);
      if (r < LIMIT.contrast && !(worst?.r < r)) worst = { r, why: `is ${s.color} on ${under}, ${r.toFixed(1)} to 1` };
    }
    if (worst) say(worst.why);
    if (hid / all > LIMIT.covered) say(`is ${Math.round((100 * hid) / all)}% behind ${Object.entries(hits).sort((a, b) => b[1] - a[1])[0][0]}`);
  }));
  // Two words on top of each other in a calm moment, at any time in the film.
  let last = "";
  for (let t = 0.1; t < seconds; t += 0.1) {
    const boxes = (fr) => { const o = new Map(); for (const s of fr.shapes) { if (s.g === "sheet" || turned(s.m, fr.cam) > 45) continue; const e = F.glyphs[s.g].a, q = [[0.05, 0.05], [e - 0.05, 0.05], [e - 0.05, 0.7], [0.05, 0.7]].map(([x, y]) => project(fr.cam, point(s.m, x, y), W, H)); if (e > 0.1 && q.every((p) => p[2] > 0.5)) o.set(`${F.scenes.indexOf(fr.scene)}/${fr.scene.items.indexOf(s.w)}/${s.k}`, { w: s.w, x0: Math.min(...q.map((p) => p[0])), x1: Math.max(...q.map((p) => p[0])), y0: Math.min(...q.map((p) => p[1])), y1: Math.max(...q.map((p) => p[1])) }); } return o; };
    const after = boxes(F.frame(t + 1 / 30)), calm = [...boxes(F.frame(t))].filter(([k, q]) => { const r = after.get(k); return r && Math.abs(r.x0 - q.x0) + Math.abs(r.y0 - q.y0) < 12 && q.x1 > 0 && q.x0 < W && q.y1 > 0 && q.y0 < H; }).map((e) => e[1]);
    let worst = null;
    for (const [n, p] of calm.entries()) for (const q of calm.slice(n + 1)) if (p.w !== q.w) { const x = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), y = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0); if (x > 0 && y > 0) { const share = (x * y) / Math.min((p.x1 - p.x0) * (p.y1 - p.y0), (q.x1 - q.x0) * (q.y1 - q.y0)); if (share > Math.max(0.05, worst?.share ?? 0)) worst = { share, pair: [p.w.s, q.w.s].sort() }; } }
    const pair = worst ? worst.pair.join("/") : ""; if (worst && pair !== last) problems.push({ at: +t.toFixed(1), text: worst.pair[0], why: `and "${worst.pair[1]}" are on top of each other` }); last = pair;
  }
  const mid = (a) => a.sort((x, y) => x - y)[a.length >> 1];
  return { problems, turn: { usual: Math.round(mid(turns)), most: Math.round(turns.at(-1)) }, high: { usual: Math.round(mid(highs)), least: Math.round(highs[0]) }, contrast: +Math.min(...ratios).toFixed(1) };
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2), opt = {}, bare = [];
  for (let i = 0; i < rest.length; i++) rest[i].startsWith("--") ? (opt[rest[i].slice(2)] = rest[++i]) : bare.push(rest[i]);
  const say = (x) => console.log(JSON.stringify(x, null, 1));
  if (cmd === "new") return say(await fresh(opt, KIT));
  if (cmd === "letters") return say(await letters(opt, { chars: CHARS + CHARS.toLowerCase().replace(/[^\p{Ll}]/gu, "") + "ß", flat: true }));
  if (bare[0] && cmd === "audit") {
    const it = await open(bare[0]), { problems, ...found } = audit(it), odd = crowded(it.data.words);
    say({ ok: !problems.length, words: it.data.words.length, ...found, problems: problems.map((b) => `${b.at} s, ${b.word === undefined ? "" : `word ${b.word} `}"${b.text}" ${b.why}`), ...(odd.length && { check_times_by_ear: odd.map((w) => `"${w.text}" at ${w.start} s starts on top of the word before it`) }) });
    process.exit(problems.length ? 1 : 0);
  }
  if (bare[0] && cmd === "flash") { const r = await flash(bare[0]); say(r); process.exit(r.ok === false ? 1 : 0); }
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 13).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
  process.exit(cmd ? 2 : 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) main().catch((e) => { console.error(`flat-type-3d: ${e.message}`); process.exit(1); });
