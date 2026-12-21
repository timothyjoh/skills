---
"timothyjoh-skills": minor
---

narrate-doc: speech now comes from the shared voice library, cloned locally by Chatterbox through `tts-voice`, the same way `storytime` voices a story. Kokoro is gone.

- `--voice` and `--voices` take library voices, `SOURCE/VOICE[:EMOTION]` (default narrator `inworld/Rosalind`); commenters get distinct library voices from a fixed pool.
- A voice or mood the library lacks shows as `MISSING` in the extract report and stops the render, with a pointer to `voice-kit`.
- Paragraphs are cut into whole-sentence chunks of up to 250 characters and rendered in one `tts-voice --batch` call; clips are seeded and cached, so reruns only say what changed.
- New `--device mps|cpu` (mps by default on Apple Silicon). `requirements.txt` drops Kokoro; the default environment is `~/.venvs/narrate-doc`.
