import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { toBlood, toPages } from "../captions.mjs";
import { homes, judge, LOOKS, PIN, readFilm, summarise } from "../film.mjs";
import { flatten, inside, lettersFor, openFont, parts } from "../letters.mjs";

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const tool = (name, ...args) => spawnSync(process.execPath, [path.join(SKILL, "scripts", name), ...args], { encoding: "utf8", env: { ...process.env, BLOODSHOT_HOME: "/nowhere" } });
const tmp = (t) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "bloodshot-test-"));
  t.after(() => fs.rmSync(d, { recursive: true, force: true }));
  return d;
};
const page = (...words) => ({ start: words[0][1], end: words.at(-1)[2], tokens: words.map(([text, start, end]) => ({ text, start, end })) });

// ── captions ──

test("a page ends where the next one starts, on whole frames", () => {
  const p = toPages([page(["One", 0, 0.5], ["two", 0.5, 1.02]), page(["three", 1.0, 1.6])]);
  assert.equal(p[0].to, 1);
  assert.equal(p[1].from, 1);
  for (const q of p) for (const s of [q.from, q.to]) assert.ok(Math.abs(s * 30 - Math.round(s * 30)) < 1e-9);
});

test("a page never runs over a cut, and goes to the side with more of it", () => {
  const raw = [page(["late", 0.9, 2.0])];
  assert.equal(toPages(raw, { cuts: [1.0] })[0].from, 1);
  assert.equal(toPages(raw, { cuts: [1.8] })[0].to, 1.8);
});

test("a slice moves its times to zero and drops the words outside it", () => {
  const p = toPages([page(["a", 0, 1]), page(["b", 2, 2.5], ["c", 2.5, 3.5])], { from: 2, to: 3 });
  assert.equal(p.length, 1);
  assert.equal(p[0].words[0].at, 0);
  assert.equal(p[0].to, 1);
});

test("caption text is escaped for Blood", () => {
  const src = toBlood(toPages([page(['$5 "deal"', 0, 1])]), "bloodshot.x");
  assert.match(src, /namespace bloodshot\.x/);
  assert.ok(src.includes('text: "$$5 \\"deal\\""'), src);
});

// ── letters ──

const square = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const area = (r) => r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * y, 0) / 2;

test("rings become solid parts with their own holes, wound opposite ways", () => {
  // Like %: two rings with a hole each, all wound the same way in the font.
  const got = parts([square(0, 0, 4, 4), square(1, 1, 3, 3), square(6, 0, 10, 4), square(7, 1, 9, 3)]);
  assert.equal(got.length, 2);
  for (const [outline, ...holes] of got) {
    assert.ok(area(outline) > 0);
    assert.equal(holes.length, 1);
    assert.ok(area(holes[0]) < 0);
    assert.ok(inside(holes[0][0], outline));
  }
});

test("a contour of curves only is flattened onto its curve", () => {
  const r = flatten([{ x: 1, y: 1, on: false }, { x: -1, y: 1, on: false }, { x: -1, y: -1, on: false }, { x: 1, y: -1, on: false }]);
  assert.ok(r.length >= 28);
  for (const [x, y] of r) assert.ok(Math.hypot(x, y) > 0.99 && Math.hypot(x, y) < 1.09, `${x},${y}`);
});

/** A TrueType font with one glyph, a 500 x 700 box, for H and I. */
function tinyFont() {
  const u16 = (...v) => Buffer.concat(v.map((x) => { const b = Buffer.alloc(2); b.writeUInt16BE(x & 0xffff); return b; }));
  const glyph = Buffer.concat([
    u16(1, 0, 0, 500, 700, 3, 0), // one contour, box, its last point, no instructions
    Buffer.from([1, 1, 1, 1]), // four points on the curve, 16-bit steps
    u16(0, 500, 0, -500), // x steps
    u16(0, 0, 700, 0), // y steps
  ]);
  const cmap = Buffer.concat([u16(0, 1, 3, 1, 0, 12), u16(4, 32, 0, 4, 4, 1, 0, 73, 0xffff, 0, 72, 0xffff, 0, 1, 4, 0, 0, 0)]);
  // Both characters use glyph 1: segment 72..73 goes through the glyph array.
  const head = Buffer.alloc(54);
  head.writeInt16BE(1, 50);
  const hhea = Buffer.alloc(36);
  hhea.writeUInt16BE(1, 34);
  const loca = Buffer.alloc(12);
  loca.writeUInt32BE(glyph.length, 8);
  // rewrite the array so idRangeOffset (4 bytes on) lands on [1, 1]
  cmap.writeUInt16BE(1, cmap.length - 4);
  cmap.writeUInt16BE(1, cmap.length - 2);
  const tables = { cmap, glyf: glyph, head, hhea, hmtx: u16(600, 0), loca, maxp: Buffer.alloc(6) };
  const names = Object.keys(tables);
  const top = Buffer.alloc(12 + 16 * names.length);
  top.writeUInt32BE(0x00010000, 0);
  top.writeUInt16BE(names.length, 4);
  let at = top.length;
  names.forEach((n, i) => {
    top.write(n, 12 + 16 * i, "latin1");
    top.writeUInt32BE(at, 12 + 16 * i + 8);
    top.writeUInt32BE(tables[n].length, 12 + 16 * i + 12);
    at += tables[n].length;
  });
  return Buffer.concat([top, ...names.map((n) => tables[n])]);
}

