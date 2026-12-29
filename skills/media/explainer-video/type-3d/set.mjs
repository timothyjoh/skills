// The stage for a 3D type film. film.mjs places words and moves on it; frame(t) answers with the camera
// and every solid at time t. three.js calls frame() live and Bloodshot reads it baked, so both engines
// draw the same film. Nothing here may depend on anything but t.
//
// Units: a small word is about 0.8 high. y is up, +z comes toward the camera, the floor is y = 0.

// Each colour is [three.js, Bloodshot]: Bloodshot's display curve pulls colours toward grey, so it gets purer paint.
export const PALETTE = {
  floor: [0x1c3cb8, 0x0a2cb4], step: [0x3560e6, 0x1c4cea], print: [0x86a6ff, 0x6f96ff], white: [0xf6f2e9, 0xfaf6ee],
  yellow: [0xffb80a, 0xffb000], orange: [0xff4a1c, 0xff5410], gold: [0xffa91f, 0xffa010],
};
export const FOV = 30;
const PI = Math.PI, GAP = 0.42;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const span = (t, a, b) => clamp((t - a) / (b - a));
export const ease = (t, a, b) => { const p = span(t, a, b); return p * p * (3 - 2 * p); };
export const out = (t, a, b) => 1 - (1 - span(t, a, b)) ** 3;
export const lerp = (a, b, p) => a + (b - a) * p;
/** A repeatable random number: 0 to 1 from two whole numbers. */
export const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7 + 74.7) * 43758.5453; return s - Math.floor(s); };
const rnd = (i, k) => 2 * hash(i, k) - 1;
const ring = (a, speed, fade) => (a > 0 ? Math.sin(a * speed) * Math.exp(-a * fade) : 0);

/** Columns of Ry * Rx * Rz * s: a letter turns about its own upright axis first. */
export function axes(rx, ry, rz, s) {
  const a = Math.cos(ry), b = Math.sin(ry), c = Math.cos(rx), d = Math.sin(rx), e = Math.cos(rz), f = Math.sin(rz);
  return { ax: [s * (a * e + b * d * f), s * c * f, s * (-b * e + a * d * f)], ay: [s * (-a * f + b * d * e), s * c * e, s * (b * f + a * d * e)], az: [s * b * c, -s * d, s * a * c] };
}

