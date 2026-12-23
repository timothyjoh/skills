---
name: happywan
description: Generate video clips with sound (2 to 45 seconds, up to 1080p, or 4K on Prime) with the HappyWan models on the paid Venice API, from any mix of a text prompt, a first or last frame, reference images, reference videos and reference audio, and edit or extend an existing clip. Prices every job before paying, waits for it, and saves the MP4. Use when the user names HappyWan or Venice for video, or asks to continue, resume or price a HappyWan job. For a request that names no engine, use gen-media.
metadata:
  hermes:
    tags: [video, video-generation, image-to-video, video-to-video, paid, cloud, venice]
    related_skills: [gen-media, shot-prompts, film-bible, cut-review]
---

# HappyWan on Venice

Text, images, clips and audio in, one MP4 out. `scripts/happywan.mjs` picks the model from the inputs, gets a free quote, queues the job, waits, and saves the file. Queueing charges the user's Venice account.

## Setup

| What | Notes |
|---|---|
| `VENICE_API_KEY` | From [venice.ai/settings/api](https://venice.ai/settings/api). Environment variable only: never write it into a file, prompt or command line. Quotes work without it. |
| Node 18 or newer | No packages to install. |
| `ffprobe` (ffmpeg) | Only to price jobs with `--ref-video`, and to check results. |

Resolve the script from this skill folder, not the caller's working directory. `node scripts/happywan.mjs check` is free: it proves the key works and prints the balance. If the key is missing or rejected, tell the user and stop. On Windows the script also finds a key saved as a user environment variable after the agent app started; elsewhere, the app must restart first.

## Choose the inputs

| The user has | Flags | Model |
|---|---|---|
| Only an idea | `--prompt` | text-to-video |
| A picture the clip must open or close on | `--image`, `--last-frame`, or both | image-to-video |
| People, products, places, movement or a voice to carry into a new shot | `--ref-image`, `--ref-video`, `--ref-audio`, each repeatable and mixed freely | reference-to-video |
| A clip to change | `--edit`, plus optional `--ref-image` and `--ref-audio` | video-to-video |
| A clip to continue | `--extend` | extend-video |

`--image` is shown exactly as the first frame. `--ref-image` lends its subject, framed however the prompt says. When the user gives a picture and it is unclear which they mean, ask. The rows cannot be combined in one job; `--ref-audio` needs a reference image or video beside it.

Add `--prime` to any row for the faster tier, which costs about 40% more and is the only one with 4K and `--hdr` (4K only).

## Run a job

1. **Write the prompt.** Follow [Prompts](#prompts). Put a long one in a file and pass `--prompt-file`.
2. **Quote it**, with the same flags the run will use:

   ```bash
   node scripts/happywan.mjs quote --prompt-file shot.txt --ref-image hero.png --ref-video move.mp4 --duration 8
   ```

3. **Agree the price.** Tell the user the quote. When they asked for this clip and it is $2 or less, go on. Above $2, or for a batch whose quotes add up to more than $2, get their yes first, then pass `--max-cost` with the quoted amount. Never raise `--max-cost` without that yes.
4. **Run it** in the background, or with the longest timeout the host allows, since clips take minutes:

   ```bash
   node scripts/happywan.mjs run --prompt-file shot.txt --ref-image hero.png --ref-video move.mp4 --duration 8 --out clips/shot-01.mp4
   ```

   Stdout is the saved path. `clips/shot-01.mp4.json` beside it records the model, prompt, inputs, quote and queue ID.
5. **Check the clip.** `ffprobe` shows the expected length and, unless `--no-audio`, an audio stream. Extract a few frames with `ffmpeg` and look at them: right subject, references recognizable, nothing garbled. Say what you could not judge, such as the sound.

Report the file, model, quoted cost and anything wrong with the clip. A retake is a new charge, so propose the prompt change and the price instead of rerunning unasked.

## If it stops

The job is paid for once it is queued, whatever happens to the script. **Never repeat `run` for a job that was queued.**

- Interrupted, timed out or offline: `node scripts/happywan.mjs resume --out clips/shot-01.mp4`. Venice forgets a job after 24 hours.
- "did not answer the queue call": the charge is unknown. Ask the user to check their Venice usage before trying again.
- Failed after queueing: the message says whether the charge was refunded. A content rejection will not pass on a retry of the same prompt; use the suggested prompt if there is one, or change it with the user.
- Rejected before queueing (400, 413, 422): nothing was charged. The message names the field to fix.

## Options

- `--duration` 2 to 45 seconds, default 5. Not for `--edit`, which keeps the source's length.
- `--resolution` `480p`, `720p` or `1080p` (default), and `4k` with `--prime`. Offer 480p while the prompt is still being worked out: it costs a quarter of 1080p.
- `--aspect` `16:9` (default for text and references), `9:16`, `1:1`, `4:3`, `3:4`, `21:9`, or `adaptive`, which follows the input and is the default for frames. Edit and extend take only `adaptive`.
- `--no-audio` for a silent clip, at the same price.

Read [references/venice-api.md](references/venice-api.md) for prices, input limits, and what to check when Venice changes the models or a request fails in a way this page does not cover.

## Prompts

Venice publishes no HappyWan prompt guide. These habits come from its guide to the related Wan 3.0, so treat them as a starting point:

- Name each reference where it belongs: `@Image1` is the first `--ref-image`, `@Image2` the second, `@Video1` and `@Audio1` count the same way. "The woman from @Image1 walks as the camera moves like @Video1."
- Time the beats: `0-3s: ... 3-8s: ...`.
- Name camera moves plainly: `slow push-in`, `static camera`, `one slow orbit`.
- Put dialogue in double quotes and say who stays silent. Describe the sound, and write exclusions such as `no music` into the prompt.
- With `--image`, describe the motion, not the picture.
- With `--edit`, name the change and what must stay the same.
- With `--extend`, say what happens next. To add footage before the clip, say so in the prompt; there is no separate setting.

Inputs are sent to Venice, which passes them on anonymized; the model's provider may keep prompts. Say so before sending private material. No real person's likeness without their consent.
