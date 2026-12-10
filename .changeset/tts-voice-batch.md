---
"timothyjoh-skills": minor
---

tts-voice: add `--exaggeration`, `--cfg`, `--temperature` and `--seed`, and a `--batch` mode that renders many lines with the model loaded once, skips finished lines on a rerun and reports one JSON line per job. The skill now ships its own Chatterbox runner, so it needs only a venv with `chatterbox-tts` instead of a separate `generate.py` adapter.
