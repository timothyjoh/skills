// Your film: where every word stands, how it lands and what it does. set.mjs beside this file has the parts,
// and references/type-3d.md in the explainer-video skill explains them. This starter stands every spoken word
// on the floor in plain scenes. Replace the scenes one at a time with ones that act out what is said.
import { chunks, PALETTE } from "./set.mjs";

export const COLOR = PALETTE;

export function film(s) {
  const scenes = chunks(s.words, s.tall ? 9 : 12);
  scenes.forEach(([first, last], n) => {
    // The longest word of the scene stands out until you choose the one that matters: big: [s.find("workflow")]
    let big = first; for (let i = first; i <= last; i++) if (s.wide(s.words[i].text) > s.wide(s.words[big].text)) big = i;
    s.scene(first, last, { x: 30 * n, next: s.words[last + 1]?.start, big: [big], color: ["yellow", "orange"][n % 2], yaw: n % 2 ? -4 : 4 });
  });
}
