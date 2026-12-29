# Origin

Vendored from a third-party repository.

| | |
|---|---|
| Upstream | https://github.com/petergyang/video-short, folder `skills/video-short/` |
| Author | Peter Yang |
| Commit | `2185c06f7b8eca62aac83c7426e043d37b8a09e2` (2026-12-26) |
| License | MIT, see `LICENSE`, retained as the license requires |
| Vendored on | 2026-12-29 |

Files taken: the whole folder, byte-identical, with its own `agents/openai.yaml`. `LICENSE` is copied from the repository root. This file is the only local addition.

## Why it is here

It turns a raw recording of a person talking into a finished vertical Short: it cuts the retakes, plans what is on screen for each line, adds captions and graphics, and takes your notes on a review page.

## Know before you use it

It pins HyperFrames 0.8.169 and keeps its Python environment in `~/.cache/video-short/`. `scripts/setup.sh` checks the tools and downloads about 1 GB.

## Keeping it current

Do not edit these files in place. A local edit is invisible to the next person who compares against upstream, and it is lost the next time the skill is refreshed. This repo's no-em-dash rule does not apply to vendored files. To refresh, copy the same files from a newer upstream commit over this folder (keep the local additions named above), and update the table.
