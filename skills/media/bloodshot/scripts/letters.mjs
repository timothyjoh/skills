#!/usr/bin/env node
// Turn the letters of a TrueType font into outlines that Bloodshot can extrude into 3D.
//
//   node letters.mjs --font Anton-Regular.ttf --film <film folder> [--chars "ABC123"] [--name glyphs]
//
// Bloodshot draws text in 2D with any font, but has no call that returns a letter's shape, so
// raised or solid lettering needs the outline as data. This writes <film>/<name>.blood with
// `glyph_advance(c)` and `glyph_parts(c)`, both in units of the font's capital height, and the
// kit's `lettering("TEXT", high, depth)` builds the mesh from them.
// Reads `glyf` fonts (.ttf). A CFF font (.otf) is refused: convert it first.

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const DEFAULT_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .,!?&%$£€#+-:/'";

export function openFont(buf) {
  const tag = buf.toString("latin1", 0, 4);
  if (tag === "OTTO") throw new Error("this is a CFF font (.otf); use the .ttf release of it");
  if (tag === "wOFF" || tag === "wOF2") throw new Error("this is a web font; use the .ttf release of it");
  const tables = {};
  for (let i = 0; i < buf.readUInt16BE(4); i++) {
    const at = 12 + 16 * i;
    tables[buf.toString("latin1", at, at + 4)] = buf.readUInt32BE(at + 8);
  }
  for (const need of ["head", "hhea", "hmtx", "maxp", "cmap", "loca", "glyf"]) {
    if (tables[need] === undefined) throw new Error(`the font has no ${need} table`);
  }
  const longLoca = buf.readInt16BE(tables.head + 50) === 1;
  const numH = buf.readUInt16BE(tables.hhea + 34);
  const loca = (g) => (longLoca ? buf.readUInt32BE(tables.loca + 4 * g) : 2 * buf.readUInt16BE(tables.loca + 2 * g));

  const maps = [];
  for (let i = 0; i < buf.readUInt16BE(tables.cmap + 2); i++) {
    const at = tables.cmap + buf.readUInt32BE(tables.cmap + 4 + 8 * i + 4);
    maps.push({ at, format: buf.readUInt16BE(at) });
  }
  const map = maps.find((m) => m.format === 12) ?? maps.find((m) => m.format === 4);
  if (!map) throw new Error("the font has no Unicode character map this tool can read");

  function glyphIndex(code) {
    if (map.format === 12) {
      for (let i = 0; i < buf.readUInt32BE(map.at + 12); i++) {
        const g = map.at + 16 + 12 * i;
        const from = buf.readUInt32BE(g);
        if (code >= from && code <= buf.readUInt32BE(g + 4)) return buf.readUInt32BE(g + 8) + code - from;
      }
      return 0;
    }
    const segs = buf.readUInt16BE(map.at + 6) / 2;
    const ends = map.at + 14;
    const starts = ends + 2 * segs + 2;
    for (let i = 0; i < segs; i++) {
      if (code > buf.readUInt16BE(ends + 2 * i)) continue;
      const from = buf.readUInt16BE(starts + 2 * i);
      if (code < from) return 0;
      const delta = buf.readUInt16BE(starts + 2 * segs + 2 * i);
      const at = starts + 4 * segs + 2 * i;
      const off = buf.readUInt16BE(at);
      if (off === 0) return (code + delta) & 0xffff;
      const g = buf.readUInt16BE(at + off + 2 * (code - from));
      return g === 0 ? 0 : (g + delta) & 0xffff;
    }
    return 0;
  }

  // Contours of a glyph as lists of { x, y, on }.
  function contours(g, depth = 0) {
    const from = loca(g);
    if (from === loca(g + 1) || depth > 6) return [];
    let p = tables.glyf + from;
    const count = buf.readInt16BE(p);
    p += 10;
    if (count < 0) {
      const out = [];
      for (;;) {
        const flags = buf.readUInt16BE(p);
        const part = buf.readUInt16BE(p + 2);
        p += 4;
        const wide = flags & 1;
        const dx = flags & 2 ? (wide ? buf.readInt16BE(p) : buf.readInt8(p)) : 0;
        const dy = flags & 2 ? (wide ? buf.readInt16BE(p + 2) : buf.readInt8(p + 1)) : 0;
        p += wide ? 4 : 2;
        let [a, b, c, d] = [1, 0, 0, 1];
        const f = () => ((p += 2), buf.readInt16BE(p - 2) / 16384);
        if (flags & 8) a = d = f();
        else if (flags & 0x40) [a, d] = [f(), f()];
        else if (flags & 0x80) [a, b, c, d] = [f(), f(), f(), f()];
        for (const ring of contours(part, depth + 1)) {
          out.push(ring.map((q) => ({ x: a * q.x + c * q.y + dx, y: b * q.x + d * q.y + dy, on: q.on })));
        }
        if (!(flags & 0x20)) return out;
      }
    }
    const ends = [];
    for (let i = 0; i < count; i++, p += 2) ends.push(buf.readUInt16BE(p));
    p += 2 + buf.readUInt16BE(p);
    const n = ends[count - 1] + 1;
    const flags = [];
    while (flags.length < n) {
      const f = buf[p++];
      let times = f & 8 ? buf[p++] : 0;
      for (; times >= 0; times--) flags.push(f);
    }
    const axis = (short, same) => {
      const out = [];
      let v = 0;
      for (const f of flags) {
        if (f & short) v += f & same ? buf[p++] : -buf[p++];
        else if (!(f & same)) (v += buf.readInt16BE(p)), (p += 2);
        out.push(v);
      }
      return out;
    };
    const xs = axis(2, 16);
    const ys = axis(4, 32);
    let first = 0;
    return ends.map((end) => {
      const ring = [];
      for (let i = first; i <= end; i++) ring.push({ x: xs[i], y: ys[i], on: (flags[i] & 1) === 1 });
      first = end + 1;
      return ring;
    });
  }

  return {
    glyphIndex,
    contours,
    advance: (g) => buf.readUInt16BE(tables.hmtx + 4 * Math.min(g, numH - 1)),
  };
}

