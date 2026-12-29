/* Ball planet: a nonsense story. Times are seconds from the start of the film. */
const { TAU, clamp, lerp, seg, ease, keys, zoomKeys, rnd, mix, mixAll, put, spot, poses, relay, camera, fill, disc, paint, clip, globe } = N;
const W = 1920, H = 1080, sin = Math.sin, cos = Math.cos;

// one colour family per place; dark to light
const WARM = ['#7d0f0a', '#b81c0c', '#ee4d0a', '#ff8a1c', '#ffc270'];
const DOG = ['#8a3a00', '#e08a00', '#ffb400', '#ffd91f', '#fff3a6'];
const LIME = '#b8f51f', LIME2 = '#8fd414', LIME3 = '#e2ff8a';
const NIGHT = '#0b1a6b', NIGHT2 = '#1b32a8', STAR = '#8fb0ff';
const SEA = ['#1a3fd6', '#2a74f5', '#3da9ff', '#7fd0ff'];
const CLOUD = ['#9fc4ff', '#c9e0ff', '#e8f3ff', '#ffffff'];
const SKY = '#cdeaff';
const PINK = ['#5c0d3f', '#a01566', '#e0368f', '#ff83bd', '#ffc4df'], PINKSKY = '#ffd0e6';

// ---------- 1. granny, dog, ball (world units: ground y = 0, granny at x = 0) ----------
const G = { s: 1.06, y: 0, pal: WARM };
const T_WIND = 3.55, T_THROW = 4.2, T_LOOK = 4.75, T_LEAP = 6.35, T_GROW = 6.6;
const hair = (t, k = 1) => ({ a: 0.05 * k * sin(t * 3.1) });
function grannyPose(t) {
  if (t < T_WIND) {
    const wag = sin(t * 5.2) * 0.13 * seg(t, 0.8, 1.4);
    return ['gHold', { ...G, x: 0, ax: 0.44, sy: 1 + 0.012 * sin(t * 5.2), bend: [{ x: 330, y: 235, to: [352, 60], r: 70, a: wag, soft: 0.4 }, { x: 170, y: 130, r: 190, ...hair(t) }] }];
  }
  if (t < T_THROW) {
    const k = ease.out(seg(t, T_WIND, T_WIND + 0.45));
    return ['gWind', { ...G, x: 0, ax: 0.56, rot: lerp(0.12, -0.05, k), sx: 1 + 0.03 * k }];
  }
  if (t < T_LOOK) {
    const k = ease.out(seg(t, T_THROW, T_THROW + 0.18));
    return ['gThrow', { ...G, x: 40, ax: 0.6, rot: lerp(-0.2, 0.05, k), sx: lerp(1.12, 1, k), sy: lerp(0.94, 1, k) }];
  }
  return ['gLook', { ...G, x: 30, ax: 0.52, bend: [{ x: 170, y: 130, r: 180, ...hair(t, 1.6) }] }];
}
const BALLR = 27;
const B1 = [5.05, 1500], B2 = [5.85, 2480]; // the two bounces: time, x
function ballAt(t) {
  if (t < T_THROW + 0.04) {
    const [n, o] = grannyPose(t), p = n === 'gHold' ? [352, 38] : n === 'gWind' ? [28, 150] : [560, 8];
    const [x, y] = spot(n, o, ...p); return { x, y };
  }
  const hand = spot(...grannyPose(T_THROW + 0.04), 560, 8), a = T_THROW + 0.04;
  if (t < B1[0]) { const k = seg(t, a, B1[0]); return { x: lerp(hand[0], B1[1], k), y: lerp(hand[1], -BALLR, k) - 4 * 330 * k * (1 - k) }; }
  if (t < B2[0]) { const k = seg(t, ...[B1[0], B2[0]]); return { x: lerp(B1[1], B2[1], k), y: -BALLR - 4 * 300 * k * (1 - k) }; }
  const k = seg(t, B2[0], 7.7), e = 1 - (1 - k) ** 2; return { x: lerp(B2[1], 3500, k), y: -BALLR - 1050 * e };
}
const RUN = ['run1', 'run2', 'run3', 'run4'], RUNY = { run1: -26, run2: 0, run3: -30, run4: 0 };
function runDog(x, y, t, s, o = {}) { const n = N.cycle(RUN, t, 11); put(n, { x, y: y + RUNY[n] * s, s, ax: 0.55, pal: DOG, ...o }); }
const camera1 = (t) => [keys(t, [[0, 380], [T_THROW, 380, 'line'], [5.2, 1250, 'io'], [6.1, 2450, 'line'], [7.7, 3500, 'out']]), keys(t, [[5.9, -300], [7.7, -1050, 'soft']])];
const leapEnd = () => { const [x, y] = camera1(7.45); return [3290 - x + W / 2, -760 - 60 - y + H / 2]; };
const shadow = (x, w, y = 0) => fill('#ffe4c4', [[x - w, y - 3], [x - w * 0.5, y - 12], [x + w * 0.7, y - 14], [x + w, y], [x + w * 0.35, y + 13], [x - w * 0.6, y + 10]]);