// ---------------------------------------------------------------- moves
// A move is (w, k, n, t, p): word, letter number, letters in the word, time, and the letter's pose, which it
// changes in place: x y z, rx ry rz (radians), k (scale), hide. Most take another move to start from.
export const moves = {
  /** Drops from above, letter by letter, and lands on the word. */
  fall(w, k, n, t, p) {
    const land = w.at + 0.03 + (n > 1 ? (0.05 * k) / (n - 1) : 0), air = 0.26, q = w.id * 31 + k, a = t - land;
    if (a < -air) { p.hide = true; return; }
    if (a < 0) { const u = 1 + a / air; p.y += (6 + 2.2 * w.size) * (1 - u * u); p.rx += 0.5 * rnd(q, 1) * (1 - u); p.rz += 0.45 * rnd(q, 2) * (1 - u); return; }
    p.y += 0.16 * w.size * Math.abs(ring(a, 17, 13)); p.rz += 0.09 * rnd(q, 3) * ring(a, 24, 8); p.rx += 0.07 * ring(a, 21, 8);
  },
  /** Comes up through the floor, standing. Crosses no other row, so it is the calm choice. */
  rise(w, k, n, t, p) {
    if (t < w.at - 0.14) { p.hide = true; return; }
    p.y -= 1.25 * w.size * (1 - out(t, w.at - 0.14, w.at + 0.05));
  },
  /** Already there. */
  stand() {},
  /** Lies on its back from the start of the shot and swings upright on the word: good for frame 0. */
  wake(w, k, n, t, p) { const land = w.at + 0.012 * k, u = span(t, land - 0.3, land) ** 2; p.rx = (-PI / 2) * (1 - u) - 0.1 * ring(t - land, 15, 6); p.y += 0.21 * w.size * (1 - u); },
  /** The whole word comes down as one slab. Pair it with s.shake(w.at + 0.05, 0.16). It crosses the rows behind it, like fall. */
  stamp(w, k, n, t, p) {
    const land = w.at + 0.05, u = 1 - (land - t) / 0.2;
    if (u < 0) { p.hide = true; return; }
    if (u < 1) p.y += 11 * (1 - u ** 3); else p.rx += 0.05 * ring(t - land, 18, 6);
  },
  /** One letter at a time, from above, `gap` seconds apart: a thing that is set in order. */
  set: (gap = 0.03) => (w, k, n, t, p) => { const at = w.at + gap * k; if (t < at - 0.15) { p.hide = true; return; } p.y += 9 * (1 - span(t, at - 0.15, at) ** 2); },
  /** Never quite still: every letter sways, turns and hops on its own. amount: a number or a function of t. */
  restless: (amount = 0.7, act = moves.fall) => (w, k, n, t, p) => {
    act(w, k, n, t, p);
    const on = (typeof amount === "function" ? amount(t) : amount) * ease(t, w.at + 0.1, w.at + 0.6), q = w.id * 7 + k, a = 2 * PI * ((0.75 + 0.5 * hash(q, 5)) * t + hash(q, 6));
    p.ry += on * 0.42 * Math.sin(a); p.rz += on * 0.1 * Math.sin(1.31 * a + 1); p.y += on * 0.13 * w.size * Math.max(0, Math.sin(0.9 * a + 2)); p.z += on * 0.2 * w.size * Math.sin(0.7 * a + 3);
  },
  /** Letters arrive back to front and are turned round one after another. */
  turn: (at, act = moves.rise) => (w, k, n, t, p) => { act(w, k, n, t, p); const a = at + 0.045 * k; p.ry += PI * (1 - ease(t, a, a + 0.11)) + 0.14 * ring(t - a - 0.11, 22, 8); },
  /** Lands bent and broken; each letter is set straight from `at`. With no `at` it stays bent. */
  bent: (at = Infinity, act = moves.fall) => (w, k, n, t, p) => { act(w, k, n, t, p); const f = at === Infinity ? 1 : 1 - ease(t, at + 0.07 * k, at + 0.07 * k + 0.18), q = w.id * 17 + k, s = k % 2 ? -1 : 1; p.rz += f * s * (0.14 + 0.2 * hash(q, 1)); p.y += f * w.size * (0.03 + 0.08 * hash(q, 2)); p.rx += f * -s * (0.06 + 0.16 * hash(q, 3)); },
  /** Spins like a coin and settles. */
  spin: (at, act = moves.fall) => (w, k, n, t, p) => { act(w, k, n, t, p); const a = at + 0.05 * k; if (t > a) p.ry += 4 * PI * (1 - out(t, a, a + 1)); },
  /** Jumps and is a little bigger after each of the given times. */
  swell: (times, act = moves.fall) => (w, k, n, t, p) => { act(w, k, n, t, p); for (const q of times) { const u = span(t, q - 0.16, q); p.k *= 1 + 0.16 * ease(t, q - 0.16, q); p.y += 1.1 * 4 * u * (1 - u) + 0.12 * Math.abs(ring(t - q, 17, 12)); } },
  /** Hops forward by `dz` at each time. Leave a flat copy behind with s.print(). */
  hop: (times, dz = 2.9, act = moves.fall) => (w, k, n, t, p) => { act(w, k, n, t, p); for (const h of times) { const u = span(t, h - 0.2, h); p.z += dz * u; p.y += 1.5 * 4 * u * (1 - u); } },
  /** A wave through the word: each letter lifts once from `at`. */
  wave: (at, act = moves.fall) => (w, k, n, t, p) => { act(w, k, n, t, p); p.y += 0.55 * w.size * Math.sin(PI * span(t, at + 0.035 * k, at + 0.035 * k + 0.32)); },
  /** Falls over backward, letter by letter. */
  topple: (at, act = moves.rise) => (w, k, n, t, p) => { act(w, k, n, t, p); const u = span(t, at + 0.03 * k, at + 0.03 * k + 0.26) ** 2; p.rx -= (PI / 2) * u; p.y += 0.21 * w.size * u; },
  /** Lets go of the floor and drifts off, slowly at first. */
  drift: (at, act = moves.fall) => (w, k, n, t, p) => {
    act(w, k, n, t, p); const a = Math.max(0, t - at - 0.64 * hash(k, 9)) ** 2, q = w.id * 13 + k;
    p.y += 2.3 * a * (0.75 + 0.5 * hash(q, 1)); p.x += (0.16 * (k - (n - 1) / 2) * w.size + 0.5 * rnd(q, 2)) * a; p.z += 0.5 * a; p.rx += 0.55 * rnd(q, 4) * a; p.ry += 0.7 * rnd(q, 5) * a; p.rz += 0.5 * rnd(q, 6) * a;
  },
  /** Knocked away at time `at` by something that lands at (cx, cz). */
  thrown: (at, cx, cz, power = 1.25, act = moves.fall) => (w, k, n, t, p) => {
    act(w, k, n, t, p); const a = t - at, q = w.id * 13 + k; if (a <= 0) return;
    const dx = (p.x < cx ? -1 : 1) * Math.max(5, Math.abs(p.x - cx)), dz = 0.35 * (p.z - cz) + 0.8 * rnd(q, 1), l = Math.hypot(dx, dz), T = 0.75 + 0.35 * hash(q, 2), u = Math.min(a, T), v = (15 + 7 * hash(q, 3)) * power, s = u / T;
    p.x += (dx / l) * v * u; p.z += 0.8 * (dz / l) * v * u; p.y += Math.max(0, 13 * T * u - 13 * u * u);
    p.rx -= (PI / 2) * s + 2 * PI * s * (1 + Math.floor(2 * hash(q, 4))); p.rz += 1.2 * rnd(q, 5) * s; p.ry += 1.6 * rnd(q, 6) * s;
  },
  /** Goes down through the floor at `at`, out of the way of what comes next. */
  sink: (at, act = moves.fall) => (w, k, n, t, p) => { act(w, k, n, t, p); const u = ease(t, at, at + 0.28); p.y -= 1.3 * w.size * u; if (u >= 1) p.hide = true; },
};

