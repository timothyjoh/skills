---
"timothyjoh-skills": minor
---

Add `narrate`, a model-invoked media skill split out of `explainer-video`: a script in, a levelled voiceover WAV out, with word timings aligned by whisper.cpp, beats and caption pages. Local Kokoro voice; packages and models live once in `~/.cache/narrate`.

`explainer-video` now narrates through it: `new-project.mjs` records the narrate script's path in the project and `tools/narrate.mjs` copies the results into the Remotion project. Projects no longer install Kokoro or whisper themselves (about 1 GB per project instead of 1.5 GB). The old `EXPLAINER_MODEL_DIR`, `EXPLAINER_WHISPER_DIR` and `EXPLAINER_WHISPER_MODEL` variables still work; the first narration after updating downloads the voice and whisper again into the new cache. Existing projects keep their own narration tool until `new-project.mjs` is re-run on them.