function ground(cam) {
  for (let i = -2; i < 30; i++) { // tufts and slabs, so the run has speed
    const x = i * 330 + rnd(i, 1) * 200, y = 60 + rnd(i, 2) * 250, w = 40 + rnd(i, 3) * 130;
    if (x < cam - 1300 || x > cam + 1300) continue;
    fill(i % 3 ? '#fff0dc' : '#ffe4c4', [[x - w, y], [x - w * 0.2, y - 10 - w * 0.08], [x + w * 1.1, y - 4], [x + w * 0.4, y + 12]]);
    if (i % 2) { const g = '#ffc270'; fill(g, [[x, 6], [x - 26, -30], [x + 4, -12], [x + 8, -56], [x + 20, -10], [x + 44, -28], [x + 30, 6]]); }
  }
}
function scene1(t) {
  const b = ballAt(t);
  const [camX, camY] = camera1(t);
  camera(camX, camY, 1, () => {
    const far = (n, i, h) => put(n, { x: i + camX * 0.62, y: -520, h, pal: ['#ffe4c4', '#ffeed8', '#fff4e6', '#fffaf3'] });
    far('cloudWide', 700, 260); far('cloudTall', 1720, 330); far('cloudThin', -250, 90);
    ground(camX);
    // granny
    if (t < 6) { shadow(0, 230); poses(t, [T_WIND, T_THROW, T_LOOK], grannyPose); } // the old pose fades off the new one
    // dog: runs in from behind her, begs, bows, chases, leaps
    const s = 0.62;
    if (t < 1.15) { const k = ease.out(seg(t, 0, 1.15)); const x = lerp(-900, 640, k); shadow(x, 120); runDog(x, 0, t, s); }
    else if (t < T_WIND) {
      const hop = Math.abs(sin((t - 1.15) * 5.2)), up = 70 * hop; shadow(640, 90 - 25 * hop);
      put('dBeg', { x: 640, y: -up, s: s * 1.08, flip: true, pal: DOG, sy: 1 - 0.1 * (1 - hop) ** 4, sx: 1 + 0.08 * (1 - hop) ** 4, bend: [{ x: 200, y: 60, r: 110, a: 0.25 * sin(t * 10.4) }, { x: 90, y: 400, r: 130, a: 0.2 * sin(t * 15) }] });
    } else if (t < 4.5) { shadow(660, 130); put('dBow', { x: 660, y: 0, s, pal: DOG, sy: 1 + 0.05 * sin(t * 24), bend: [{ x: 110, y: 190, to: [170, 10], r: 130, a: 0.25 * sin(t * 24), soft: 0.6 }] }); }
    else if (t < T_LEAP) { const k = seg(t, 4.5, T_LEAP), x = lerp(660, 2760, 0.35 * k * k + 0.65 * k); shadow(x, 125); runDog(x, 0, t, s); }
    else if (t < 7.45) { // the leap: fast up, hangs
      const k = seg(t, T_LEAP, 7.45), e = 1 - (1 - k) ** 2.2, x = lerp(2780, 3290, k), y = -760 * e;
      shadow(x, 100 * (1 - e)); put('dLeap', { x, y, s, ay: 0.6, pal: DOG, rot: lerp(0.15, -0.12, k), sx: 1, sy: 1 + 0.12 * (1 - k) });
    }
    if (t < T_GROW) { // ball, squashed on the ground
      const hit = Math.max(1 - Math.abs(t - B1[0]) / 0.07, 1 - Math.abs(t - B2[0]) / 0.07, 0);
      if (t > T_THROW + 0.1) shadow(b.x, 34);
      c2().save(); c2().translate(b.x, b.y + BALLR * 0.35 * hit); c2().scale(1 + 0.35 * hit, 1 - 0.35 * hit); ball(0, 0, BALLR, t * 5); c2().restore();
    }
  });
  if (t >= T_GROW) { // from here the ball belongs to the screen, not the ground
    const [bx, by, r] = bigBall(t); ball(bx, by, r, T_GROW * 5 + (t - T_GROW) * 1.2 * (1 - seg(t, 7, 9)));
  }
}
const c2 = () => N.c;
function ball(x, y, r, spin) {
  disc(LIME, x, y, r);
  clip((c) => c.arc(x, y, r, 0, TAU), () => {
    seam(x, y, r, spin, '#f4ffd0');
    shade(x, y, r);
  });
}
function seam(x, y, r, spin, col, al = 1) {
  const c = N.c; c.save(); c.globalAlpha *= al; c.translate(x, y); c.rotate(spin); c.strokeStyle = col; c.lineWidth = r * 0.13;
  for (const s of [-1, 1]) { c.beginPath(); c.arc(s * r * 1.25, 0, r * 0.85, 0, TAU); c.stroke(); } c.restore();
}
// flat shade: one crescent, the same on the ball and the planet
function shade(x, y, r) { const c = N.c; c.save(); c.globalAlpha *= 0.2; c.fillStyle = '#10206e'; c.beginPath(); c.arc(x, y, r * 1.02, 0, TAU); c.arc(x - r * 0.24, y - r * 0.2, r * 1.0, 0, TAU, true); c.fill(); c.restore(); }

