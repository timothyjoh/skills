# Venice API notes for HappyWan

Checked 2026-12-23 against Venice's docs, its live model list, and the free quote endpoint.

## Models

`happywan-` or `happywan-prime-`, followed by `text-to-video`, `image-to-video`, `reference-to-video`, `video-to-video` or `extend-video`. The live list, with allowed durations, resolutions and aspect ratios, needs no key:

```bash
curl -s "https://api.venice.ai/api/v1/models?type=video" | jq '.data[] | select(.id | startswith("happywan")) | {id, offline: .model_spec.offline, c: .model_spec.constraints}'
```

## Prices

Per second, with or without audio. The quote is what counts; these show the scale.

| Tier | 480p | 720p | 1080p | 4K |
|---|---|---|---|---|
| Standard | $0.065 | $0.13 | $0.26 | no |
| Prime | $0.088 | $0.182 | $0.364 | $0.663 |

What is billed:

- Text and frames: the output seconds.
- References: the output seconds plus the length of every reference video. Images and audio add nothing to the quote.
- Edit: twice the source length (the source, plus an output as long).
- Extend: the source length plus the new seconds. `--duration` is the new footage only.

## Input limits

| Input | Limit | Source |
|---|---|---|
| Clip for `--edit` or `--extend` | 2 to 45 seconds | quote endpoint |
| All `--ref-video` together | 45 seconds | quote endpoint |
| Images | short side 240 px or more, shape between 1:8 and 8:1 | model list |
| Prompt | 25,000 characters | model list |
| Local files in one request | about 23 MB together (20 MB passed, 26 MB got a 413) | quote endpoint |

Venice does not publish how many references HappyWan takes, or the length allowed for one reference clip or audio file. If a request breaks such a limit, the error names it.

For bigger files, pass an https URL that opens without a login. Uploading the user's media to a public host needs their agreement. Re-encoding with `ffmpeg` to a smaller size is usually enough.

## Not verified

- Whether an extended clip comes back with the source at its start or only the new footage. Check the length of the first one, and tell the user.
- Extending backward. Venice says the model can, and gives no field for it.

## Endpoints

- `POST /video/quote`: free, no key. Edit and extend need the source clip in `video_url`; references need `reference_video_total_duration`, which the queue endpoint rejects.
- `POST /video/queue`: charges, returns `queue_id`. `duration` is required except for edit, and `aspect_ratio` always.
- `POST /video/retrieve`: JSON while working, then `video/mp4` as the body. If the queue response had a `download_url`, the file is there instead.
- `POST /video/complete`: deletes Venice's copy. The script calls it after saving the file.

Docs: [queue](https://docs.venice.ai/api-reference/endpoint/video/queue), [video guide](https://docs.venice.ai/guides/media/video-generation), [HappyWan](https://docs.venice.ai/models/happywan), [Wan 3.0 guide](https://docs.venice.ai/guides/media/wan-3-0) (prompting).
