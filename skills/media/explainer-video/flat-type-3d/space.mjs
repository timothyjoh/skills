// Flat letters in 3D space. film.mjs makes a list of scenes; frame(t) answers with the camera, the ground colour
// and every flat shape (a letter or a sheet) with its matrix. Nothing here may depend on anything but t.
// Units: size 1 is a capital letter 1 high. x is right, y is up, +z comes toward the viewer. Angles are in degrees.
const D = Math.PI / 180;
export const FOV = 40;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), span = (t, a, b) => clamp((t - a) / (b - a));
export const lerp = (a, b, p) => a + (b - a) * p, io = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2), out = (p) => 1 - (1 - p) ** 4, inn = (p) => p ** 3;
/** 1 at the start, swings through 0 and settles there: age in seconds since it was let go. */
export const spring = (age, f = 2.6, fade = 9) => (age <= 0 ? 1 : Math.exp(-fade * age) * Math.cos(2 * Math.PI * f * age));
export const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7 + 74.7) * 43758.5453; return s - Math.floor(s); };

// ---- 3x4 matrices: x axis, y axis, z axis, origin
export const mul = (a, b) => { const o = new Array(12); for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2] + (c === 3 ? a[9 + r] : 0); return o; };
export const all = (...m) => m.reduce(mul);
export const at = (x, y = 0, z = 0) => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z], big = (s) => [s, 0, 0, 0, s, 0, 0, 0, s, 0, 0, 0];
export const rx = (d) => { const c = Math.cos(d * D), s = Math.sin(d * D); return [1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0]; };
export const ry = (d) => { const c = Math.cos(d * D), s = Math.sin(d * D); return [c, 0, -s, 0, 1, 0, s, 0, c, 0, 0, 0]; };
export const rz = (d) => { const c = Math.cos(d * D), s = Math.sin(d * D); return [c, s, 0, -s, c, 0, 0, 0, 1, 0, 0, 0]; };
export const I = at(0);
const f = (v, t) => (typeof v === "function" ? v(t) : v);

// ---- how a word arrives. (w, t) => matrix in the word's own frame (x 0 to w.wide, y 0 to w.size), or null when hidden.
const edge = { left: [(w) => at(0), ry], right: [(w) => at(w.wide), ry], top: [(w) => at(0, w.size), rx], foot: [(w) => at(0), rx], mid: [(w) => at(w.wide / 2, w.size / 2), ry] };
export const arrive = {
  /** Swings in like a door on one of its edges and settles. turn: where it comes from, in degrees. */
  swing: (side = "left", turn = 115) => (w, t) => { const a = t - (w.at - 0.1); if (a < 0) return null; const [p, r] = edge[side], P = p(w); return all(P, r(turn * spring(a, 1.55, 11)), at(-P[9], -P[10])); },
  /** Flies to its place from `z` (+ from behind the viewer, - from far away), turning as it comes. */
  fly: (z = 14, turn = 40, x = 0, y = 0) => (w, t) => { const p = out(span(t, w.at - 0.2, w.at + 0.14)), q = 1 - p; if (t < w.at - 0.2) return null; return all(at(w.wide / 2 + x * q, w.size / 2 + y * q, z * q), ry(turn * q), at(-w.wide / 2, -w.size / 2)); },
  /** Already there from the start of the scene, before it is said. */
  still: () => () => I,
};
/** For `also`: from t0 the word folds away over its top edge. Use it on words the camera is about to fly through. */
export const fold = (t0, dur = 0.34) => (w, t) => { const p = span(t, t0, t0 + dur) ** 2; return p >= 1 ? null : p ? all(at(0, w.size), rx(-100 * p), at(0, -w.size)) : I; };
/** How each letter arrives, about its own middle. (w, k, n, t) => matrix or null. */
export const letter = {
  /** Each letter turns from edge-on to face you, one after another. */
  flip: (gap = 0.03, turn = 100) => (w, k, n, t) => { const a = t - (w.at - 0.15 + Math.min(gap, 0.13 / Math.max(1, n - 1)) * k); return a < 0 ? null : ry(turn * spring(a, 1.8, 15)); },
  /** Flips in; from t0 each letter turns once, like a sign in the wind. For a question the viewer thinks about. */
  spin: (t0, gap = 0.13, dur = 0.8) => (w, k, n, t) => { const a = letter.flip()(w, k, n, t), p = io(span(t, t0 + gap * k, t0 + gap * k + dur)); return a && all(a, ry(360 * p)); },
  /** Flips in, then the letters part and stand at different depths. room: how much wider each gap gets. */
  part: (room = 0.26, deep = 0.55) => (w, k, n, t) => { const a = letter.flip(0.02)(w, k, n, t), p = io(span(t, w.at + 0.12, w.at + 0.5)); return a && all(at(k * room * w.size * p, 0, (k % 2 ? deep : -deep) * w.size * p), a); },
  /** Flips in; from t0 the letters drift off into the distance, each turning its own way, and stay in their line. */
  away: (t0, t1, far = 60) => (w, k, n, t) => {
    const a = letter.flip()(w, k, n, t), g = span(t, t0, t1) ** 1.5, r = (q) => 2 * hash(k, q) - 1, wide = (far * g) / 22;
    return a && all(at((w.x + (w.xs[k] + 0.4) * w.size) * wide * 0.92, (w.y + w.size * 0.4 - 1.2) * wide, -far * g), ry(150 * g * r(3)), rz(70 * g * r(5)), a);
  },
};

