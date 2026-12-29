# Origin

Vendored from a third-party repository.

| | |
|---|---|
| Upstream | https://github.com/petergyang/video-explainer, folder `skills/video-explainer/` |
| Author | Peter Yang |
| Commit | `0bf5a6907661d49cd093d2124a5da7a023ea9dec` (2026-12-26) |
| License | MIT, see `LICENSE`, retained as the license requires |
| Vendored on | 2026-12-29 |

Files taken: the whole folder, byte-identical, with its own `agents/openai.yaml`. `LICENSE` is copied from the repository root. This file is the only local addition.

## Why it is here

It makes a one-minute explainer that follows a single example from start to end, in a motion, illustrated or 3D mode, with a local voice, captions and a review page.

## Know before you use it

It pins HyperFrames 0.9.79 and keeps its Python environment in `~/.cache/video-explainer/`. `scripts/setup.sh --voice` checks the tools and downloads about 1.4 GB. `explainer-video` in this repo does a similar job with 26 styles.

## Keeping it current

Do not edit these files in place. A local edit is invisible to the next person who compares against upstream, and it is lost the next time the skill is refreshed. This repo's no-em-dash rule does not apply to vendored files. To refresh, copy the same files from a newer upstream commit over this folder (keep the local additions named above), and update the table.
