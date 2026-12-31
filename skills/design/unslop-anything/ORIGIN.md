# Origin

Vendored, unmodified, from a third-party repository.

| | |
|---|---|
| Upstream | https://github.com/erkamyaman/unslop-anything, folder `skills/unslop-anything/` |
| Author | Erkam Yaman |
| Commit | `35bedbf36c92fc04993380279e09a1ce4a209dd9` (2026-12-26), tag `v4.1.0` |
| License | MIT, see `LICENSE`, retained as the license requires |
| Vendored on | 2026-12-31 |

Files taken: the whole skill folder, byte-identical, including its own `agents/openai.yaml`. The same files are in the npm package `unslop-anything@4.1.0`. `LICENSE` is copied from the repository root. This file is the only local addition.

## Why it is here

It reviews the screens of an existing app or site, starting with what slows users down and then what looks AI-made. `landing-page` builds new pages; nothing else in this repo reviews product screens.

## Know before you use it

- The skill says `review` makes no edits. It still saves a report in `.unslop-anything/visits/` in the project it reviews.
- The detector's hits need checking in the code. On two of our web projects on 2026-12-31, about 2 of its 18 "noticeable" hits were worth fixing.
- It reads no Godot (`.gd`, `.tscn`) or Unity files.
- Do not run `npx unslop-anything` on a machine that uses this repo. It installs a second copy, and it stops at the symlink this repo makes in `~/.claude/skills`. The hook that `npx unslop-anything hook` adds is not set up here.

## Keeping it current

Do not edit these files in place. A local edit is invisible to the next person who compares against upstream, and it is lost the next time the skill is refreshed. This repo's no-em-dash rule does not apply to vendored files. To refresh, copy the same files from a newer upstream release tag over this folder, keep this file, and update the table.
