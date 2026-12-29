/* Nosepilot film engine: flat vector drawings on a 2D canvas, every frame a pure function of time.
   A film page loads art.js (from trace_art.py), this file, then film.js, which calls FILM({size, duration, scenes}).
   Nothing here keeps state between frames, so any frame can be drawn alone (render.mjs relies on that). */
(() => {
  const TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  /* seg: progress 0..1 of t between a and b */
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const ease = {
    line: (k) => k,
    in: (k) => k * k * k,
    out: (k) => 1 - (1 - k) ** 3,
    io: (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2),
    soft: (k) => k * k * (3 - 2 * k),
    back: (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
  };
  /* keys: value at t from [[time, value, easeName], ...]; the ease belongs to the move that ends at that key */
  const keys = (t, ks) => {
    if (t <= ks[0][0]) return ks[0][1];
    for (let i = 1; i < ks.length; i++) {
      const [t1, v1, e] = ks[i], [t0, v0] = ks[i - 1];
      if (t <= t1) return lerp(v0, v1, ease[e || 'soft'](seg(t, t0, t1)));
    }
    return ks[ks.length - 1][1];
  };
  /* zoomKeys: like keys, for scale. Steps are even ratios, so a 1000x zoom has a steady speed */
  const zoomKeys = (t, ks) => Math.exp(keys(t, ks.map(([a, v, e]) => [a, Math.log(v), e])));
  /* on: hold time to steps, for pose swaps and hand-drawn wobble (12 = new drawing 12 times a second) */
  const on = (t, fps = 12) => Math.floor(t * fps + 1e-6) / fps;
  /* cycle: the drawing of a loop at time t, fps drawings a second; safe for negative t */
  const cycle = (names, t, fps = 10) => { const i = Math.floor(t * fps + 1e-6) % names.length; return names[i < 0 ? i + names.length : i]; };
  /* rnd: fixed pseudo-random number 0..1 for any seeds */
  const rnd = (...s) => { let h = 2166136261; for (const v of s) { h ^= Math.round(v * 1000) | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; } return ((Math.imul(h, 1540483477) ^ (h >>> 15)) >>> 0) / 4294967296; };
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0')).join(''); };
  const mixAll = (p, q, k) => (k <= 0 ? p : k >= 1 ? q : p.map((c, i) => mix(c, q[i], k)));
  /* ramp: n colours spread over a list of any length, dark to light */
  const ramp = (pal, n) => (pal.length === n ? pal : Array.from({ length: n }, (_, i) => { const x = (i / (n - 1)) * (pal.length - 1), j = Math.min(pal.length - 2, Math.floor(x)); return mix(pal[j], pal[j + 1], x - j); }));

  let c; // the 2D context
  const cache = new Map();
  const pathOf = (subs) => {
    const p = new Path2D();
    for (const s of subs) { p.moveTo(s[0], s[1]); for (let i = 2; i < s.length; i += 6) p.bezierCurveTo(s[i], s[i + 1], s[i + 2], s[i + 3], s[i + 4], s[i + 5]); p.closePath(); }
    return p;
  };
  const still = (name) => { if (!cache.has(name)) cache.set(name, art(name).layers.map(pathOf)); return cache.get(name); };
  const art = (name) => { const a = window.ART[name]; if (!a) throw new Error(`no drawing called "${name}" in art.js`); return a; };

  /* bend: soft joints. Each {x, y, r, a, dx, dy, to:[x,y]} turns the points near a pivot by angle a.
     x, y: pivot in the drawing's own pixels. to: the far end of the limb; the turn grows from 0 at the pivot to full
     at that end. r: half width of the limb. Without "to", everything within r of the pivot turns, fading to the edge. */
  const bendPoint = (x, y, joints) => {
    for (const j of joints) {
      let w;
      if (j.to) {
        const lx = j.to[0] - j.x, ly = j.to[1] - j.y, L = lx * lx + ly * ly;
        const u = ((x - j.x) * lx + (y - j.y) * ly) / L;
        const off = Math.abs((x - j.x) * ly - (y - j.y) * lx) / Math.sqrt(L) / j.r;
        w = ease.soft(clamp(u / (j.soft || 0.5))) * ease.soft(clamp((1.35 - off) / 0.35));
      } else w = ease.soft(clamp((1 - Math.hypot(x - j.x, y - j.y) / j.r) * 2));
      if (w <= 0) continue;
      const a = (j.a || 0) * w, s = Math.sin(a), k = Math.cos(a), px = x - j.x, py = y - j.y;
      x = j.x + px * k - py * s + (j.dx || 0) * w; y = j.y + px * s + py * k + (j.dy || 0) * w;
    }
    return [x, y];
  };
  const bent = (name, joints) => art(name).layers.map((subs) => pathOf(subs.map((s) => {
    const o = new Array(s.length);
    for (let i = 0; i < s.length; i += 2) { const p = bendPoint(s[i], s[i + 1], joints); o[i] = p[0]; o[i + 1] = p[1]; }
    return o;
  })));

  /* group: draw several things, then fade them as one. Without it, each tone of a drawing fades alone and the dark ones show through.
     Inside the callback, use N.c for the context (it is a separate layer), not a copy taken earlier. */
  const spare = []; let deep = 0;
  const layer = (al, draw) => {
    const out = c, cv = spare[deep] || (spare[deep] = document.createElement('canvas'));
    if (cv.width !== out.canvas.width || cv.height !== out.canvas.height) { cv.width = out.canvas.width; cv.height = out.canvas.height; }
    const x = cv.getContext('2d'); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(out.getTransform());
    c = N.c = x; deep++;
    try { draw(); } finally { deep--; c = N.c = out; x.restore(); }
    out.save(); out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha *= al; out.drawImage(cv, 0, 0); out.restore();
  };
  const group = (al, draw) => { if (al >= 1) draw(); else if (al > 0) layer(al, draw); };

  /* put: draw a traced drawing.
     x, y: where the anchor lands. ax, ay: the anchor as a share of its box (default middle bottom, the feet).
     h: height in the current units (or w, or s for a plain scale). rot, sx, sy (squash and stretch), flip, alpha.
     pal: colours dark to light. bend: joints (see above). part: a function(ctx) that clips in drawing pixels. */
  const put = (name, o = {}) => {
    const a = art(name), s = o.s ?? (o.w ? o.w / a.w : o.h ? o.h / a.h : 1);
    const al = o.alpha ?? 1; if (al <= 0 || !s) return;
    if (al * c.globalAlpha < 1) return layer(al, () => put(name, { ...o, alpha: 1 }));
    c.save();
    c.translate(o.x || 0, o.y || 0); if (o.rot) c.rotate(o.rot);
    c.scale((o.flip ? -s : s) * (o.sx || 1), s * (o.sy || 1));
    c.translate(-a.w * (o.ax ?? 0.5), -a.h * (o.ay ?? 1));
    if (o.part) o.part(c);
    const pal = o.pal ? ramp(o.pal, a.layers.length) : a.tones, P = o.bend ? bent(name, o.bend) : still(name);
    P.forEach((p, i) => { c.fillStyle = pal[i]; c.fill(p, 'evenodd'); });
    c.restore();
  };
  /* spot: where a point of a drawing (its own pixels) lands for the same options, to hang things on hands and hooks */
  const spot = (name, o, px, py) => {
    const a = art(name), s = o.s ?? (o.w ? o.w / a.w : o.h ? o.h / a.h : 1);
    if (o.bend) [px, py] = bendPoint(px, py, o.bend);
    const x = (px - a.w * (o.ax ?? 0.5)) * (o.flip ? -s : s) * (o.sx || 1), y = (py - a.h * (o.ay ?? 1)) * s * (o.sy || 1), r = o.rot || 0;
    return [(o.x || 0) + x * Math.cos(r) - y * Math.sin(r), (o.y || 0) + x * Math.sin(r) + y * Math.cos(r)];
  };
  /* poses: a figure that swaps between key poses. at(t) returns [name, options] for any time; times lists the swaps.
     For `fade` seconds after a swap the old pose fades off the new one, at the place where the figure is now. */
  const poses = (t, times, at, fade = 0.13) => {
    const now = at(t); put(...now);
    for (const T of times) if (t >= T && t < T + fade) { const [n, o] = at(T - 0.001); put(n, { ...o, x: now[1].x, y: now[1].y, alpha: 0.6 * (1 - (t - T) / fade) }); }
  };
  /* relay: the redrawn morph. stages is a list of functions that draw; stage i+1 lands at full strength underneath
     and stage i fades out over `fade` seconds. Give regions different offsets so they do not change together. */
  const relay = (t, t0, step, stages, fade = 0.4) => {
    const i = clamp(Math.floor((t - t0) / step) + 1, 0, stages.length - 1), since = t - (t0 + (i - 1) * step);
    stages[i]();
    if (i > 0 && since < fade) group(1 - since / fade, stages[i - 1]);
  };
  /* camera: look at world point x, y with zoom z; the callback draws in world units */
  const camera = (x, y, z, draw, rot = 0) => { c.save(); c.translate(F.W / 2, F.H / 2); c.rotate(rot); c.scale(z, z); c.translate(-x, -y); draw(); c.restore(); };
  const fill = (col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
  const disc = (col, x, y, r) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); };
  const paint = (col) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = col; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); };
  const clip = (path, draw) => { c.save(); c.beginPath(); path(c); c.clip(); draw(); c.restore(); };

  /* globe: flat land shapes on a turning ball. lands: [{pts: [[lon, lat], ...] in degrees}]. Returns helpers bound to one view. */
  const globe = (cx, cy, r, lon0, lat0 = 0) => {
    const D = Math.PI / 180, sl = Math.sin(lat0 * D), cl = Math.cos(lat0 * D);
    const at = (lon, lat, up = 1) => {
      const a = (lon - lon0) * D, b = lat * D, x = Math.cos(b) * Math.sin(a), y = Math.sin(b), z = Math.cos(b) * Math.cos(a);
      return { x: cx + r * up * x, y: cy - r * up * (y * cl - z * sl), z: y * sl + z * cl };
    };
    const land = (col, pts, up = 1) => {
      const P = [];
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; for (let k = 0; k < 6; k++) P.push(at(lerp(a[0], b[0], k / 6), lerp(a[1], b[1], k / 6), up)); }
      if (!P.some((p) => p.z > 0)) return;
      fill(col, P.map((p) => { if (p.z >= 0) return [p.x, p.y]; const q = Math.hypot(p.x - cx, p.y - cy) || 1; return [cx + ((p.x - cx) / q) * r * up * 1.01, cy + ((p.y - cy) / q) * r * up * 1.01]; }));
    };
    return { at, land };
  };

  const F = { W: 1920, H: 1080, fps: 30, duration: 1, scenes: [] };
  /* FILM: size [w, h], fps, duration, scenes [{from, to, draw(t, k)}]: t seconds since the scene began, k 0..1.
     Later scenes draw on top, and scenes may overlap: that is how one becomes the next. */
  window.FILM = (o) => {
    Object.assign(F, o); if (o.size) [F.W, F.H] = o.size;
    const cv = document.createElement('canvas'), scale = +(new URLSearchParams(location.search).get('scale') || 1);
    cv.width = Math.round(F.W * scale); cv.height = Math.round(F.H * scale); c = cv.getContext('2d', { alpha: false }); N.c = c;
    window.drawAt = (t) => {
      c.setTransform(scale, 0, 0, scale, 0, 0); c.globalAlpha = 1; c.fillStyle = '#ffffff'; c.fillRect(0, 0, F.W, F.H);
      for (const s of F.scenes) if (t >= s.from - 1e-6 && t < s.to - 1e-6) { c.save(); s.draw(t - s.from, (t - s.from) / (s.to - s.from), t); c.restore(); }
    };
    window.film = { W: cv.width, H: cv.height, fps: F.fps, duration: F.duration, canvas: cv };
    if (new URLSearchParams(location.search).has('render')) return;
    document.body.style.cssText = 'margin:0;background:#222;color:#eee;font:14px system-ui';
    cv.style.cssText = 'display:block;width:100%;height:auto;cursor:pointer';
    const bar = document.createElement('div'), r = Object.assign(document.createElement('input'), { type: 'range', min: 0, max: F.duration, step: 1 / F.fps, value: 0 }), out = document.createElement('span');
    r.setAttribute('aria-label', 'Time'); bar.style.cssText = 'display:flex;gap:12px;align-items:center;padding:10px'; r.style.flex = 1;
    const b = Object.assign(document.createElement('button'), { textContent: 'Play' }); bar.append(b, r, out); document.body.append(cv, bar);
    let play = false, last = 0, t = +(new URLSearchParams(location.search).get('t') || 0);
    const show = () => { drawAt(t); r.value = t; out.textContent = t.toFixed(2) + ' s'; };
    const flip = () => { play = !play; b.textContent = play ? 'Pause' : 'Play'; last = performance.now(); if (play) requestAnimationFrame(tick); };
    const tick = (n) => { if (!play) return; t = (t + (n - last) / 1000) % F.duration; last = n; show(); requestAnimationFrame(tick); };
    b.onclick = cv.onclick = flip; r.oninput = () => { t = +r.value; show(); };
    addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); flip(); } if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { t = clamp(t + (e.key === 'ArrowRight' ? 1 : -1) / F.fps, 0, F.duration - 1 / F.fps); show(); } });
    show();
  };
  const N = (window.N = { TAU, clamp, lerp, seg, ease, keys, zoomKeys, on, cycle, rnd, mix, mixAll, ramp, art, put, spot, group, poses, relay, camera, fill, disc, paint, clip, globe, F, c: null });
})();
