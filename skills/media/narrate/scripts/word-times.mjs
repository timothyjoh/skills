// When each word of a line is spoken, from the lengths the voice model gave its own sounds.
//
// The timestamped Kokoro model returns one duration for every phoneme it reads, so nothing has to
// listen to the audio and guess. What is left is to find which phonemes belong to which word: eSpeak
// runs small words together ("of the" becomes "ʌvðə") and reads "20" as "twenty", so the line's
// phonemes are aligned with those of each word read by itself.

export const UNIT = 0.025; // seconds in one duration unit: 600 samples at 24 kHz
const LEAD = 0.04; // the sound of a word begins about this long before its first phoneme's slot
const MARK = /[ˈˌː]/; // stress and length signs
const PAUSE = /[\s.,;:!?…"“”()—–-]/;

/** Which word (0, 1, ...) each phoneme of `line` belongs to; -1 for spaces and punctuation. words: phonemes of each word alone. */
export function owners(line, words) {
  const a = [...line].map((c) => (/\s/.test(c) ? " " : c));
  const b = [], own = [];
  words.forEach((w, k) => {
    if (k) (b.push(" "), own.push(-1));
    for (const c of [...w].filter((c) => !PAUSE.test(c))) (b.push(c), own.push(k));
  });
  const n = a.length, m = b.length;
  const skipA = (c) => (c === " " ? 0.9 : PAUSE.test(c) ? 0.05 : MARK.test(c) ? 0.2 : 1);
  const skipB = (c) => (c === " " ? 0.9 : MARK.test(c) ? 0.2 : 1);
  const swap = (x, y) => (x === y ? 0 : x === " " || y === " " || PAUSE.test(x) ? 9 : MARK.test(x) || MARK.test(y) ? (MARK.test(x) && MARK.test(y) ? 0.1 : 1.1) : 0.7);
  const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  for (let i = n; i >= 0; i--)
    for (let j = m; j >= 0; j--) {
      if (i === n && j === m) continue;
      D[i][j] = Math.min(i < n ? D[i + 1][j] + skipA(a[i]) : Infinity, j < m ? D[i][j + 1] + skipB(b[j]) : Infinity, i < n && j < m ? D[i + 1][j + 1] + swap(a[i], b[j]) : Infinity);
    }
  const out = new Array(n).fill(-1);
  const near = (x, y) => Math.abs(x - y) < 1e-9;
  let word = 0;
  for (let i = 0, j = 0; i < n || j < m; ) {
    if (i < n && j < m && near(D[i][j], D[i + 1][j + 1] + swap(a[i], b[j]))) {
      if (own[j] >= 0) (word = own[j]), (out[i] = word);
      else word = own[j + 1] ?? word;
      (i++, j++);
    } else if (i < n && near(D[i][j], D[i + 1][j] + skipA(a[i]))) {
      if (!PAUSE.test(a[i])) out[i] = word;
      i++;
    } else {
      if (own[j] < 0) word = own[j + 1] ?? word;
      j++;
    }
  }
  return out;
}

/**
 * [{ start, end }] in seconds from the start of the line's audio, one for each word.
 * line: its phonemes, one character for each duration (the two padding tokens left out);
 * durations: the model's output for the whole line, padding included.
 */
export function wordTimes(line, durations, words) {
  const chars = [...line];
  if (durations.length !== chars.length + 2) throw new Error(`the voice gave ${durations.length} lengths for ${chars.length} sounds`);
  const at = [0];
  for (const d of durations) at.push(at.at(-1) + Math.max(1, Math.round(d)) * UNIT);
  const own = owners(line, words);
  let last = 0;
  return words.map((_, k) => {
    const first = own.indexOf(k);
    // A word with no sound of its own (a lone dash) sits where the word before it ends.
    if (first < 0) return { start: last, end: last };
    const start = Math.max(last, at[first + 1] - LEAD);
    last = Math.max(start, at[own.lastIndexOf(k) + 2]);
    return { start, end: last };
  });
}
