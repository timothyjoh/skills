## What it does

`gen-media` decides which engine makes a picture or clip that code cannot draw (a photoreal product shot, a person, a place, a detailed 3D render, live-action video, voice, music), runs it, checks the result, and saves each file with a line in `assets/generated/media.jsonl` recording the engine, model, prompt and cost.

The defining constraint is the order. Free and local first: [moss-image](./moss-image.md) for still images and [narrate](./narrate.md) or [tts-voice](./tts-voice.md) for voice, and ComfyUI for images and video when it runs on your own GPU machine (not yet tested from this skill). Paid services only when the free engine cannot do the job or you ask for one, and then always in the same order: [kie.ai](https://kie.ai), then [poyo.ai](https://poyo.ai), then [fal.ai](https://fal.ai), using the first one you have set up.

## When to reach for it

The agent reaches for it when a design job needs a generated image or clip, when you ask to generate media with kie, poyo or fal, and when [landing-page](../design/landing-page.md), [social-images](./social-images.md) or [product-demo](./product-demo.md) hand it a request. You can also type `/gen-media`.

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

**Does it ask before spending credits?**
No. It reports the provider, the model and the cost the provider gave after each run. It moves to a paid service only when the free one cannot do the job or you asked for one.

## It's working if

- A job the free engine can do never reaches a paid service.
- Every saved file has a line in `media.jsonl`.
- A real product in a generated image looks exactly like its photo.
- No API key appears in any file, prompt or log.
