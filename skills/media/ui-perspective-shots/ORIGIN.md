# Origin

Vendored from a third-party repository, with one change to its header line.

| | |
|---|---|
| Upstream | https://github.com/pritamux/ui-perspective-shots, folders `skills/ui-perspective-shots/` and `examples/` |
| Author | Pritam Paul |
| Commit | `907a4b54cdb197972c0149c8451cc16f246dba58` (2026-11-27) |
| License | MIT, see `LICENSE`, retained as the license requires |
| Vendored on | 2026-12-29 |

Files taken: the whole skill folder, plus the repository's `examples/`, which `SKILL.md` tells the agent to copy but upstream keeps outside the skill folder. `LICENSE` is copied from the repository root. `agents/openai.yaml` and this file are local additions.

## Why it is here

It films a web app's real interface from an angle, with depth of field and one steady camera move, from the captured page and not from a screen recording.

## Know before you use it

**One local change:** the `description` line in `SKILL.md` is now in quotes. Upstream's line has an unquoted colon ("Triggers on: ..."), which is not valid YAML, and the skills installer rejects the file. The words are the same. Drop the change when upstream fixes it; every other file is byte-identical.

## Keeping it current

Do not edit these files in place. A local edit is invisible to the next person who compares against upstream, and it is lost the next time the skill is refreshed. This repo's no-em-dash rule does not apply to vendored files. To refresh, copy the same files from a newer upstream commit over this folder (keep the local additions named above), and update the table.
