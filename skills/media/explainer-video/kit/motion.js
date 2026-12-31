// Small motion helpers. Every frame must depend on the frame number alone: no Math.random,
// Date, timers or values carried from one frame to the next.

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** 0..1 progress of frame through [from, from + dur]. */
export const prog = (frame, from, dur) => clamp((frame - from) / Math.max(1, dur));

export const smoothstep = (t) => t * t * (3 - 2 * t);
export const smootherstep = (t) => t * t * t * (t * (t * 6 - 15) + 10);
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Overshoots, then settles. s is the amount. */
export const backOut = (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);

/** Scale of an element that pops in at `from` over `dur` frames. */
export const pop = (frame, from, dur = 9) => (frame < from ? 0 : backOut(prog(frame, from, dur)));

/** Hold drawings as hand animation does: n = 2 is "on twos", 3 is "on threes". */
export const onN = (frame, n) => Math.floor(frame / n) * n;

/** Decaying shake for a camera kick on a hit. 0 outside the kick. */
export const kick = (frame, at, len = 7, amp = 1) => {
  const t = frame - at;
  if (t < 0 || t > len) return 0;
  return amp * Math.sin(t * 2.6) * Math.pow(1 - t / len, 2);
};

/** Seeded random numbers (mulberry32). Same seed, same sequence, every render. */
export const rng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Integers to a stable 0..1, for jitter per element and per drawing. */
export const hash = (...n) => {
  let h = 2166136261;
  for (const x of n) h = Math.imul(h ^ (x | 0), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
};

export const lerp = (a, b, t) => a + (b - a) * t;
/** Map x from a..b to c..d, clamped. */
export const remap = (x, a, b, c, d) => lerp(c, d, clamp((x - a) / (b - a)));