// ---------- 2. the ball is a planet ----------
const R = 400, T_ZOOM = 13.4, T_SEA = 18.2;
function bigBall(t) {
  const [camX, camY] = camera1(t), b = ballAt(t), k = ease.io(seg(t, T_GROW, 9));
  return [lerp(b.x - camX + W / 2, W / 2, k), lerp(b.y - camY + H / 2, H / 2, k), Math.exp(lerp(Math.log(BALLR), Math.log(R), k))];
}
const LANDS = [
  { at: [-35, 28], pts: [[-62, 38], [-50, 58], [-28, 62], [-22, 48], [-6, 52], [-2, 34], [-16, 26], [-14, 12], [-30, 2], [-36, 14], [-52, 12], [-46, 26]], hi: [[-52, 40], [-34, 54], [-24, 40], [-32, 24], [-42, 30]] },
  { at: [-18, -30], pts: [[-34, -8], [-14, -12], [4, -22], [-4, -38], [-12, -58], [-22, -44], [-36, -34], [-30, -20]], hi: [[-26, -14], [-10, -20], [-14, -38], [-24, -28]] },
  { at: [48, 22], pts: [[24, 40], [40, 56], [66, 50], [84, 34], [70, 24], [76, 6], [58, -6], [48, 10], [34, 8], [38, 24]], hi: [[36, 38], [54, 46], [66, 30], [52, 16], [46, 28]] },
  { at: [62, -36], pts: [[44, -26], [62, -20], [82, -32], [74, -50], [54, -52]], hi: [[54, -30], [68, -28], [68, -42]] },
  { at: [-105, 10], pts: [[-124, 30], [-100, 44], [-84, 26], [-92, 4], [-82, -18], [-104, -30], [-122, -8]], hi: [[-114, 24], [-98, 30], [-100, 2], [-112, 4]] },
  { at: [140, 6], pts: [[116, 24], [144, 44], [168, 18], [158, -14], [134, -28], [120, -6]], hi: [[130, 20], [148, 26], [146, -6], [132, 0]] },
  { at: [-178, -16], pts: [[-196, 4], [-172, 18], [-156, -10], [-170, -42], [-192, -30]], hi: [[-184, 0], [-170, 2], [-176, -24]] },
];
// coast: break every edge into small steps, always the same way
const coast = (pts, seed, amp = 4.5) => pts.flatMap(([x, y], i) => { const [u, v] = pts[(i + 1) % pts.length], L = Math.hypot(u - x, v - y) || 1; return [[x, y], ...[0.3, 0.62].map((k, j) => { const d = (rnd(seed, i, j) - 0.5) * 2 * Math.min(amp, L * 0.3); return [lerp(x, u, k) + (-(v - y) / L) * d, lerp(y, v, k) + ((u - x) / L) * d]; })]; });
LANDS.forEach((L, i) => { L.coast = coast(L.pts, i); L.hi = coast(L.hi, i + 20, 3); });
const PEAKS = [[-44, 34], [-36, 44], [-28, 34], [-18, -24], [-8, -34], [46, 38], [58, 34], [64, 14], [64, -38], [-104, 22], [-104, -8], [144, 8]];
const ISLES = [[8, 8], [14, 12], [10, -2], [-60, -16], [-54, -22], [28, -44], [100, -4], [106, 4], [-70, 56], [12, 66]];
const spinAt = (t) => -66 + 12 * (Math.min(t, 13.4) - 9) + 4 * Math.max(0, t - 13.4);
function planet(t, x, y, r) {
  const gl = globe(x, y, r, -spinAt(t) - 30, 14);
  disc(SEA[2], x, y, r);
  clip((c) => c.arc(x, y, r, 0, TAU), () => {
    // pale swells on the water
    if (t > 9.6) for (let i = 0; i < 34; i++) { const p = gl.at(i * 37.3, -60 + rnd(i, 9) * 125); if (p.z > 0.15) { const w = r * 0.06 * p.z * seg(t, 9.6, 10.4); fill(SEA[3], [[p.x - w, p.y], [p.x, p.y - w * 0.22], [p.x + w, p.y + w * 0.05], [p.x, p.y + w * 0.1]]); } }
    // the lime ball is redrawn, step by step, into land: every region on its own clock
    LANDS.forEach((L, i) => {
      const n = 8, grown = (s) => () => {
        const k = 1 + 2.1 * (1 - s / (n - 1)) ** 1.3, jag = s < n - 1 ? 9 * (1 - s / n) : 0;
        const P = (s === n - 1 ? L.coast : s === n - 2 ? L.coast : L.pts).map(([a, b], j) => [L.at[0] + (a - L.at[0]) * k + (rnd(i, s, j) - 0.5) * jag, clamp(L.at[1] + (b - L.at[1]) * k + (rnd(j, s, i) - 0.5) * jag, -88, 88)]);
        gl.land(LIME, P); if (s >= n - 3) gl.land(s === n - 1 ? LIME3 : mix(LIME, LIME3, 0.5), L.hi);
      };
      const st = Array.from({ length: n }, (_, s) => grown(s));
      relay(t, 8.35 + (i * 0.37) % 0.6, 0.24, st, 0.34);
    });
    ISLES.forEach(([a, b], i) => { const k = ease.back(seg(t, 9.9 + i * 0.06, 10.4 + i * 0.06)), w = (2.5 + 3 * rnd(i, 1)) * k; if (k > 0) gl.land(LIME, [[a - w, b], [a - w * 0.2, b + w * 0.9], [a + w, b + w * 0.3], [a + w * 0.5, b - w * 0.7]]); });
    PEAKS.forEach(([a, b], i) => { const p = gl.at(a, b), k = ease.back(seg(t, 10.0 + i * 0.05, 10.5 + i * 0.05)); if (p.z < 0.12 || k <= 0) return; const w = r * 0.045 * k * p.z, h = r * 0.075 * k; fill(LIME2, [[p.x - w, p.y], [p.x, p.y - h], [p.x + w, p.y]]); fill('#ffffff', [[p.x - w * 0.36, p.y - h * 0.64], [p.x, p.y - h], [p.x + w * 0.36, p.y - h * 0.64], [p.x, p.y - h * 0.5]]); });
    const cover = 1 - seg(t, 8.0, 8.5); if (cover > 0) { const c = N.c; c.save(); c.globalAlpha *= cover; disc(LIME, x, y, r); c.restore(); }
    seam(x, y, r, T_GROW * 5 + (7 - T_GROW) * 1.2 + 1.2, '#f4ffd0', 1 - seg(t, 8.2, 8.9));
    shade(x, y, r);
  });
  return gl;
}
function curtain(t) { // night comes down like a stage curtain, embroidered hem and all
  const k = ease.io(seg(t, 7.35, 9.0)); if (k <= 0) return;
  const y = lerp(-170, H + 230, k), c = N.c, n = 11, w = (W + 240) / n;
  const hem = (col, dy, amp) => { c.fillStyle = col; c.beginPath(); c.moveTo(-200, -60); c.lineTo(-120, y + dy); for (let i = 0; i < n; i++) { const x = -120 + i * w, lift = 26 * sin(i * 0.9 + t * 4) * (1 - k * 0.5); c.bezierCurveTo(x + w * 0.1, y + dy + amp + lift, x + w * 0.9, y + dy + amp + lift, x + w, y + dy); } c.lineTo(W + 200, -60); c.closePath(); c.fill(); };
  hem(NIGHT, 0, 90); hem(NIGHT2, -30, 78); hem(NIGHT, -56, 78);
  for (let i = 0; i < n * 2; i++) { const x = -120 + (i + 0.5) * w / 2, yy = y - 60 + (i % 2 ? -8 : 0), q = i % 2 ? 20 : 30; fill(NIGHT2, [[x, yy - q], [x + q * 0.5, yy], [x, yy + q * 0.7], [x - q * 0.5, yy]]); }
  hem(NIGHT2, -118, 40); hem(NIGHT, -132, 40);
  clip((q) => q.rect(0, 0, W, y - 170), () => stars(1));
}
function stars(al, z = 1, ox = 0, oy = 0) {
  const c = N.c; c.save(); c.globalAlpha *= al;
  for (let i = 0; i < 90; i++) { const x = W / 2 + ((rnd(i, 4) - 0.5) * W * 1.1 - ox) * z, y = H / 2 + ((rnd(i, 5) - 0.5) * H * 1.1 - oy) * z, r = 2 + rnd(i, 6) * 6; if (x < -9 || x > W + 9) continue; fill(STAR, [[x, y - r], [x + r * 0.25, y - r * 0.25], [x + r, y], [x + r * 0.25, y + r * 0.25], [x, y + r], [x - r * 0.25, y + r * 0.25], [x - r, y], [x - r * 0.25, y - r * 0.25]]); }
  c.restore();
}
const TH = 0.42, SHIPS = 0.056, ZMAX = 1.3 / 0.056; // the ship's place on the rim (radians from the top), its size, the zoom
const shipOnRim = (t) => ({ x: sin(TH) * R, y: -cos(TH) * R, rot: TH + 0.03 * sin(t * 2.2), s: SHIPS, ax: 0.5, ay: 0.9, pal: WARM });
const AIM = [1080, 560]; // the point of the ship the camera looks at
const CAP = { px: 1165, py: 652, s: 0.5 }; // where the captain stands, in the ship's own pixels
function captain(shipOpts, t, name = 'cLook', extra = {}) {
  const [x, y] = spot('ship', shipOpts, CAP.px, CAP.py), S = shipOpts.s;
  put(name, { x, y, rot: shipOpts.rot, s: CAP.s * S, ax: 0.32, pal: WARM, ...extra });
}
function scene2(t) {
  const z = zoomKeys(t, [[T_ZOOM, 1], [T_SEA + 0.35, ZMAX, 'soft']]), k = (1 - 1 / z) / (1 - 1 / ZMAX), so = shipOnRim(t);
  const [px, py] = spot('ship', { ...so, rot: TH }, ...AIM);
  if (t > 9.0) { paint(mix(NIGHT, SKY, ease.soft(seg(t, 15.6, 17.6)))); stars(1 - seg(t, 14.6, 16.4), 1 + (z - 1) * 0.08, px * k * 0.4, py * k * 0.4); }
  else curtain(t);
  const grow = t < 9 ? bigBall(t) : [W / 2, H / 2, R], show = seg(t, 9.9, 10.6);
  const rot = -TH * ease.soft(seg(t, T_ZOOM + 0.4, T_SEA - 0.8));
  // the lost dog drifts round the planet: behind it first, then in front
  const a = keys(t, [[7.45, -1.05], [14.6, 4.1, 'line']]), orbit = 640, join = ease.soft(seg(t, 7.45, 8.7));
  const dog = () => { const [lx, ly] = leapEnd(), x = lerp(lx, W / 2 + orbit * 1.12 * cos(a), join), y = lerp(ly, H / 2 + orbit * 0.6 * sin(a), join), far = (0.5 - 0.5 * sin(a)) * join; if (z > 1.6) return; put('dFloat', { x: W / 2 + (x - W / 2) * z, y: H / 2 + (y - H / 2) * z, s: lerp(0.62, 0.3, far) * z, ay: 0.5, rot: (t - 7.45) * 0.55 - 0.35, pal: DOG, bend: [{ x: 330, y: 280, to: [430, 350], r: 60, a: 0.5 * sin(t * 13) }, { x: 180, y: 300, to: [190, 415], r: 80, a: 0.4 * sin(t * 13 + 2) }, { x: 230, y: 90, r: 110, a: 0.2 * sin(t * 4) }] }); };
  const inFront = t < 9.2 || sin(a) > 0;
  if (t >= 7.45 && !inFront) dog();
  camera(px * k, py * k, z, () => {
    const c = N.c, x = grow[0] - W / 2, y = grow[1] - H / 2, r = grow[2];
    if (show > 0) { // boats on the rim stand behind the edge of the sea, so the hulls sit in the water
      captain({ ...so, s: so.s * ease.back(show) }, t); put('ship', { ...so, s: so.s * ease.back(show) });
      [['steamer', -0.62 - (t - 10) * 0.012, 0.12], ['sailer', -1.75, 0.11], ['fisher', 1.55 + (t - 10) * 0.014, 0.11]].forEach(([n, th, s], i) => put(n, { x: sin(th) * R, y: -cos(th) * R, rot: th + 0.05 * sin(t * 2.5 + i), s: s * ease.back(seg(t, 10 + i * 0.12, 10.6 + i * 0.12)), ay: 0.93, pal: WARM }));
    }
    const gl = t < 8 ? null : planet(t, x, y, r);
    if (!gl) return;
    // boats seen on the water in front
    [['tug', 16, -12, 0.13], ['steamer', 24, -34, 0.115], ['sailer', 8, 34, 0.12], ['fisher', -62, -2, 0.12], ['tug', -70, -38, 0.11]].forEach(([n, lon, lat, s], i) => {
      const p = gl.at(lon + (t - 10) * 1.5 * (i % 2 ? -1 : 1), lat), k2 = ease.back(seg(t, 10.2 + i * 0.15, 10.8 + i * 0.15)); if (p.z < 0.25 || k2 <= 0) return;
      const w = 46 * k2 * p.z; fill(SEA[3], [[p.x - w, p.y + 1], [p.x, p.y - 7], [p.x + w, p.y + 1], [p.x, p.y + 9]]); put(n, { x: p.x, y: p.y + 2, s: s * k2 * (0.6 + 0.4 * p.z), rot: 0.5 * (p.x / R) + 0.06 * sin(t * 3 + i * 2), pal: WARM });
    });
    // clouds ride above the surface: a flat shadow on the sea, the cloud higher up and faster
    [['cloudWide', -100, 40, 0.27], ['cloudRound', -44, 6, 0.27], ['cloudThin', -10, -44, 0.3], ['cloudTall', 40, 44, 0.25], ['cloudThin', -140, -12, 0.28], ['cloudWide', 120, -24, 0.25], ['cloudDog', -78, -26, 0.25]].forEach(([n, lon, lat, s], i) => {
      const L = lon + t * (4 + i), p = gl.at(L, lat, 1.12), q = gl.at(L, lat, 1.0), k2 = ease.back(seg(t, 10.3 + i * 0.13, 11 + i * 0.13)) * (1 - seg(z, 7, 13)); if (p.z < 0.05 || k2 <= 0) return;
      const sq = 0.45 + 0.55 * p.z, o = { s: s * k2, sx: sq, rot: 0.35 * (p.x / R), ay: 0.6 };
      if (q.z > 0.3) { c.save(); c.globalAlpha *= 0.35; put(n, { ...o, x: q.x + 12, y: q.y + 20, pal: ['#1a3fd6', '#1a3fd6'] }); c.restore(); }
      put(n, { ...o, x: p.x, y: p.y, pal: CLOUD });
    });
  }, rot);
  if (t >= 7.45 && inFront) dog();
}