// ---------------------------------------------------------------- where a point lands on the picture
export function project(cam, p, W, H) {
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, f = unit(sub(cam.target, cam.eye)), r = unit(cross(f, [0, 1, 0])), d = sub(p, cam.eye), z = dot(d, f), k = H / 2 / Math.tan((cam.fov * PI) / 360) / z;
  return [W / 2 + dot(d, r) * k, H / 2 - dot(d, cross(r, f)) * k, z];
}

/** @param data { words, beats, letters, width, height, seconds } */
export function makeSet(data) {
  const { words, beats, letters, width: W, height: H, seconds } = data, tall = H > W;
  const texts = [], props = [], keys = [], shakes = [], known = new Map();
  const glyph = (c) => { const g = letters.glyphs[c]; if (!g) throw new Error(`the letter set has no "${c}"`); return g; };
  const upper = (s) => String(s).toUpperCase().replace(/['‘]/g, "’");
  /** Letter positions, middles and width of a text, 1 high. */
  function shape(s) {
    if (known.has(s)) return known.get(s);
    const x = [], mid = []; let at = 0, w = 0;
    [...s].forEach((c, i, all) => {
      const g = glyph(c); if (i) at += letters.kern[all[i - 1] + c] ?? 0;
      const xs = g.p.flat(1).flatMap((r) => r.filter((_, j) => j % 2 === 0)); x.push(at); mid.push(xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0); at += g.a; w = at;
    });
    const made = { x, mid, w, chars: [...s] }; known.set(s, made); return made;
  }
  const text = (i) => { if (!words[i]) throw new Error(`there is no word ${i}`); return upper(words[i].text); };

  const s = {
    W, H, tall, seconds, words, beats, moves, upper, text, texts,
    wide: (str, size = 1) => shape(upper(str)).w * size,
    /** The number of a spoken word: find("workflow"), or find("step", { beat: 2, nth: 1 }). */
    find(word, { beat, nth = 0 } = {}) {
      const bare = (v) => upper(v).replace(/[^\p{L}\p{N}]/gu, ""), hits = words.map((w, i) => i).filter((i) => bare(words[i].text) === bare(word) && (beat === undefined || words[i].beat === beat));
      if (hits[nth] === undefined) throw new Error(`"${word}" is not spoken${beat === undefined ? "" : ` in beat ${beat}`}${nth ? ` ${nth + 1} times` : ""}`);
      return hits[nth];
    },
    at: (word, where) => words[s.find(word, where)].start,
    /**
     * One text. { s, size, x (left edge), z, y, at, from, to, color, act, i, finish, ground, scale, leave, flat }
     * from..to is when it exists; `leave` sinks it into the floor just before the camera goes; ground(t) is the
     * height it stands on; scale(t) resizes it from its left edge; finish: 0 paint, 1 metal, 2 gloss.
     */
    put(o) {
      if (!(o.size > 0) || !(o.to > o.from)) throw new Error(`"${o.s}" needs a size, and "to" after "from"`);
      const w = { x: 0, y: 0, z: 0, at: o.from, color: "white", finish: 0, act: moves.fall, ...o, s: upper(o.s), id: texts.length }; shape(w.s); texts.push(w); return w;
    },
    /** Spoken words side by side on one line, in the middle of x (or from `left`). items: [word number, size, extra]. */
    row(from, to, x, z, items, { left, ...all } = {}) {
      const gap = (a, b) => GAP * Math.max(0.7, (a + b) / 2); let w = 0;
      items.forEach(([i, size], k) => { w += shape(text(i)).w * size + (k ? gap(size, items[k - 1][1]) : 0); });
      let at = left ?? x - w / 2;
      return items.map(([i, size, extra], k) => { if (k) at += gap(size, items[k - 1][1]); const o = s.put({ s: words[i].text, i, size, x: at, z, at: words[i].start, from, to, ...all, ...extra }); at += shape(o.s).w * size; return o; });
    },
    /** A flat print of a word on the floor, from time `at`. */
    print: (w, at, z, to = w.to) => s.put({ s: w.s, size: w.size, x: w.x, z, at, from: at - 0.12, to, color: "print", flat: true, leave: w.leave, act: (o, k, n, t, p) => { p.rx = -PI / 2; p.y = 0.03; } }),
    /** Any other solid: prop((t, emit) => emit({ id, g: "box"|"ball"|"coin", o, ax, ay, az, color, mat })). ax, ay, az are its sides, o its place: the middle of a ball or coin, the middle of a box's foot. */
    prop: (f) => props.push(f),
    /** A block standing on the floor, its foot at (x, 0, z). high: a number or a function of t. */
    block(id, from, to, x, z, w, high, d, color = "step") { props.push((t, emit) => { if (t < from || t > to) return; const h = typeof high === "function" ? high(t) : high; if (h > 0.01) emit({ id, g: "box", o: [x, -0.6, z], ax: [w, 0, 0], ay: [0, 0.6 + h, 0], az: [0, 0, d], color, mat: 0 }); }); },
    /** A ball that is at each point on time. path: [t, x, y, z, hop], y the floor under it, hop the height of the arc that ends there. */
    ball(id, r, path, { color = "orange", to = path.at(-1)[0] } = {}) {
      props.push((t, emit) => {
        if (t < path[0][0] || t > to) return; let i = 0; while (i < path.length - 2 && t >= path[i + 1][0]) i++;
        const a = path[i], b = path[Math.min(i + 1, path.length - 1)], u = b[0] > a[0] ? span(t, a[0], b[0]) : 1, [x, y, z] = [1, 2, 3].map((c) => lerp(a[c], b[c], u));
        emit({ id, g: "ball", ...axes(z / r, 0, -x / r, r), o: [x, y + r + 4 * (b[4] ?? 0) * u * (1 - u), z], color, mat: 2 });
      });
    },
    /**
     * A flight of steps, the last one nearest the camera. Returns { z(i), y(i), ground(i) }: put a row on step i with
     * row(from, to, x, st.z(i), items, { ground: st.ground(i) }). hits: when each step is landed on, so it gives a little.
     */
    stairs({ id = "stair", from, to, x, z, count, width, high = 1.05, deep = 3.3, hits = [] }) {
      const top = (i) => high * (count - i), y = (i, t) => top(i) * out(t, from + 0.1 + 0.11 * i, from + 0.52 + 0.11 * i) - (hits[i] !== undefined && t > hits[i] + 0.05 ? 0.12 * Math.exp(-(t - hits[i] - 0.05) * 7) * Math.cos((t - hits[i] - 0.05) * 16) : 0);
      for (let i = 0; i < count; i++) s.block(id + i, from, to, x, z + deep * i, width, (t) => y(i, t), deep);
      return { z: (i) => z + deep * i + 0.35, y: top, ground: (i) => (t) => y(i, t) };
    },
    /** The floor jumps under the camera: 0.05 a tap, 0.16 a stamp, 0.4 the biggest thing in the film. */
    shake: (at, amount) => shakes.push([at, amount]),
    /** A camera key: at t it looks at (x, y, z), the picture there is w wide. pitch: down, yaw: round, in degrees. */
    look: (t, x, y, z, w, pitch = 40, yaw = 0) => keys.push([t, x, y, z, w, pitch, yaw]),
    /** A camera key that frames these texts, inside the safe part of the picture. Returns the width it chose. */
    fit(t, list, { pitch = 40, yaw = 0, zoom = 1, room = tall ? [0.07, 0.12, 0.93, 0.76] : [0.06, 0.09, 0.94, 0.92] } = {}) {
      const pts = list.flatMap((w) => { const l = shape(w.s).w * w.size, g = w.ground ? w.ground(t) : 0; return [[w.x, g, w.z + 0.2 * w.size], [w.x + l, g, w.z + 0.2 * w.size], [w.x, g + w.size, w.z], [w.x + l, g + w.size, w.z]]; });
      const avg = (c) => (Math.min(...pts.map((p) => p[c])) + Math.max(...pts.map((p) => p[c]))) / 2;
      let x = avg(0), z = avg(2), w = 20; const y = avg(1);
      for (let n = 0; n < 40; n++) {
        const q = pts.map((p) => project(place([0, x, y, z, w, pitch, yaw]), p, W, H)), a = [0, 1].map((c) => [Math.min(...q.map((v) => v[c])), Math.max(...q.map((v) => v[c]))]);
        const over = Math.max((a[0][1] - a[0][0]) / ((room[2] - room[0]) * W), (a[1][1] - a[1][0]) / ((room[3] - room[1]) * H)), unit = w / W, p = (pitch * PI) / 180, r = (yaw * PI) / 180;
        const right = ((a[0][0] + a[0][1]) / 2 - ((room[0] + room[2]) / 2) * W) * unit, down = (((a[1][0] + a[1][1]) / 2 - ((room[1] + room[3]) / 2) * H) * unit) / Math.sin(p);
        x += 0.8 * (right * Math.cos(r) + down * Math.sin(r)); z += 0.8 * (down * Math.cos(r) - right * Math.sin(r)); w *= over ** 0.7;
      }
      s.look(t, x, y, z, w / zoom, pitch, yaw); return w / zoom;
    },
  };

  /**
   * The starter's scene: words first..last on lines around x, the `big` ones larger and in colour, the camera
   * moving slowly over them, all of it gone before `next` (the start of the next scene). With no pause to move in,
   * the next scene goes on in front of this one and the camera slides forward. Replace it with your own.
   */
  let before = null;
  s.scene = (first, last, { x = 0, next, big = [], size = 0.85, wrap = tall ? 7.2 : 13.5, color = "yellow", act, yaw = 4 } = {}) => {
    const start = words[first].start, on = before?.flows && before.last === first - 1 ? before : null, lines = [];
    const gone = next === undefined ? seconds + 1 : Math.max(words[last].start + 0.38, Math.min(words[last].end + 0.05, next - 0.22)), flows = next !== undefined && gone + 0.15 > next - 0.02, stop = flows ? next + 0.6 : gone;
    if (on) { x = on.x; yaw = on.yaw; }
    let line = [], w = 0;
    for (let i = first; i <= last; i++) {
      const isBig = big.includes(i), unit = shape(text(i)).w, k = isBig ? Math.min(2.4 * size, wrap / unit) : Math.min(size, wrap / unit), long = unit * k;
      if (line.length && (w + GAP + long > wrap || (isBig && w > wrap * 0.45))) { lines.push(line); line = []; w = 0; }
      line.push([i, k, isBig ? { color, ...(first === 0 && { act: moves.wake }) } : {}]); w += long + GAP;
    }
    lines.push(line);
    for (const l of lines) { const long = l.reduce((a, [i, k]) => a + shape(text(i)).w * k + GAP, -GAP), grow = Math.min(tall ? 1.5 : 1.2, wrap / long); if (grow > 1) for (const o of l) o[1] *= grow; } // short lines grow toward the full width
    // Only the back row falls: a word that drops across other rows flickers and fails the flash check.
    // A letter hides the floor behind it for 1.2 times its height, so rows stand further apart than that.
    let z = on?.z ?? 0; const from = first === 0 ? -1 : start - 0.4, leave = next === undefined ? {} : { leave: stop };
    const rows = lines.map((items, n) => { z += 0.45 + 1.65 * Math.max(...items.map((o) => o[1])); return s.row(from, next === undefined ? stop : stop + 0.22, x, z, items, { act: act ?? (n || on ? moves.rise : moves.fall), ...leave }); }), placed = rows.flat();
    const here = first === 0 ? -0.5 : Math.max(start - 0.02, 0), all = on && rows[1] ? Math.max(here + 0.12, rows[1][0].at) : here, end = Math.max(all + 0.12, flows ? Math.min(words[last].start, next - 0.17) : stop);
    if (on) { s.fit(here, [...on.rows.at(-1), ...rows[0], ...(rows[1] ?? [])], { yaw }); if (all > here) s.fit(all, placed, { yaw }); } else s.fit(here, placed, { yaw, zoom: 0.97 });
    s.fit(end, placed, { yaw: -yaw, zoom: flows || on ? 1 : 1.03 });
    before = { flows, last, x, yaw: -yaw, z, rows };
    return placed;
  };

  // ---------------------------------------------------------------- the camera
  function place([, x, y, z, w, pitch, yaw]) {
    const dist = w / (2 * Math.tan((FOV * PI) / 360) * (W / H)), p = (pitch * PI) / 180, r = (yaw * PI) / 180;
    return { eye: [x + dist * Math.cos(p) * Math.sin(r), y + dist * Math.sin(p), z + dist * Math.cos(p) * Math.cos(r)], target: [x, y, z], fov: FOV, focus: dist };
  }
  let slope = null;
  function tangents() { // monotone cubic: smooth, and never past a key
    if (!keys.length) throw new Error("the film has no camera: call s.look or s.fit");
    keys.sort((a, b) => a[0] - b[0]); const n = keys.length, D = [];
    for (let i = 0; i < n - 1; i++) { const h = keys[i + 1][0] - keys[i][0]; if (h < 0.02) throw new Error(`two camera keys at ${keys[i][0].toFixed(2)} s`); D.push(keys[i].map((v, c) => (keys[i + 1][c] - v) / h)); }
    slope = keys.map((_, i) => keys[0].map((_, c) => { if (!i || i === n - 1) return 0; const a = D[i - 1][c], b = D[i][c]; if (a * b <= 0) return 0; const h0 = keys[i][0] - keys[i - 1][0], h1 = keys[i + 1][0] - keys[i][0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; return (w1 + w2) / (w1 / a + w2 / b); }));
  }
  function camera(t) {
    if (!slope) tangents();
    let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1] ?? a, h = b[0] - a[0] || 1, u = clamp((t - a[0]) / h), q = u * u, r = q * u, m = slope[i], n = slope[i + 1] ?? m;
    const v = a.map((_, c) => (2 * r - 3 * q + 1) * a[c] + (r - 2 * q + u) * h * m[c] + (3 * q - 2 * r) * b[c] + (r - q) * h * n[c]);
    for (const [at, by] of shakes) { const d = t - at; if (d > 0 && d < 0.9) { v[2] += by * ring(d, 44, 8); v[1] += 0.4 * by * Math.sin(d * 37 + 1) * Math.exp(-d * 8); } }
    return place(v);
  }

  s.frame = (t) => {
    const items = [];
    for (const w of texts) {
      if (t < w.from || t >= w.to) continue;
      const { x, mid, chars } = shape(w.s), n = chars.length, scale = w.scale ? w.scale(t) : 1, ground = w.ground ? w.ground(t) : 0, gone = w.leave === undefined ? 0 : ease(t, w.leave, w.leave + 0.2);
      if (gone >= 1) continue;
      for (let k = 0; k < n; k++) {
        const c = mid[k], p = { x: w.x + (x[k] + c) * w.size * scale, y: w.y, z: w.z, rx: 0, ry: 0, rz: 0, k: 1, hide: false };
        w.act(w, k, n, t, p); if (p.hide || !glyph(chars[k]).p.length) continue;
        p.y -= (w.flat ? 0.3 : 1.3 * w.size) * gone;
        const m = axes(p.rx, p.ry, p.rz, w.size * scale * p.k); if (w.flat) m.az = m.az.map((v) => v * 0.12);
        items.push({ id: `${w.id}.${k}`, w, g: chars[k], ...m, o: [p.x - c * m.ax[0], p.y + ground - c * m.ax[1], p.z - c * m.ax[2]], color: w.color, mat: w.finish });
      }
    }
    for (const f of props) f(t, (o) => items.push(o));
    return { cam: camera(t), items };
  };
  s.letters = () => [...new Set(texts.flatMap((w) => [...w.s]))].sort();
  return s;
}

/** Split a script into scenes of up to `most` words, at the ends of sentences, then at commas and pauses. */
export function chunks(words, most = 12) {
  const out = []; let from = 0;
  const cut = (a, b) => { // a..b is one sentence
    if (b - a + 1 <= most) { out.push([a, b]); return; }
    let best = -1, score = -1;
    for (let i = a + 2; i < b - 2; i++) { const v = (/[,;:]$/.test(words[i].text) ? 1 : 0) + 3 * (words[i + 1].start - words[i].end) - Math.abs(i - (a + b) / 2) / (b - a); if (best < 0 || v > score) { best = i; score = v; } }
    cut(a, best); cut(best + 1, b);
  };
  words.forEach((w, i) => { if (/[.?!…]["”’)]*$/.test(w.text) || i === words.length - 1) { cut(from, i); from = i + 1; } });
  // a very short sentence shares a scene with the one before it
  return out.reduce((all, c) => { const last = all.at(-1); if (last && c[1] - c[0] < 2 && c[1] - last[0] < most) last[1] = c[1]; else all.push([...c]); return all; }, []);
}
