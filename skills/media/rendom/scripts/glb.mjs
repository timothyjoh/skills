// Small helpers to write .glb models for rendom: vectors, turns, closed shapes and the file itself. No packages.
// Axes are the file's: x right, y up, front +z, metres. rendom turns them to its own (z up, front -y) when it reads.

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(...a);
export const unit = (a) => { const l = len(a) || 1; return mul(a, 1 / l); };
export const mix = (a, b, u) => a + (b - a) * u;
export const blend = (a, b, u) => a.map((v, i) => mix(v, b[i], u));
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };

/** Quaternions as [x, y, z, w]. */
export const turnAbout = (axis, angle) => { const s = Math.sin(angle / 2); return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)]; };
export const join = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const spin = (q, v) => { const u = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, mul(t, q[3])), cross(u, t)); };
export const back = (q) => [-q[0], -q[1], -q[2], q[3]];
/** Turn (yaw) first in the outer frame, then lean (pitch), then tilt (roll). */
export const euler = (pitch, yaw, roll) => join(join(turnAbout([0, 1, 0], yaw), turnAbout([1, 0, 0], pitch)), turnAbout([0, 0, 1], roll));
/** The shortest turn that takes direction a to direction b. */
export const between = (a, b) => {
  const c = cross(a, b), w = 1 + dot(a, b);
  if (w < 1e-6) return turnAbout(unit(Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0])), Math.PI);
  const l = Math.hypot(...c, w); return [c[0] / l, c[1] / l, c[2] / l, w / l];
};

// ── Shapes: lists of triangles, each three points, counter-clockwise from outside ──

/** Turned round the y axis. pts: [radius, y] from the bottom of the outside up to the top. */
export function lathe(pts, n = 28, scale = [1, 1, 1]) {
  const at = (i, k) => { const a = k / n * Math.PI * 2, [r, y] = pts[i]; return [Math.sin(a) * r * scale[0], y * scale[1], Math.cos(a) * r * scale[2]]; };
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) quad(out, at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k));
  return out;
}
export const ball = (r, scale = [1, 1, 1], n = 18) => lathe(Array.from({ length: n / 2 + 1 }, (_, i) => { const a = (i / (n / 2) - 0.5) * Math.PI; return [i % (n / 2) ? Math.cos(a) * r : 0, Math.sin(a) * r]; }), n, scale);
export function quad(out, a, b, c, d) { for (const t of [[a, b, c], [a, c, d]]) if (len(cross(sub(t[1], t[0]), sub(t[2], t[0]))) > 1e-10) out.push(t); }
/** Rings of points, all with the same count, joined in order and closed at both ends. Each ring is counter-clockwise seen from the far end. */
export function loft(rings) {
  const out = [], n = rings[0].length;
  for (let r = 0; r < rings.length - 1; r++) for (let k = 0; k < n; k++) quad(out, rings[r][k], rings[r][(k + 1) % n], rings[r + 1][(k + 1) % n], rings[r + 1][k]);
  const middle = (ring) => mul(ring.reduce(add), 1 / n), a = rings[0], z = rings.at(-1);
  for (let k = 0; k < n; k++) { out.push([middle(a), a[(k + 1) % n], a[k]], [middle(z), z[k], z[(k + 1) % n]]); }
  return out;
}
export const move = (tris, f) => tris.map((t) => t.map(f));

/** Triangles to { position, normal, index }: edges sharper than `crease` degrees stay hard. */
export function surface(tris, crease = 42) {
  const key = (p) => p.map((v) => Math.round(v * 1e5)).join(), hold = new Map(), limit = Math.cos(crease * Math.PI / 180);
  const faces = tris.map((t) => cross(sub(t[1], t[0]), sub(t[2], t[0])));
  tris.forEach((t, f) => t.forEach((p) => { const k = key(p); hold.set(k, [...(hold.get(k) ?? []), f]); }));
  const position = [], normal = [], index = [], seen = new Map();
  tris.forEach((t, f) => t.forEach((p) => {
    const own = unit(faces[f]), n = unit(hold.get(key(p)).filter((g) => dot(unit(faces[g]), own) >= limit).reduce((s, g) => add(s, faces[g]), [0, 0, 0]));
    const k = `${key(p)}|${n.map((v) => Math.round(v * 1e3)).join()}`;
    if (!seen.has(k)) { seen.set(k, position.length); position.push(p); normal.push(n); }
    index.push(seen.get(k));
  }));
  return { position, normal, index };
}

