---
"timothyjoh-skills": minor
---

Add `inworld-tts`, a model-invoked media skill for paid cloud text-to-speech through Inworld, moved into this repo from a local install and rebuilt for Realtime TTS-2.

- Defaults to `inworld-tts-2`; `inworld-tts-2-flash` and the deprecated 1.5 models stay selectable with `--model`.
- Reads the key from `INWORLD_API_KEY` and stops with the variable's name when it is missing; no key is stored in the skill.
- The voice cache now holds all 411 Inworld system voices with tags, gender, age group, locale, categories and descriptions. `--list-voices` filters it offline by locale, gender, age, tag, use-case category (`--category`) or description words, and `--long` prints descriptions and categories; `--refresh-voices` rewrites it and prints the voices added and removed, and workspace voices are never cached.
- `--preview` saves Inworld's free sample clip of a voice.
- Text over 2,000 characters is split into chunks, the previous chunk is sent as context, and the steering instruction in force carries into each new chunk.
- New options: `--delivery`, `--speed`, `--language`, `--reasoning`, `--format wav`.