/** Words in groups of at most `most`, cut at the ends of sentences, then at the best pause. */
export function chunks(words, most = 12) {
  const out = []; let from = 0;
  const cut = (a, b) => {
    if (b - a + 1 <= most) { out.push([a, b]); return; }
    let best = -1, score = -1;
    for (let i = a + 2; i < b - 2; i++) { const v = (/[,;:]$/.test(words[i].text) ? 1 : words[i].text.length < 4 ? -0.6 : 0) + 3 * (words[i + 1].start - words[i].end) - Math.abs(i - (a + b) / 2) / (b - a); if (best < 0 || v > score) { best = i; score = v; } }
    cut(a, best); cut(best + 1, b);
  };
  words.forEach((w, i) => { if (/[.?!…]["”’)]*$/.test(w.text) || i === words.length - 1) { cut(from, i); from = i + 1; } });
  return out.reduce((all, c) => { const last = all.at(-1); if (last && c[1] - c[0] < 2 && c[1] - last[0] < most) last[1] = c[1]; else all.push([...c]); return all; }, []);
}

export function makeFilm({ words: said, letters, width, height, seconds }) {
  const nice = (s) => String(s).replace(/['‘]/g, "’").replace(/^"/, "“").replace(/"/g, "”"), words = said.map((w) => ({ ...w, text: nice(w.text) }));
  const scenes = [], G = letters.glyphs, tall = height > width;
  const adv = (s, i) => G[s[i]].a + (letters.kern[s[i] + s[i + 1]] ?? 0);
  const measure = (s) => { for (const c of s) if (!G[c]) throw new Error(`the letters have no "${c}" (in "${s}"): change the script or make new letters`); let x = 0; const xs = []; for (let i = 0; i < s.length; i++) { xs.push(x); x += adv(s, i); } return { xs, wide: x - 0.06 }; };
  const SPACE = 0.36;
  /** The wall a word hangs on, as it stands at t. */
  const wall = (w, t) => { const m = f(w.sheet, t); if (!m) throw new Error(`the wall of "${w.s ?? "a sheet"}" is not there at ${t.toFixed(2)} s: give its place as a matrix, and hide its words and sheet with from and to`); return m; };
  const scene = (from, to, ground, ink) => {
    const S = { from, to, ground, items: [], keys: [] };
    scenes.push(S);
    const text = (what, o) => {
      const i = typeof what === "number" ? what : o.like ?? -1, s = typeof what === "number" ? words[what].text : nice(what), m = measure(s);
      const w = { i: typeof what === "number" ? what : -1, s, xs: m.xs, wide: m.wide * o.size, at: o.at ?? words[i]?.start ?? from, act: arrive.still(), color: ink, x: 0, y: 0, z: 0, sheet: I, from: -1, to: 1e9, ...o };
      S.items.push(w); return w;
    };
    return Object.assign(S, {
      text,
      /** One line of words. items: [i, options] or i. x is the left edge, or the middle with align "mid". */
      row(items, { size, x = 0, y = 0, align = "left", ...o }) {
        const list = items.map((q) => (Array.isArray(q) ? q : [q, {}])), str = (q) => (typeof q === "number" ? words[q].text : nice(q));
        const wide = list.reduce((a, [q, p], k) => a + measure(str(q)).wide * (p.size ?? size) + (k ? SPACE * size : 0), 0);
        let cx = align === "mid" ? x - wide / 2 : x;
        return list.map(([q, p], k) => { const w = text(q, { size, y, ...o, ...p, x: cx }); cx += w.wide + SPACE * size; return w; });
      },
      /** Lines set to one width, like a poster. rows: [items, options]. y is the top. Returns its words. */
      block(rows, { wide, x = 0, y = 0, gap = 0.55, most = 9, ...o }) {
        const made = [];
        for (const [items, p = {}] of rows) {
          const str = items.map((q) => { const v = Array.isArray(q) ? q[0] : q; return typeof v === "number" ? words[v].text : nice(v); });
          const one = str.reduce((a, s, k) => a + measure(s).wide + (k ? SPACE : 0), 0), size = Math.min(p.size ?? p.most ?? most, wide / one);
          const low = str.some((s) => /[gjpqy,]/.test(s)) ? 0.3 * size : 0;
          made.push(...S.row(items, { ...o, ...p, size, x, y: y - size })); y -= size + low + (p.gap ?? gap);
        }
        return made;
      },
      /** A flat coloured sheet, middle at x y. wall: true for one that words hang on: it never hides them while they swing. eye: true hangs it in front of the camera. */
      sheet(o) { const w = { flat: true, color: "sheet", x: 0, y: 0, z: 0, wide: 1, high: 1, sheet: I, from: -1, to: 1e9, ...o }; S.items.push(w); return w; },
      /** Camera key: looks at a point from distance d, turned by yaw, pitch and roll. */
      look(t, p, d, yaw = 0, pitch = 0, roll = 0, how = io) { S.keys.push({ t, v: [...p, d, yaw, pitch, roll], how }); return S; },
      /**
       * A camera key that frames these words and sheets (what text, row, block and sheet return) wherever their wall stands. yaw and
       * pitch turn away from face-on: stay within 12. fill under 1 leaves more room. Tall films keep the bottom free.
       */
      fit(t, list, { yaw = 0, pitch = 0, roll = 0, fill = 0.88, how } = {}) {
        const flat = list.flat(9), base = (w) => wall(w, t), n = base(flat[0]).slice(6, 9), turn = Math.atan2(n[0], n[2]) / D + yaw;
        const pts = flat.flatMap((w) => { const M = all(base(w), at(w.x, w.y, w.z)), low = /[gjpqy,;]/.test(w.s) ? -0.28 * w.size : 0; return (w.flat ? [-0.5, 0.5].flatMap((x) => [-0.5, 0.5].map((y) => [x * w.wide, y * w.high])) : [[0, low], [w.wide, low], [0, w.size], [w.wide, w.size]]).map(([x, y]) => [0, 1, 2].map((r) => M[9 + r] + x * M[r] + y * M[3 + r])); });
        let aim = [0, 1, 2].map((r) => pts.reduce((a, p) => a + p[r], 0) / pts.length), d = 24;
        const room = tall ? [0.5, 0.42, fill * 1.04, fill * 0.74] : [0.5, 0.5, fill, fill * 0.98]; // middle and size of the space the words may fill
        for (let q = 0; q < 24; q++) {
          const cam = all(at(...aim), ry(turn), rx(-pitch), rz(roll), at(0, 0, d)), px = pts.map((p) => project(cam, p, width, height));
          if (px.some((p) => p[2] < 0.5)) { d *= 1.6; continue; }
          const [x0, x1, y0, y1] = [0, 1].flatMap((c) => [Math.min(...px.map((p) => p[c])), Math.max(...px.map((p) => p[c]))]), unit = (2 * d * Math.tan((FOV / 2) * D)) / height, dx = ((x0 + x1) / 2 - room[0] * width) * unit, dy = -((y0 + y1) / 2 - room[1] * height) * unit;
          aim = aim.map((v, r) => v + dx * cam[r] + dy * cam[3 + r]); d *= Math.max((x1 - x0) / (room[2] * width), (y1 - y0) / (room[3] * height));
        }
        return S.look(t, aim, d, turn, pitch, roll, how);
      },
      /**
       * A drum of flat faces lying on its side, one sentence on each. rolls: [[start, end], ...], one for each face
       * after the first. Returns face(k), the wall to put face k's words on. leave: [start, end] lifts it away.
       */
      drum({ wide = 27, high = 14, faces = 6, rolls, colors, leave = [1e8, 1e9] }) {
        const deep = high / 2 / Math.tan(Math.PI / faces), step = 360 / faces;
        const body = (t) => { const p = span(t, ...leave) ** 2; return all(at(0, 40 * p, -deep), rx(-step * rolls.reduce((a, [p0, p1]) => a + io(span(t, p0, p1)), 0) + 24 * p)); };
        const face = (k) => (t) => (t > leave[1] + 0.2 ? null : all(body(t), rx(step * k), at(0, 0, deep)));
        for (let k = 0; k < faces; k++) S.sheet({ color: colors[k % colors.length], wide, high, sheet: face(k), wall: true });
        return face;
      },
      /** The camera falls into the full stop (or the dot) of a word until its colour fills the picture. */
      dive(t, w, yaw = 0) { const p = G[w.s.at(-1)].p.map((q) => q[0]).sort((a, b) => a[1] - b[1]), c = p.reduce((a, b) => (Math.min(...b.filter((_, i) => i % 2)) < Math.min(...a.filter((_, i) => i % 2)) ? b : a)), mid = (k) => { const v = c.filter((_, i) => i % 2 === k); return (Math.min(...v) + Math.max(...v)) / 2; };
        const m = all(wall(w, t), at(w.x + (w.xs.at(-1) + mid(0)) * w.size, w.y + mid(1) * w.size, w.z)); S.look(t, m.slice(9), 0.12 * w.size, yaw); S.keys.at(-1).dive = true; return S; },
      /** The full stop of a word comes at the viewer until it is the whole picture, at `t1`. */
      burst(t1, w, dur = 0.55) { const c = G["."].p[0][0], xs = c.filter((_, i) => i % 2 === 0), ys = c.filter((_, i) => i % 2), mid = (v) => (Math.min(...v) + Math.max(...v)) / 2, side = (v) => (Math.max(...v) - Math.min(...v)) * w.size;
        const spot = at(w.x + (w.xs.at(-1) + mid(xs)) * w.size, w.y + mid(ys) * w.size, w.z + 0.01);
        S.sheet({ color: w.color, wide: side(xs), high: side(ys), from: t1 - dur, sheet: (t) => { const eye = camera(S, t).slice(9), q = 1 - 0.012 ** (span(t, t1 - dur, t1) ** 1.6), m = all(wall(w, t), spot), o = [...m]; for (let r = 0; r < 3; r++) o[9 + r] = lerp(m[9 + r], eye[r], q); return o; } }); return S; },
      /** A sheet of the next ground colour swings across the whole picture and is shut at `at`. */
      door(at0, side, color, dur = 0.42) {
        const d = 1.2, h = 2 * d * Math.tan((FOV / 2) * D) * 1.06, wd = (h * width) / height, a = { left: [-1, 0], right: [1, 0], top: [0, 1], foot: [0, -1] }[side];
        const turn = (t) => { const p = 1 - io(span(t, at0 - dur, at0)); return a[0] ? ry(-a[0] * 123 * p) : rx(a[1] * 118 * p); };
        S.sheet({ eye: true, color, wide: wd, high: h, from: at0 - dur, sheet: (t) => all(at((a[0] * wd) / 2, (a[1] * h) / 2, -d), turn(t), at((-a[0] * wd) / 2, (-a[1] * h) / 2)) });
      },
    });
  };
  const camera = (S, t) => {
    const K = S.keys; if (!K.length) throw new Error(`the scene at ${S.from} s has no camera: add look() or fit()`); let i = K.findIndex((k) => k.t > t); const v = i < 0 ? K.at(-1).v : i === 0 ? K[0].v : K[i].v.map((b, j) => lerp(K[i - 1].v[j], b, K[i].how(span(t, K[i - 1].t, K[i].t))));
    // A dive closes in on its point: the distance shrinks by equal factors and the aim follows it.
    if (i > 0 && K[i].dive) { const a = K[i - 1].v, b = K[i].v, d = a[3] * (b[3] / a[3]) ** span(t, K[i - 1].t, K[i].t) ** 1.7, q = (a[3] - d) / (a[3] - b[3]); v.splice(0, 7, ...a.map((c, j) => lerp(c, b[j], q))); v[3] = d; }
    const [x, y, z, d, yaw, pitch, roll] = v; return all(at(x, y, z), ry(yaw), rx(-pitch), rz(roll), at(0, 0, d));
  };
  const frame = (t) => {
    const S = scenes.findLast((s) => t >= s.from - 1e-6) ?? scenes[0]; if (!S) throw new Error("the film has no scenes"); const cam = camera(S, t), shapes = [];
    for (const w of S.items) {
      if (t < w.from || t >= w.to) continue;
      const base = w.eye ? mul(cam, f(w.sheet, t)) : f(w.sheet, t); if (!base) continue;
      if (w.flat) {
        let m = all(base, at(w.x, w.y, w.z), [w.wide, 0, 0, 0, w.high, 0, 0, 0, 1, 0, 0, 0]);
        // 8% larger and 8% further from the eye looks the same, and leaves the words on it room to swing.
        if (w.wall) { const e = cam.slice(9); m = all(at(...e), big(1.08), at(-e[0], -e[1], -e[2]), m); }
        shapes.push({ g: "sheet", color: w.color, w, m }); continue;
      }
      const own = w.act(w, t), also = w.also ? w.also(w, t) : I; if (!own || !also) continue;
      const M = all(base, at(w.x, w.y, w.z), own, also);
      for (let k = 0; k < w.s.length; k++) {
        const g = G[w.s[k]], half = (g.a / 2) * w.size; let L = at(w.xs[k] * w.size, 0);
        if (w.each) { const q = w.each(w, k, w.s.length, t); if (!q) continue; L = all(L, at(half, w.size / 2), q, at(-half, -w.size / 2)); }
        shapes.push({ g: w.s[k], color: f(w.color, t), w, k, m: all(M, L, big(w.size)) });
      }
    }
    return { cam, ground: S.ground, shapes, scene: S };
  };
  /** The number of a spoken word: find("step", { beat: 2, nth: 1 }). Beats and nth count from 0. */
  const find = (text, { beat, nth = 0 } = {}) => { const bare = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""), hits = words.flatMap((w, i) => (bare(w.text) === bare(text) && (beat === undefined || w.beat === beat) ? [i] : [])); if (hits[nth] === undefined) throw new Error(`"${text}" is not spoken${beat === undefined ? "" : ` in beat ${beat}`}${nth ? ` ${nth + 1} times` : ""}`); return hits[nth]; };
  return { scene, frame, scenes, measure, words, seconds, find, tall, glyphs: G, wide: width / height };
}
/** A world point to pixels and depth. */
export function project(cam, p, W, H) {
  const q = [0, 1, 2].map((r) => p[r] - cam[9 + r]), dot = (c) => q[0] * cam[c * 3] + q[1] * cam[c * 3 + 1] + q[2] * cam[c * 3 + 2], z = -dot(2), k = H / 2 / Math.tan((FOV / 2) * D) / z;
  return [W / 2 + dot(0) * k, H / 2 - dot(1) * k, z];
}
