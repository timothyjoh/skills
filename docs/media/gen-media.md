## What it does

`gen-media` decides which engine makes a picture or clip that code cannot draw (a photoreal product shot, a person, a place, a detailed 3D render, live-action video, voice, music), runs it, checks the result, and saves each file with a line in `assets/generated/media.jsonl` recording the engine, model, prompt and cost.

The defining constraint is the order. Free and local first: [moss-image](./moss-image.md) for still images and [narrate](./narrate.md) or [tts-voice](./tts-voice.md) for voice, and ComfyUI when it runs on your own GPU machine: tested workflows for MOSS-Image, Z-Image Turbo and an anime model, and a MiniMax H3 workflow that turns a start frame into a 5 second clip, run by a bundled script. Paid services only when the free engine cannot do the job or you ask for one, and then always in the same order: [kie.ai](https://kie.ai), then [poyo.ai](https://poyo.ai), then [fal.ai](https://fal.ai), using the first one you have set up.

## When to reach for it

The agent reaches for it when a design job needs a generated image or clip, when you ask to generate media with kie, poyo or fal, and when [landing-page](../design/landing-page.md), [social-images](./social-images.md) or [product-demo](./product-demo.md) hand it a request. You can also type `/gen-media`. When you name HappyWan or Venice for a video, it hands over to [happywan](./happywan.md).

## Prerequisites

None for the free route beyond moss-image's own setup. Each paid service is set up by you:

| Service | Setup |
|---|---|
| kie.ai | An API key in `KIE_API_KEY`, then its official skill: `npx skills add https://kie.ai -g` |
| poyo.ai | An API key in `POYO_API_KEY`, then its MCP: `claude mcp add --transport http poyo https://api.poyo.ai/mcp --header "Authorization: Bearer $POYO_API_KEY"` |
| fal.ai | Its MCP with browser sign-in: `curl -fsSL https://fal.ai/mcp/install.sh \| bash`, or the genmedia CLI with `FAL_KEY` |

## Common questions

**Why not Higgsfield, as in the video this design set is based on?**
Its free credits do not apply through its MCP or CLI, so every agent call needs a paid plan. kie.ai, poyo.ai and fal.ai charge per call through official agent tooling.

**How does it use ComfyUI?**
Through `scripts/comfyui-run.mjs` and the workflows in `comfyui/workflows/`, tested on a Windows machine with ComfyUI 0.46. The script fills the nodes titled POSITIVE, NEGATIVE, LATENT, SAMPLER, SAVE and REFERENCE, queues the job, waits and saves the image or video; it never clears the queue. The MiniMax H3 video workflow takes about 25 minutes per 5 second clip at 1344x768 (11 at 960x544) and nearly all of a 128 GB machine's memory. In a blind test MOSS-Image beat Z-Image Turbo on every realistic sheet and frame but took five times as long, so Z-Image drafts and MOSS renders keepers; the anime model is for manga and anime only. The README beside the workflows has the settings, timings and test results, and how to add your own workflow.

**Does it ask before spending credits?**
No. It reports the provider, the model and the cost the provider gave after each run. It moves to a paid service only when the free one cannot do the job or you asked for one.

## It's working if

- A job the free engine can do never reaches a paid service.
- Every saved file has a line in `media.jsonl`.
- A real product in a generated image looks exactly like its photo.
- No API key appears in any file, prompt or log.
