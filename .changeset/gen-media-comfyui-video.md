---
"timothyjoh-skills": patch
---

gen-media: tested ComfyUI image to video workflows, `minimax-h3-i2v` (4 steps with the turbo LoRA) and `minimax-h3-i2v-20step` (slower, less brightening). They turn one start frame into a 5 second clip with sound (1344x768, 124 frames, 24 fps, mp4). The README gives their model files, settings, time per clip and test results. The ComfyUI runner now takes `--frames` for a video latent, fills a prompt held in a string primitive, and saves the video a workflow writes.
