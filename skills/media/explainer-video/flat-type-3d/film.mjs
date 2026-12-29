// Your film: where every word stands, how it arrives and how the camera gets there. space.mjs beside this file has
// the parts, and references/flat-type-3d.md in the explainer-video skill explains them. This starter sets every
// script as plain posters with doors between them. Replace the scenes one at a time with ones made for what is said.
import { arrive, letter, chunks } from "./space.mjs";

export const COLOR = { black: 0x0b0b0b, white: 0xffffff, yellow: 0xffe100 };

export function film(F) {
  const W = F.words, groups = chunks(W, F.tall ? 8 : 11), start = (n) => { if (!n) return 0; const next = W[groups[n][0]].start, last = W[groups[n][0] - 1].start; return Math.max(next - 0.12, Math.min(next, last + 0.52)); }; // the word before gets time to be read
  const look = [["black", "white", "yellow"], ["white", "black", "black"], ["black", "white", "yellow"], ["yellow", "black", "black"]];
  const acts = [arrive.swing("left"), arrive.swing("top", -110), arrive.fly(-50, 0)], sides = ["right", "left", "top", "foot"];
  groups.forEach(([first, last], n) => {
    const [ground, ink, accent] = look[n % 4], from = start(n), to = n + 1 < groups.length ? start(n + 1) : 1e9, s = F.scene(from, to, ground, ink);
    // The longest word stands out until you choose the one that matters.
    let key = first; for (let i = first; i <= last; i++) if (W[i].text.length > W[key].text.length) key = i;
    const rows = [[]], most = F.tall ? 11 : 17;
    for (let i = first; i <= last; i++) { const row = rows.at(-1), len = row.reduce((a, k) => a + W[k].text.length + 1, 0); if (row.length && (len + W[i].text.length > most || (i === key && len > 5) || (row.includes(key) && !(i === last && W[i].text.length < 5)))) rows.push([i]); else row.push(i); }
    const words = s.block(rows.map((r, k) => [r.map((i) => (i === key ? [i, { color: accent, act: arrive.still(), each: letter.flip() }] : i)), { act: acts[k && (k + n) % 3] }]), { wide: 20, x: -10, y: 8, most: 4.2 });
    const end = Math.min(to, W[last].end + 1.5), turn = n % 2 ? -7 : 7;
    s.fit(from, words, { yaw: turn }); s.fit(end, words, { yaw: -turn, how: (p) => p });
    const room = to - W[last].start - 0.6; if (to < 1e9 && room > 0.12) s.door(to, sides[n % 4], look[(n + 1) % 4][0], Math.min(0.38, room)); // no room: a straight cut
  });
}
