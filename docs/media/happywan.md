## What it does

`happywan` makes video clips with sound through the HappyWan models on [Venice](https://venice.ai). You can start from a text prompt, a first or last frame, or a mix of reference images, clips and audio, and you can change or continue a clip you already have. The agent works out which of the HappyWan models fits what you gave it, and saves one MP4.

The defining constraint: Venice charges when a job is queued, not when the video arrives. So every job is priced first, for free. Nothing over $2 is queued without your yes, and a job that was interrupted is picked up again instead of being paid for twice.

## When to reach for it

The agent reaches for it when you name HappyWan or Venice for a video. You can also type `/happywan`. For a clip where you do not care which engine makes it, use [gen-media](./gen-media.md), which tries free local engines first. To plan the shots of a whole film, start with [film-bible](./film-bible.md) and [shot-prompts](./shot-prompts.md).

## Prerequisites

A Venice API key with credit, from [venice.ai/settings/api](https://venice.ai/settings/api), in the environment variable `VENICE_API_KEY`. Node 18 or newer. `ffprobe`, part of ffmpeg, to price jobs that use reference clips.

## What you can give it

| You have | What happens |
|---|---|
| An idea | A clip from the prompt alone |
| A picture to start or end on | The clip opens or closes on that exact picture |
| Pictures, clips or a voice to draw on | Their subjects, movement or sound appear in a new shot |
| A clip to change | The same clip, edited as you describe |
| A clip to continue | New footage, up to 45 seconds |

Clips run 2 to 45 seconds at 480p, 720p or 1080p. The Prime tier is faster, costs about 40% more, and goes up to 4K.

## Common questions

**I set the key, but the agent says it is missing.**
An app sees only the variables that existed when it started. On Windows the script also reads the saved user variable, so a new key works at once. On a Mac or Linux, restart the app or terminal.

**What does a clip cost?**
On 2026-12-23, five seconds cost $0.33 at 480p, $0.65 at 720p and $1.30 at 1080p. Reference clips are billed by their length on top, an edit costs twice the length of the source, and extending bills the source as well as the new footage.

**The script was cut off. Is the money gone?**
No. The job keeps running at Venice, and `resume` fetches it for up to 24 hours. The record is in the `.json` file beside the video.

**Venice says the request is too large.**
Local files travel inside the request, about 23 MB in total at most. Shrink the clip, or give an https link to it.

**Is my material private?**
Venice passes it on anonymized, but the model's provider may keep prompts. The script asks Venice to delete its copy of the finished video once yours is saved.

## It's working if

- You hear the price before a job runs.
- The MP4 has a `.json` file beside it with the prompt, inputs, model and quote.
- After an interruption, the clip arrives without a second charge.
- No API key appears in any file, prompt or log.
