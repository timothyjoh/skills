// The film's clock. Everything on screen is keyed to the narration through these helpers.
// Times in the story are seconds; every helper here returns frames.

const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}']+/gu, "");

/** Helpers for one story: { fps, seconds, words, beats, captions }. */
export function timeline({ fps, words, beats, captions }) {
  const sec = (s) => Math.round(s * fps);

  /** Start, end and length in frames of beat i (line i of the script). */
  const beatRange = (i) => {
    const b = beats[i];
    if (!b) throw new Error(`timeline: no beat ${i} (have ${beats.length})`);
    return { from: sec(b.start), to: sec(b.end), dur: sec(b.end) - sec(b.start) };
  };

  /** The beat playing at a frame, with frames since its start and 0..1 progress through it. */
  const beatAt = (frame) => {
    let index = 0;
    for (let i = 0; i < beats.length; i++) if (frame >= sec(beats[i].start)) index = i;
    const { from, dur } = beatRange(index);
    const local = frame - from;
    return { index, local, progress: dur > 0 ? Math.min(1, Math.max(0, local / dur)) : 0 };
  };

  // A missing word throws, so a typo stops the film instead of moving an event.
  const find = (word, { beat, nth = 0 } = {}) => {
    const target = norm(word);
    const hit = words.filter((w) => norm(w.text) === target && (beat === undefined || w.beat === beat))[nth];
    if (!hit) throw new Error(`timeline: word "${word}"${beat === undefined ? "" : ` in beat ${beat}`}${nth ? `, repeat ${nth},` : ""} is not in the narration`);
    return hit;
  };
  /** Frame where a spoken word starts, or ends. `beat` limits the search to one line; `nth` picks a repeat (0 is the first). */
  const at = (word, opts) => sec(find(word, opts).start);
  const atEnd = (word, opts) => sec(find(word, opts).end);

  /** The caption page on screen at t seconds, and which of its words is being spoken (-1: none yet). */
  const pageAt = (t) => {
    const page = captions.find((p) => t >= p.start && t < p.end);
    if (!page) return null;
    let active = -1;
    page.words.forEach((w, i) => { if (t >= w.start) active = i; });
    return { page, active };
  };

  return { sec, beatRange, beatAt, at, atEnd, pageAt };
}
