# Origin

Vendored from a third-party repository.

| | |
|---|---|
| Upstream | https://github.com/JuneYaooo/rea-video, folder `skills/rea-video/` |
| Author | JuneYaooo |
| Commit | `fc2879f92e7392311aa312bbba2fe5c1a7c30362` (2026-12-28) |
| License | Apache-2.0, see `LICENSE`, retained as the license requires |
| Vendored on | 2026-12-29 |

Files taken: the whole folder, byte-identical. `LICENSE` and `NOTICE` are copied from the repository root. `agents/openai.yaml` and this file are local additions.

## Why it is here

It takes a finished video apart shot by shot (how each shot was made, cuts, type, voice, music, effects) and turns the result into a plan for a new video in that style.

## Know before you use it

The skill drives a command-line tool that is not in this folder. Install it at the vendored commit:

```bash
uv tool install --python 3.13 "rea-video[ocr,asr] @ git+https://github.com/JuneYaooo/rea-video@fc2879f92e7392311aa312bbba2fe5c1a7c30362"
```

The instructions are in Chinese; the tool writes its reports in English with `--lang en`. ChatCut sponsors the project, and the skill lists ChatCut and other paid tools when you ask how to remake a video. `references/chatcut.md` holds an install command that pipes a script from chatcut.io into a shell: do not run it unless you chose ChatCut yourself.

## Keeping it current

Do not edit these files in place. A local edit is invisible to the next person who compares against upstream, and it is lost the next time the skill is refreshed. This repo's no-em-dash rule does not apply to vendored files. To refresh, copy the same files from a newer upstream commit over this folder (keep the local additions named above), and update the table.