// ── The file ──

/**
 * parts: [{ name, position, normal, index, joints?, weights? }], one material per part, called by its name.
 * bones: [{ name, at, turn }], where the skin was fitted. clips: [{ name, times, at: [frame][bone], turn: [frame][bone] }].
 */
export function glb({ parts, bones = [], clips = [] }) {
  const chunks = [], views = [], accessors = []; let size = 0;
  const put = (array, type, componentType, count, extra = {}, target) => {
    const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength), pad = (4 - bytes.length % 4) % 4;
    views.push({ buffer: 0, byteOffset: size, byteLength: bytes.length, ...(target && { target }) }); chunks.push(bytes, Buffer.alloc(pad)); size += bytes.length + pad;
    accessors.push({ bufferView: views.length - 1, componentType, count, type, ...extra }); return accessors.length - 1;
  };
  const floats = (rows, type, target, bounds) => {
    const a = new Float32Array(rows.flat());
    const wide = rows[0].length ?? 1, extra = !bounds ? {} : { min: Array.from({ length: wide }, (_, i) => rows.reduce((m, r) => Math.min(m, Math.fround(r[i] ?? r)), Infinity)), max: Array.from({ length: wide }, (_, i) => rows.reduce((m, r) => Math.max(m, Math.fround(r[i] ?? r)), -Infinity)) };
    return put(a, type, 5126, rows.length, extra, target);
  };
  const primitives = parts.map((p, i) => ({
    attributes: { POSITION: floats(p.position, "VEC3", 34962, true), NORMAL: floats(p.normal, "VEC3", 34962), ...(p.joints && { JOINTS_0: put(new Uint16Array(p.joints.flat()), "VEC4", 5123, p.joints.length, {}, 34962), WEIGHTS_0: floats(p.weights, "VEC4", 34962) }) },
    indices: put(new Uint32Array(p.index), "SCALAR", 5125, p.index.length, {}, 34963), material: i,
  }));
  const nodes = [{ name: "body", mesh: 0, ...(bones.length && { skin: 0 }) }], doc = { asset: { version: "2.0", generator: "timothyjoh-skills rendom" }, scene: 0, meshes: [{ name: "body", primitives }], materials: parts.map((p) => ({ name: p.name, pbrMetallicRoughness: { baseColorFactor: [...(p.colour ?? [0.5, 0.5, 0.5]), 1], metallicFactor: 0, roughnessFactor: 0.95 } })) };
  const first = 2;
  if (bones.length) {
    nodes.push({ name: "root", children: bones.map((_, i) => first + i) }, ...bones.map((b) => ({ name: b.name, translation: b.at, rotation: b.turn })));
    const inverse = bones.map((b) => { const q = back(b.turn), x = spin(q, [1, 0, 0]), y = spin(q, [0, 1, 0]), z = spin(q, [0, 0, 1]), t = spin(q, mul(b.at, -1)); return [...x, 0, ...y, 0, ...z, 0, ...t, 1]; });
    doc.skins = [{ joints: bones.map((_, i) => first + i), skeleton: 1, inverseBindMatrices: floats(inverse, "MAT4") }];
    doc.animations = clips.map((c) => {
      const input = floats(c.times.map((t) => [t]), "SCALAR", undefined, true), samplers = [], channels = [];
      bones.forEach((_, b) => {
        for (const [path, rows, type] of [["translation", c.at.map((f) => f[b]), "VEC3"], ["rotation", c.turn.map((f) => f[b]), "VEC4"]]) { samplers.push({ input, output: floats(rows, type), interpolation: "LINEAR" }); channels.push({ sampler: samplers.length - 1, target: { node: first + b, path } }); }
      });
      return { name: c.name, samplers, channels };
    });
  }
  Object.assign(doc, { nodes, scenes: [{ nodes: bones.length ? [1, 0] : [0] }], accessors, bufferViews: views, buffers: [{ byteLength: size }] });
  let json = Buffer.from(JSON.stringify(doc)); json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)]);
  const head = Buffer.alloc(20); head.write("glTF"); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + json.length + size, 8); head.writeUInt32LE(json.length, 12); head.write("JSON", 16);
  const mid = Buffer.alloc(8); mid.writeUInt32LE(size, 0); mid.write("BIN\0", 4);
  return Buffer.concat([head, json, mid, ...chunks]);
}
