---
"timothyjoh-skills": minor
---

narrate: word times now come from the voice model itself, which reports how long it made each sound, instead of from whisper listening back. Whisper placed some words up to 0.7 seconds off with no warning; the new times were within about 0.1 seconds of the sound in tests, and most within 0.05. The voice is unchanged, sample for sample. The first run is about 220 MB smaller and needs no C compiler, spoken numbers no longer cause estimated times, and a line too long for the voice stops the run instead of being cut off. Run narrate again on older projects before you change them. `--estimate` and `NARRATE_WHISPER_MODEL` are gone. `narrate.mjs setup --whisper` installs whisper.cpp for the skills that check recorded speech with it (`storytime`, `cut-review`, `narrate-doc`, `voice-kit`).
