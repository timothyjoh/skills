---
"timothyjoh-skills": minor
---

Add `happywan`, a model-invoked media skill for paid video generation with the HappyWan models on the Venice API.

- One script takes a prompt, first and last frames, reference images, videos and audio, or a clip to edit or extend, and picks the matching model.
- Every job is quoted for free first; a quote over $2 is not queued without `--max-cost`.
- The queue ID is saved beside the output, so an interrupted job is resumed instead of paid for twice.
- Reads the key from `VENICE_API_KEY` and stops with the variable's name when it is missing. On Windows it also finds a key saved after the agent app started.
- `gen-media` hands over to it when the user names HappyWan or Venice for a video.
