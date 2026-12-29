## What it does

`video-short` edits a raw recording of a person talking into a finished vertical Short. It cuts retakes and dead air, plans what is on screen for each line, then adds graphics, captions and music. It was written by [Peter Yang](https://github.com/petergyang/video-short) and is vendored here unchanged.

The defining constraint: it starts from a real recording. It does not invent a presenter or a script.

## When to reach for it

The agent reaches for it when you have footage of someone speaking and want a Short, Reel or TikTok. With only a topic or a script, use `explainer-video` or [video-explainer](./video-explainer.md).

## Prerequisites

Node, `ffmpeg` and Python. The first run checks your tools and downloads about 1 GB. A Gemini key is optional, for generated images, video and music.

## One file holds the edit

`edit.md` lists the cuts, layouts, pictures, caption fixes and emphasis. You see the plan before anything renders, then comment on drafts frame by frame.

## What our demo showed

We had no recording, so the demo used a drawn presenter reading the Knight Capital opening, with two false starts and long pauses planted. The skill found and cut them, and a second transcript confirmed that the script was whole. This does not test how it handles real skin, light, camera noise or natural speech.

- **Listen to the first word of each cut.** Its transcript dropped four first words that were in the audio, and started some captions up to a quarter of a second early.
- **Final files can be large:** ours was 168 MB. Use the 720p copy it makes for sharing.

## Common questions

**How do I stop it using the whole machine?** Set `PRODUCER_MAX_WORKERS`. The skill does not mention it.

## It's working if

- You approve a plan before the first draft.
- The speaker is on screen for at least half the time.
- No false start or dead air is left at the start, the end or between lines.
