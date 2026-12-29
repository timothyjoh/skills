---
"timothyjoh-skills": minor
---

Add `nosepilot-video`, a model-invoked media skill that makes animated films in the Nosepilot style on top of `nosepilot`.

- Draws characters, pose sheets, props and places through the `codex` CLI on a flat green background, or prints the prompts for ChatGPT.
- Traces each drawing into nested flat vector shapes, so a film can repaint it for every scene and zoom into it without blur.
- A small canvas engine with camera, zoom, soft joints, pose swaps, redrawn morphs and a turning globe. Every frame depends on time only.
- Renders contact sheets and an MP4 with headless Chrome and `ffmpeg`, and lists sudden jumps in the finished file.
- Motion rules come from a frame-by-frame study of Alex Sacui's film *nosepilot* (2000).
