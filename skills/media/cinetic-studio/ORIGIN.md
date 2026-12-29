# Origin

Vendored from a third-party repository.

| | |
|---|---|
| Upstream | https://github.com/Leonxlnx/cinetic, folder `skills/cinetic-studio/` |
| Author | Leon Lin ([@LexnLin](https://x.com/LexnLin)) |
| Commit | `07e41b240ad41e3831732b2257e491882b6c4ef3` (2026-12-26) |
| License | MIT, see `LICENSE.txt`, retained as the license requires |
| Vendored on | 2026-12-29 |

Files taken: the whole folder, byte-identical, with its own `agents/openai.yaml`. This file is the only local addition.

## Why it is here

It directs launch films, kinetic type and visual stories: one idea carried by the movement, words that take part in the picture, music chosen before the cut is locked, and local tools for lettering, effects, sound and review.

## Know before you use it

The same repository holds an older skill, `cinetic` (Cinetic 2), a Remotion kit. It is not vendored: upstream recommends Cinetic Studio for new films, and Remotion needs a paid licence at larger companies.

## Keeping it current

Do not edit these files in place. A local edit is invisible to the next person who compares against upstream, and it is lost the next time the skill is refreshed. This repo's no-em-dash rule does not apply to vendored files. To refresh, copy the same files from a newer upstream commit over this folder (keep the local additions named above), and update the table.