const area = (ring) => ring.reduce((s, [x, y], i) => s + x * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * y, 0) / 2;

/** Flatten one TrueType contour (quadratic curves, implied on-curve midpoints) to points. */
export function flatten(ring, steps = 8) {
  const pts = [];
  const n = ring.length;
  if (n < 3) return [];
  const full = [];
  for (let i = 0; i < n; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % n];
    full.push(a);
    if (!a.on && !b.on) full.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, on: true });
  }
  const start = full.findIndex((q) => q.on);
  const list = [...full.slice(start), ...full.slice(0, start)];
  for (let i = 0; i < list.length; ) {
    const a = list[i];
    const b = list[(i + 1) % list.length];
    pts.push([a.x, a.y]);
    if (b.on) {
      i += 1;
      continue;
    }
    const c = list[(i + 2) % list.length];
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      const u = 1 - t;
      pts.push([u * u * a.x + 2 * u * t * b.x + t * t * c.x, u * u * a.y + 2 * u * t * b.y + t * t * c.y]);
    }
    i += 2;
  }
  return pts.filter((q, i) => Math.hypot(q[0] - pts[(i + 1) % pts.length][0], q[1] - pts[(i + 1) % pts.length][1]) > 1e-6);
}

export function inside([x, y], ring) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** Group rings into solid parts: [[outline, hole, hole], ...], by how many rings contain each one. */
export function parts(rings) {
  const info = rings.filter((r) => Math.abs(area(r)) > 1e-7).map((ring) => ({ ring, size: Math.abs(area(ring)) }));
  for (const a of info) a.over = info.filter((b) => b !== a && b.size > a.size && inside(a.ring[0], b.ring));
  const out = [];
  for (const a of info.filter((r) => r.over.length % 2 === 0)) {
    const holes = info.filter((h) => h.over.length === a.over.length + 1 && h.over.includes(a));
    // Outlines run anticlockwise and holes clockwise, whatever the font did.
    const wind = (r, sign) => (Math.sign(area(r)) === sign ? r : [...r].reverse());
    out.push([wind(a.ring, 1), ...holes.map((h) => wind(h.ring, -1))]);
  }
  return out;
}

export function lettersFor(buf, chars) {
  const font = openFont(buf);
  const capG = font.glyphIndex("H".codePointAt(0));
  const cap = Math.max(...font.contours(capG).flat().map((q) => q.y));
  if (!(cap > 0)) throw new Error("the font has no capital H to measure");
  const glyphs = [];
  const missing = [];
  for (const ch of [...new Set(chars)]) {
    const g = font.glyphIndex(ch.codePointAt(0));
    if (g === 0) {
      missing.push(ch);
      continue;
    }
    const rings = font.contours(g).map((r) => flatten(r).map(([x, y]) => [x / cap, y / cap]));
    glyphs.push({ code: ch.codePointAt(0), advance: font.advance(g) / cap, parts: parts(rings) });
  }
  glyphs.sort((a, b) => a.code - b.code);
  return { glyphs, missing };
}

const num = (v) => {
  const s = v.toFixed(4);
  return s === "-0.0000" ? "0.0000" : s;
};

export function toBlood({ glyphs }, namespace, fontName) {
  const arms = glyphs.map((g) => {
    const flat = g.parts.map((p) => `[${p.map((r) => `[${r.flat().map(num).join(", ")}]`).join(", ")}]`).join(", ");
    return `        ${g.code}u32 => [${flat}]`;
  });
  return `/// Letter outlines from ${fontName}, one capital height tall. Written by letters.mjs; do not edit.
namespace ${namespace}

pub fn glyph_advance(c: u32) -> f32 {
    match c {
${glyphs.map((g) => `        ${g.code}u32 => ${num(g.advance)}`).join("\n")}
        _ => 0.3
    }
}

/// Solid parts of a letter. In each part ring 0 is the outline and the rest are holes.
pub fn glyph_parts(c: u32) -> Vec<Vec<Vec<f32>>> {
    match c {
${arms.join("\n")}
        _ => []
    }
}
`;
}

function main() {
  const args = { chars: DEFAULT_CHARS, name: "glyphs" };
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i].replace(/^--/, "");
    if (!["font", "film", "chars", "name"].includes(key) || argv[i + 1] === undefined) {
      console.error('usage: letters.mjs --font <file.ttf> --film <film folder> [--chars "ABC123"] [--name glyphs]');
      process.exit(2);
    }
    args[key] = argv[++i];
  }
  if (!args.font || !args.film) throw new Error("--font and --film are required");
  const main = path.join(args.film, "main.blood");
  const namespace = /^namespace\s+([\w.]+)/m.exec(fs.readFileSync(main, "utf8"))?.[1];
  if (!namespace) throw new Error(`${main} has no namespace line`);
  const made = lettersFor(fs.readFileSync(args.font), args.chars);
  const out = path.join(args.film, `${args.name}.blood`);
  fs.writeFileSync(out, toBlood(made, namespace, path.basename(args.font)));
  console.log(JSON.stringify({ wrote: out, letters: made.glyphs.length, missing: made.missing }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  try {
    main();
  } catch (e) {
    console.error(`letters: ${e.message}`);
    process.exit(1);
  }
}
