---
"timothyjoh-skills": minor
---

New `bloodshot` skill, and Bloodshot as a fourth render engine in `explainer-video`.

- `bloodshot`: make films with [Bloodshot](https://github.com/anomalyco/bloodshot) by Anomaly (MIT), a path-traced motion graphics engine where a film is a program. One tool (`film.mjs`) installs the engine at a pinned commit, starts a film outside the engine's tree, levels recordings, builds, lints, takes stills, renders and runs the flash, motion and sound checks. Four looks are ready: Ink and Toon, Painted, Tabletop miniature and Mono motion graphics. `letters.mjs` turns a font into solid 3D letters and `captions.mjs` sets word-synced captions. Apple silicon Macs only.
- `explainer-video`: 26 styles. New: `tabletop-miniature`, which renders in Bloodshot, and `ink-toon` and `painted`, which render in Remotion. Those two also have ready Bloodshot looks for when you ask for that engine. `mono-motion-graphics` now renders in Bloodshot on an Apple silicon Mac, about four times faster than in Remotion, and stays in Remotion on other machines. New: `references/bloodshot.md` and `scripts/bloodshot-media.mjs`, which puts the narration, captions and synthesised track into a Bloodshot film.