test("letters are measured in capital heights and missing ones are named", () => {
  const { glyphs, missing } = lettersFor(tinyFont(), "HIQ");
  assert.deepEqual(missing, ["Q"]);
  assert.equal(glyphs.length, 2);
  const [outline] = glyphs[0].parts[0];
  assert.equal(Math.max(...outline.map((q) => q[1])), 1);
  assert.ok(Math.abs(glyphs[0].advance - 600 / 700) < 1e-9);
});

test("fonts it cannot read are refused by name", () => {
  assert.throws(() => openFont(Buffer.from("OTTO00000000")), /\.ttf release/);
  assert.throws(() => openFont(Buffer.from("wOF200000000")), /web font/);
});

// ── film ──

test("every look starts a film with no placeholder left in it", (t) => {
  for (const look of LOOKS) {
    for (const size of ["1080x1920", "1920x1080"]) {
      const dir = path.join(tmp(t), "My Film 2");
      const r = tool("film.mjs", "new", dir, "--look", look, "--size", size);
      assert.equal(r.status, 0, r.stderr);
      const film = readFilm(dir);
      assert.equal(film.name, "my_film_2");
      for (const f of film.sources) {
        const src = fs.readFileSync(path.join(dir, f), "utf8");
        assert.doesNotMatch(src, /__[a-z]/, `${look} ${f}`);
        assert.match(src, /^namespace bloodshot\.my_film_2$/m);
      }
      const [w, h] = size.split("x");
      assert.ok(fs.readFileSync(path.join(dir, "main.blood"), "utf8").includes(`width_px: bloodshot.EvenPx(${w}u32), height_px: bloodshot.EvenPx(${h}u32)`));
    }
  }
});

test("new refuses to write over a film, an odd size and an unknown look", (t) => {
  const dir = path.join(tmp(t), "a");
  assert.equal(tool("film.mjs", "new", dir).status, 0);
  assert.match(tool("film.mjs", "new", dir).stderr, /already holds a film/);
  assert.match(tool("film.mjs", "new", `${dir}b`, "--size", "1081x1920").stderr, /even/);
  assert.match(tool("film.mjs", "new", `${dir}c`, "--look", "vapour").stderr, /--look must be one of/);
});

test("without an engine, building says how to get one", (t) => {
  const dir = path.join(tmp(t), "a");
  tool("film.mjs", "new", dir);
  const r = tool("film.mjs", "build", dir);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /film\.mjs setup/);
});

test("BLOODSHOT_HOME is the only place looked in when it is set", () => {
  assert.deepEqual(homes({ BLOODSHOT_HOME: "/x/y" }), [path.resolve("/x/y")]);
  assert.equal(homes({}).length, 2);
  assert.match(PIN, /^[0-9a-f]{7}$/);
});

test("lint findings are grouped by rule, biggest first", () => {
  const got = summarise({ defects: [{ rule: "pop-in" }, { rule: "cut" }, { rule: "cut", frame: 9 }] });
  assert.deepEqual(got.map((g) => [g.rule, g.count]), [["cut", 2], ["pop-in", 1]]);
});

test("a flash in a WCAG area fails; a small patch fails only when strict; bad sound always fails", () => {
  const qa = (scope, checks = { lufs: true }) => ({ report: { picture: { flash_spans: scope ? [{ scope, kind: "general", start_frame: 1, end_frame: 9, peak_flashes_per_s: 5 }] : [] }, audio: { checks, integrated_lufs: -16 } } });
  assert.equal(judge(qa(null)).ok, true);
  assert.equal(judge(qa("local_window")).ok, false);
  assert.equal(judge(qa("full_frame")).ok, false);
  const small = judge(qa("small_patch"));
  assert.equal(small.ok, true);
  assert.equal(small.small_patches.length, 1);
  assert.equal(judge(qa("small_patch"), { strict: true }).ok, false);
  assert.deepEqual(judge(qa(null, { lufs: true, clicks: false })).sound_failed, ["clicks"]);
  assert.equal(judge(qa(null, { clicks: false })).ok, false);
});

test("a step in quiet high sound is listed with its times, and fails only when strict", () => {
  const qa = { report: { picture: { flash_spans: [] }, audio: { checks: { lufs: true, hf_floor: false }, hf_floor_steps: [{ at_ms: 14400 }], integrated_lufs: -16 } } };
  assert.equal(judge(qa).ok, true);
  assert.deepEqual(judge(qa).hiss_or_bell_at, [14.4]);
  assert.equal(judge(qa, { strict: true }).ok, false);
});
