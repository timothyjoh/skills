---
"timothyjoh-skills": minor
---

tts-voice: the default device is now `--auto`, the GPU where the machine has one set up (`--cuda` when a CUDA venv exists, `--mps` on Apple Silicon), else the CPU. Under `--auto`, a GPU that cannot load the model or fails its first clip hands the run to the CPU and says so; a device named outright still fails loudly. `CHATTERBOX_DEVICE` sets a machine's default. This changes Apple Silicon single-line calls from CPU to `--mps`.

storytime: `storytime.sh` renders every line in one tts-voice batch, so the model loads once, and uses the same default device. A four-line story on a Radeon 8060S went from 160 s to 86 s, and 61 s on a second run. A clip the batch did not make is rendered alone afterwards, and an unknown voice or missing reference now stops the run before anything renders. Story folders (`render-story.mjs`) and narrate-doc (`--device auto`) take the same default.
