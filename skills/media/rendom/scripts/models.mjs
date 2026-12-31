// The big things of the starter, as plain closed models: a broken ring of stone, a flat sun with rings, a bank of black land.
import { add, glb, loft, mix, move, spin, surface, turnAbout } from "./glb.mjs";

/** Repeatable numbers from 0 to 1. */
export const dice = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; }; };

/** A block between two angles and two radii, with every edge cut by `cut` metres: the cut edge catches the light. */
export function wedge(a0, a1, r0, r1, deep, cut) {
  const at = (a, r, z) => [Math.sin(a) * r, Math.cos(a) * r, z];
  const face = (z, k) => { // eight corners, counter-clockwise from +z
    const c = cut * k, i = cut * (1 - k), da = (r) => (c + i) / r, e = (r) => i / r;
    return [at(a0 + da(r1), r1 - i, z), at(a0 + e(r1), r1 - i - c, z), at(a0 + e(r0), r0 + i + c, z), at(a0 + da(r0), r0 + i, z), at(a1 - da(r0), r0 + i, z), at(a1 - e(r0), r0 + i + c, z), at(a1 - e(r1), r1 - i - c, z), at(a1 - da(r1), r1 - i, z)];
  };
  return loft([[-deep / 2, 0], [-deep / 2 + cut, 1], [deep / 2 - cut, 1], [deep / 2, 0]].map(([z, k]) => face(z, k)));
}

const box = (parts) => { const all = parts.flatMap((p) => p.position), low = [0, 1, 2].map((i) => all.reduce((m, p) => Math.min(m, p[i]), Infinity)), high = [0, 1, 2].map((i) => all.reduce((m, p) => Math.max(m, p[i]), -Infinity)); return { size: [high[0] - low[0], high[2] - low[2], high[1] - low[1]], centre: [(low[0] + high[0]) / 2, -(low[2] + high[2]) / 2, (low[1] + high[1]) / 2] }; };
const model = (parts) => ({ bytes: glb({ parts }), ...box(parts) });

/** A standing ring of loose blocks, a third of it sunk in the ground, two blocks missing and one lying in front. */
export function ring({ radius = 15, thick = 4.4, deep = 5, blocks = 18, sunk = 0.3, seed = 7 } = {}) {
  const roll = dice(seed), tris = [], gone = new Set([2, 3]);
  for (let i = 0; i < blocks; i++) {
    const a0 = i / blocks * Math.PI * 2, a1 = (i + 1) / blocks * Math.PI * 2, mid = (a0 + a1) / 2, gap = 0.012;
    const out = (roll() - 0.5) * 0.9, along = (roll() - 0.5) * 0.7, lean = (roll() - 0.5) * 0.07, block = wedge(a0 + gap, a1 - gap, radius - thick / 2 + (roll() - 0.5) * 0.5, radius + thick / 2 + (roll() - 0.5) * 0.7, deep * mix(0.9, 1.08, roll()), 0.22);
    if (gone.has(i)) continue;
    const pivot = [Math.sin(mid) * radius, Math.cos(mid) * radius, 0], q = turnAbout([Math.cos(mid), -Math.sin(mid), 0], lean);
    tris.push(...move(block, (p) => add(add(spin(q, [p[0] - pivot[0], p[1] - pivot[1], p[2]]), pivot), [Math.sin(mid) * out, Math.cos(mid) * out + radius * (1 - sunk * 1.2), along])));
  }
  const fallen = wedge(-0.16, 0.16, radius - thick / 2, radius + thick / 2, deep * 0.95, 0.22), q = turnAbout([0, 0, 1], 0.42);
  tris.push(...move(fallen, (p) => add(spin(q, [p[0], p[1] - radius, p[2]]), [radius * 0.95, 1.5, deep * 1.7])));
  return model([{ name: "stone", colour: [0.2, 0.12, 0.24], ...surface(tris, 20) }]);
}

/** A flat sun: a disc and flat rings behind it, one material each, from the middle out: sun, ring_1 ... */
export function sun({ radii = [1, 1.32, 1.68, 2.1, 2.6] } = {}) {
  const n = 96, disc = (r, z) => loft([z - 0.004, z].map((d) => Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r, d]; })));
  return model(radii.map((r, i) => ({ name: i ? `ring_${i}` : "sun", colour: [1, 0.8 - i * 0.12, 0.5 - i * 0.08], ...surface(disc(r, -i * 0.012), 20) })));
}

/** A long low bank with an uneven top, for black land in front of the camera. 1 wide, up to `high` tall. */
export function bank({ high = 0.16, seed = 3, points = 64 } = {}) {
  const roll = dice(seed), waves = Array.from({ length: 5 }, (_, i) => [2 + i * 3.1 + roll(), roll() * 6.28, 1 / (1 + i * 1.6)]);
  const top = (x) => high * (0.55 + 0.45 * waves.reduce((s, [f, p, a]) => s + Math.sin(x * f * Math.PI + p) * a, 0) / 2.2), slice = (x) => { const h = Math.max(top(x), high * 0.08); return [[x, 0, 0.09], [x, h * 0.55, 0.05], [x, h, 0], [x, h * 0.5, -0.06], [x, 0, -0.09]]; };
  return model([{ name: "land", colour: [0.05, 0.02, 0.07], ...surface(loft(Array.from({ length: points }, (_, i) => slice(i / (points - 1) - 0.5)).reverse()), 30) }]);
}
