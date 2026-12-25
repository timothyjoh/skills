// Times for the words a caption shows, from the times of the words the voice said.
//
// "show" and "say" differ where a number is spoken as words ("$6" for "six dollars"). Words the
// two share are matched in order; each run between matches takes the time of the spoken words it
// replaces, so "$6" covers "six dollars" and lights up on "six".

const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export function showTimes(show, heard) {
  const n = show.length;
  const m = heard.length;
  if (!n || !m) return [];
  const a = show.map(norm);
  const b = heard.map((w) => norm(w.text));
  // Longest common subsequence, from the end.
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] && a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const pairs = [];
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (a[i] && a[i] === b[j]) pairs.push([i++, j++]);
    else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  const out = new Array(n);
  const round = (x) => +x.toFixed(3);
  let i0 = 0;
  let j0 = 0;
  for (const [i, j] of [...pairs, [n, m]]) {
    const k = i - i0; // shown words with no match
    const h = j - j0; // spoken words they stand for
    // With no spoken words to stand for (a lone "%"), use the gap up to the next matched word.
    const start = h ? heard[j0].start : j0 ? heard[j0 - 1].end : heard[0].start;
    const end = h ? heard[j - 1].end : j < m ? Math.max(start, heard[j].start) : start;
    for (let x = 0; x < k; x++) {
      if (h >= k) {
        // Enough spoken words: give each shown word its own share of them.
        const from = j0 + Math.floor((x * h) / k);
        const to = j0 + Math.floor(((x + 1) * h) / k) - 1;
        out[i0 + x] = { text: show[i0 + x], start: heard[from].start, end: heard[to].end };
      } else {
        out[i0 + x] = { text: show[i0 + x], start: round(start + ((end - start) * x) / k), end: round(start + ((end - start) * (x + 1)) / k) };
      }
    }
    if (i < n) out[i] = { text: show[i], start: heard[j].start, end: heard[j].end };
    i0 = i + 1;
    j0 = j + 1;
  }
  return out;
}
