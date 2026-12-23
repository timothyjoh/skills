# Origin

Vendored, unmodified, from a third-party repository.

| | |
|---|---|
| Upstream | https://github.com/dmtrKovalenko/fframes, folder `skills/fframes-video/` |
| Author | Dmitriy Kovalenko |
| Commit | `71b9259bdeb19c673afcd8266881d732e29ff6d9` (2026-12-19, after release 1.5.0) |
| License | MIT, see `LICENSE.txt` (the repository's root license), retained as the license requires |
| Vendored on | 2026-12-23 |

Files taken: `SKILL.md` and `references/` (design, api, audio, 3d, captions), byte-identical. `LICENSE.txt` is copied from the repository root. `agents/openai.yaml` and this file are local additions.

## Why it is here

fframes renders video from Rust code: each frame is an SVG tree, with a live preview window, frame and contact-sheet checks from the command line, an audio mixer and an ffmpeg encoder. This skill is the upstream author's own guide for building fframes videos. It stands on its own, and `explainer-video` beside it uses it as an optional second engine in place of Remotion.

## Keeping it current

fframes changes fast (1.x, several releases a month), and the skill tracks the `cargo-fframes` template. Do not edit these files in place. A local edit is invisible to the next person who compares against upstream, and it is lost the next time the skill is refreshed. This repo's no-em-dash rule does not apply to vendored files. To refresh, copy `skills/fframes-video/` from a newer upstream commit over this folder (keep `agents/` and this file), and update the table above.

Upstream also publishes the skill on its site (`npx skills add https://fframes.studio`). Use that route or this copy, not both, or the agent sees the skill twice.
