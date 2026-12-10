---
"timothyjoh-skills": minor
---

Add `nosepilot`, a model-invoked media skill that makes images in the style of Alex Sacui's graphic novel Nosepilot: angular, posterized flat-color vector comic art with whimsical caricatures.

- Three layouts: a comic page on white, a comic page on black, and a single spot figure.
- Generates through OpenAI image generation in Codex (a T3 Code delegate or the `codex` CLI), or prints a prompt and reference list to paste into ChatGPT.
- `--char` attaches a picture of existing characters as a costume reference.
- The nineteen style references in `refs/` were made with the skill itself, not taken from the book. `--refs N` attaches the first N for the layout.
