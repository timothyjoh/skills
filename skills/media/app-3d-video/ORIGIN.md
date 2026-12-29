# Origin

Vendored from a third-party repository.

| | |
|---|---|
| Upstream | https://github.com/huypham85/app-3d-video-skill, folder `app-3d-video/` |
| Author | Huy Pham |
| Commit | `0661ec0605c44c001d4ca1f5282a8a209e2cb5b5` (2026-11-11) |
| License | MIT, see `LICENSE`, retained as the license requires |
| Vendored on | 2026-12-29 |

Files taken: the whole folder, byte-identical. `LICENSE` is copied from the repository root. `agents/openai.yaml` and this file are local additions.

## Why it is here

It makes 3D iPhone app promos in SceneKit: the app on a real 3D phone, a mascot that lands on and presses its buttons, and an original score on the same beat grid.

## Know before you use it

It needs `motion-video` beside it, from the same repository. Both use fixed paths under `~/.claude/skills/`, so they must be linked there under these names; `scripts/link-skills.sh` does that.

## Keeping it current

Do not edit these files in place. A local edit is invisible to the next person who compares against upstream, and it is lost the next time the skill is refreshed. This repo's no-em-dash rule does not apply to vendored files. To refresh, copy the same files from a newer upstream commit over this folder (keep the local additions named above), and update the table.