function rush(t) { // clouds pass the camera on the way down; the last one covers the change of scene
  [[15.5, 'cloudTall', -1.8, 0.4], [16.1, 'cloudRound', 1.2, -0.25], [16.7, 'cloudThin', -0.4, -0.95], [17.45, 'cloudWide', -0.05, 0.1, 18.72]].forEach(([t0, n, dx, dy, hold]) => {
    const u = seg(hold ? Math.min(t, hold) : t, t0, t0 + 1.5), drop = hold ? 3400 * ease.in(seg(t, hold + 0.04, hold + 0.62)) : 0; if (u <= 0 || u >= 1) return; const s = 0.1 * Math.exp(u * 5.4); put(n, { x: W / 2 + dx * 190 * s, y: H / 2 + dy * 190 * s + drop, s, ay: 0.6, pal: CLOUD });
  });
}

// ---------- 3 and 4. the sea and the harbour: one long pan ----------
const swell = (y, amp, len, off, col, x0 = -20, x1 = W + 20) => { const P = [[x0, H + 20]]; for (let x = x0; x <= x1; x += 12) P.push([x, y - amp * (1 - Math.abs(sin(((x + off) / len) * Math.PI)) ** 0.65)]); P.push([x1, H + 20]); fill(col, P); };
const HARB = 4300, QUAY = 846, T_PAN = 22.2, T_DOCK = 27.2;
const T_LAND = 28.9, T_BURST = 31.3, T_DIVE = 33.9;
const camAt = (t) => keys(t, [[T_PAN, 0], [T_DOCK, HARB, 'soft']]);
function scene3(t) {
  const cam = camAt(t), z = zoomKeys(t, [[T_DIVE, 1], [36.4, 46, 'in']]), u = ease.soft(seg(cam, 900, 3000));
  const sea = mixAll(SEA, ['#8a1258', '#d62f86', '#ff6fb2', '#ffa9d1'], u);
  paint(mix(SKY, PINKSKY, u));
  const carO = carAt(t), eye = spot('car', { ...carO, bend: null }, 1222, 568), k = (1 - 1 / z) / (1 - 1 / 46);
  const cx = lerp(W / 2, eye[0], z > 1 ? k : 0), cy = lerp(H / 2, eye[1], z > 1 ? k : 0);
  camera(cx, cy, z, () => {
    const X = (wx, par = 1) => W / 2 + (wx - cam) * par;
    // sky
    const sk = mixAll(CLOUD, ['#ffb3d6', '#ffc9e2', '#ffe0ef', '#fff2f8'], u);
    put('cloudWide', { x: X(-1500, 0.25) - (t - 18) * 10 + 330, y: 170, h: 150, pal: sk }); put('cloudTall', { x: X(2600, 0.3) + 200, y: 420, h: 300, pal: sk }); put('cloudThin', { x: X(1500, 0.3) + 190, y: 130, h: 80, pal: sk });
    if (t < 23) put('cloudDog', { x: lerp(-300, 2200, seg(t, 19.3, 23)), y: 200 - 34 * Math.abs(sin(t * 5)), h: 170, pal: ['#ffd21a', '#ffe98a', '#fff6c8', '#ffffff'], rot: 0.08 * sin(t * 10) });
    gulls(t, X);
    // far water and passing boats
    if (cam < 3300) {
      swell(700, 14, 190, t * 20 + cam * 0.4, sea[3]); const by = (i) => 8 * sin(t * 2 + i);
      put('steamer', { x: X(1500, 0.6) - (t - 20) * 30, y: 748 + by(0), h: 250, pal: mixAll(WARM, PINK, u), rot: 0.04 * sin(t * 2) });
      put('sailer', { x: X(-1100, 0.55) + 200, y: 724 + by(2), h: 160, pal: mixAll(WARM, PINK, u) });
      swell(748, 20, 260, t * 34 + cam * 0.6, sea[2]);
      put('tug', { x: X(2050, 0.85) + (t - 20) * 40, y: 850 + by(1), h: 330, pal: mixAll(WARM, PINK, u), rot: 0.05 * sin(t * 2.3 + 1) });
    }
    // the city
    if (cam > 900) city(t, X, sea);
    // the ship and its captain
    if (cam < 2600) {
      const s = SHIPS * ZMAX, base = { s, rot: 0.028 * sin(t * 1.7), ax: 0.5, ay: 0.9, x: 0, y: 0, pal: WARM }, o0 = spot('ship', { ...base, rot: 0 }, ...AIM);
      const so = { ...base, x: X(0) - o0[0], y: H / 2 - o0[1] + 14 * sin(t * 1.7 + 0.8) };
      const point = t > 21.35, kk = ease.back(seg(t, 21.35, 21.65)), scan = keys(t, [[18.5, 0], [19.4, 0.1], [20.4, -0.22], [21.3, -0.05]]);
      const beard = { x: 230, y: 190, to: [20, 160], r: 120, a: 0.1 * sin(t * 4), soft: 0.8 };
      if (point) captain(so, t, 'cPoint', { sy: lerp(0.9, 1, kk), sx: lerp(1.08, 1, kk), bend: [beard] });
      else captain(so, t, 'cLook', { bend: [{ x: 300, y: 330, to: [560, 110], r: 330, a: scan, soft: 0.5 }, beard] });
      put('ship', so);
    }
    const edge = X(3080); if (edge > -20) { swell(925, 28, 330, t * 60 + cam, sea[1], -20, Math.min(W + 20, edge)); swell(1000, 34, 430, t * 90 + cam * 1.25 + 120, sea[0], -20, Math.min(W + 20, edge)); }
    if (cam > 900) quay(t, X, z);
  });
  const w = seg(z, 26, 44); if (w > 0) { N.c.save(); N.c.globalAlpha = w; paint('#ffffff'); N.c.restore(); }
}
function gulls(t, X) { const F3 = ['gull1', 'gull2', 'gull3', 'gull2'], pal = mixAll(WARM, PINK, ease.soft(seg(camAt(t), 900, 3000))); [[900, 190, 0.26, 0.5, 90], [2300, 330, 0.34, 0.7, 60], [5200, 160, 0.24, 0.6, 120], [6300, 280, 0.3, 0.9, 150]].forEach(([x, y, s, par, v], i) => put(N.cycle(F3, t + i / 9, 9), { x: X(x, par) - (t - 22) * v, y: y + 22 * sin(t * 2.6 + i), s, ay: 0.4, pal })); }
function city(t, X, sea) {
  const s = 1.36, x = X(HARB, 0.86) - 60, hy = QUAY + 40; // the stone quay in the picture lands on ours
  clip((c) => { const L = x - 1137; c.moveTo(L + 10, H); c.lineTo(L, 700); c.lineTo(L + 60, 560); c.lineTo(L + 40, 430); c.lineTo(L + 130, 330); c.lineTo(L + 190, -400); c.lineTo(x + 1200, -400); c.lineTo(x + 1200, H + 200); c.closePath(); },
    () => put('harbour', { x, y: hy, s, ay: 0.853, pal: ['#cf62a2', '#de7cb4', '#eb96c6', '#f5add3', '#ffc0dd', PINKSKY] }));
  put('pier', { x: X(1830), y: 292, s: 0.9, ax: 0, ay: 0, pal: PINK });
}
function walker(X, t, wx, v, s, pal, y, ph, jump = 0) {
  const i = Math.floor(t * 7.5 + ph) % 4, x = wx - (t - 26) * v; put(['walk1', 'walk2', 'walk3', 'walk4'][i], { x: X(x), y: y - jump - (i % 2 ? 10 : 0) * s, s, pal, rot: jump ? 0.1 : 0 });
}
const GX = 4270, CR = 0.36; // where the crate lands, its size
function cratePos(t) { return keys(t, [[27.3, 640], [T_LAND, QUAY + 62, 'in']]); }
function carAt(t) {
  const X = W / 2 + GX - camAt(t), k = seg(t, T_BURST, T_BURST + 0.62), up = 4 * 210 * k * (1 - k), on = t > T_BURST + 0.62;
  const land = Math.max(0, 1 - Math.abs(t - T_BURST - 0.66) / 0.1) + 0.6 * Math.max(0, 1 - Math.abs(t - T_BURST - 0.95) / 0.12);
  const rev = on ? sin(t * 42) * 0.012 : 0, roll = keys(t, [[32.4, 0], [32.7, -46, 'soft'], [34.3, 250, 'io']]);
  return { x: X + roll, y: QUAY + 66 - up, s: 0.54 * ease.back(clamp(k * 2.4 + 0.25)), sx: 1 + 0.1 * land - 0.1 * (k > 0 && k < 1 ? sin(k * Math.PI) : 0), sy: 1 - 0.16 * land + 0.16 * (k > 0 && k < 1 ? sin(k * Math.PI) : 0) + rev, rot: keys(t, [[32.4, 0], [32.7, 0.03], [33, -0.07, 'out'], [34.1, 0]]) - 0.1 * sin(k * Math.PI), pal: DOG, bend: [{ x: 640, y: 330, to: [330, 170], r: 130, a: 0.16 * sin(t * 15), soft: 0.7 }, { x: 820, y: 190, to: [760, 10], r: 90, a: 0.2 * sin(t * 13), soft: 0.6 }] };
}
function quay(t, X, z) {
  const x0 = X(3060), top = QUAY; if (x0 > W + 80) return;
  fill(PINK[2], [[x0, top], [W + 40, top - 4], [W + 40, H + 40], [x0 + 30, H + 40], [x0 + 12, 960]]);
  fill(PINK[3], [[x0 - 14, top - 10], [W + 40, top - 14], [W + 40, top + 14], [x0 - 4, top + 20]]);
  for (let i = 0; i < 9; i++) { const x = X(3160 + i * 330 + rnd(i, 7) * 120), y = 890 + rnd(i, 8) * 130, w = 90 + rnd(i, 9) * 90; fill(i % 2 ? '#c9287d' : '#ee4f9d', [[x - w, y], [x - w * 0.3, y - 20], [x + w, y - 10], [x + w * 0.6, y + 22], [x - w * 0.5, y + 26]]); }
  put('stackCrates', { x: X(3150), y: top + 18, s: 1.02, pal: PINK }); put('stackSacks', { x: X(3560), y: top + 24, s: 0.62, pal: PINK }); put('stackBarrels', { x: X(5130), y: top + 30, s: 0.74, pal: PINK });
  const jolt = t > T_BURST ? 60 * Math.max(0, sin(seg(t, T_BURST + 0.05, T_BURST + 0.5) * Math.PI)) : 0;
  walker(X, t, 4700, 120, 0.56, PINK, top + 30, 0, jolt); walker(X, t, 5600, 175, 0.6, PINK, top + 36, 2, jolt);
  // the crane: cable, hook and crate move together until the crate touches down
  const co = { x: X(GX) + 540, y: top + 26, s: 0.74, ax: 0.78, pal: ['#3a0628', '#560b3a', '#7d1052', '#a01566', '#d62f86'], rot: t < T_LAND ? 0.008 * sin(t * 3) : 0.02 * Math.exp(-(t - T_LAND) * 3) * sin(t * 30) };
  put('crane', co);
  const tip = spot('crane', co, 14, 130), cy = cratePos(t), hh = 1066 * CR, landed = t >= T_LAND, sw = landed ? 0 : 0.05 * sin(t * 2.4) * (1 - seg(t, 28.2, T_LAND)), cxs = X(GX) + (landed ? 0 : Math.sin(sw) * 300);
  const hook = landed ? keys(t, [[T_LAND + 0.2, cy - hh - 40], [T_LAND + 1.4, 300, 'soft']]) : cy - hh - 40, hx = landed ? lerp(X(GX), tip[0], seg(t, T_LAND + 0.2, T_LAND + 1)) : cxs;
  const c = N.c; c.strokeStyle = '#4a0a33'; c.lineWidth = 7; c.beginPath(); c.moveTo(tip[0], tip[1]); c.lineTo(hx, hook); c.stroke();
  fill('#4a0a33', [[hx - 20, hook - 14], [hx + 20, hook - 14], [hx + 12, hook + 16], [hx - 4, hook + 30], [hx - 14, hook + 12]]);
  if (!landed) { c.lineWidth = 5; c.beginPath(); c.moveTo(cxs - hh * 0.42, cy - hh); c.lineTo(hx, hook); c.lineTo(cxs + hh * 0.42, cy - hh); c.stroke(); }
  const CRATE = ['#7d0f0a', '#c4350a', '#f26a0f', '#ff9a2e', '#ffd08a'];
  if (t < T_BURST) {
    const hit = Math.max(0, 1 - Math.abs(t - T_LAND - 0.05) / 0.1), q = [[29.6, 0.3], [30.2, 0.36], [30.75, 0.55]].reduce((m, [a, d]) => m + (t > a && t < a + d ? sin(seg(t, a, a + d) * Math.PI) : 0), 0);
    const puff = keys(t, [[30.75, 0], [31.15, 1], [T_BURST, 0.4]]);
    put('crate', { x: cxs + 9 * q * sin(t * 62), y: cy - 26 * q * Math.abs(sin(t * 24)), s: CR, rot: sw + 0.06 * q * sin(t * 48), sx: 1 + 0.16 * hit + 0.1 * puff, sy: 1 - 0.18 * hit - 0.08 * puff, pal: CRATE });
    if (landed && t < T_LAND + 0.55) dust(cxs, cy, seg(t, T_LAND, T_LAND + 0.55), 7, '#ffe0ef');
  } else {
    const d = t - T_BURST, y = QUAY + 62;
    if (d < 0.75) dust(X(GX), y - 120, seg(d, 0, 0.75), 13, '#fff3a6', 1.5);
    // the crate comes apart along its own beams
    [[0, 0, 1074, 230, -0.2, -1500, 7], [0, 840, 1074, 1066, 0.15, -260, -3], [0, 180, 200, 880, -1100, -900, -8], [880, 180, 1074, 880, 1200, -880, 9], [200, 230, 540, 840, -640, -1250, -6], [540, 230, 880, 840, 700, -1180, 5]].forEach(([a, b, e, f, vx, vy, w]) => {
      const mx = (a + e) / 2, my = (b + f) / 2, x = X(GX) + (mx - 537) * CR + vx * d, yy = y + (my - 1066) * CR + vy * d + 1900 * d * d; if (yy > H + 300) return;
      put('crate', { x, y: yy, s: CR, ax: mx / 1074, ay: my / 1066, rot: w * d, pal: CRATE, part: (q) => { q.beginPath(); q.rect(a, b, e - a, f - b); q.clip(); } });
    });
    const car = carAt(t); if (d > 0.62) fill('#a01566', [[car.x - 350, car.y - 4], [car.x - 180, car.y - 24], [car.x + 330, car.y - 22], [car.x + 370, car.y], [car.x + 200, car.y + 18], [car.x - 260, car.y + 16]]);
    put('car', car);
    if (t > 32.8) for (let i = 0; i < 6; i++) { const u = (t * 2.2 + i / 6) % 1, s = 16 + 60 * u; fill(i % 2 ? '#ffe0ef' : '#ffc4df', [[car.x - 340 - 240 * u, car.y - 20 - 90 * u * rnd(i, 3) - s], [car.x - 340 - 240 * u + s, car.y - 30 - 60 * u], [car.x - 340 - 240 * u, car.y - 12], [car.x - 340 - 240 * u - s, car.y - 26 - 40 * u]]); }
  }
}
function dust(x, y, k, n, col, big = 1) { for (let i = 0; i < n; i++) { const a = Math.PI * (1 + i / (n - 1)), r = (150 + 260 * ease.out(k)) * big * (0.8 + 0.4 * rnd(i, 2)), w = 0.07, r2 = r + 110 * big * (1 - k); if (k >= 1) return; const p = (q, b) => [x + q * cos(b), y + q * sin(b) * 0.7]; fill(col, [p(r, a - w * (1 - k)), p(r2, a), p(r, a + w * (1 - k))]); } }

// ---------- 5. white page again: the ball comes home, dog behind it ----------
function scene5(t) { // t from 0
  const y = 790, bx = lerp(-60, 2300, t / 1.9), by = y - BALLR * 1.4 - 260 * Math.abs(cos((t / 1.9) * Math.PI * 2.5));
  shadow(bx, 44, y); ball(bx, by, BALLR * 1.4, t * 8);
  const dx = lerp(-260, 2300, (t - 0.45) / 1.75); shadow(dx, 150, y); runDog(dx, y, t, 0.8);
}

FILM({ size: [W, H], fps: 30, duration: 38.6, scenes: [
  { from: 0, to: 9, draw: (t) => scene1(t) },
  { from: 7.35, to: T_SEA + 0.52, draw: (t, k, T) => scene2(T) },
  { from: T_SEA + 0.52, to: 36.45, draw: (t, k, T) => scene3(T) },
  { from: 15.5, to: 19.35, draw: (t, k, T) => rush(T) },
  { from: 36.45, to: 39, draw: (t) => scene5(t - 0.15) },
] });
