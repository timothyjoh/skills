---
name: nosepilot
description: Make images in the Nosepilot style, angular posterized flat-color vector comic art (no outlines, 3-5 flat tones per hue, wildly exaggerated whimsical caricatures with noses of mixed sizes), as a comic page on white, a comic page on black, or a single spot figure. Generates through OpenAI image generation in Codex, or prints a ChatGPT-ready prompt. Use when the user says "nosepilot", asks for this look, or wants existing characters drawn in it.
---

# Nosepilot style

The style comes from Alex Sacui's graphic novel Nosepilot (alexsacui.com/launch/nosepilot, pages 1-117). The prompts describe the look and never name the artist. [style.json](style.json) is the single source of truth for the prompt text; [scripts/nosepilot.py](scripts/nosepilot.py) assembles it. Run the script from this skill's folder as `scripts/nosepilot.py`.

The images in `refs/` were made with this skill and are used only as style references; see [refs/SOURCE.md](refs/SOURCE.md).

## Prerequisites

- `python3` (standard library only).
- One image route: T3 Code with a `codex` provider, or the `codex` CLI signed in (its built-in image generation needs no API key), or a ChatGPT account for the copy-paste route.

GPT Image 2 (behind all three routes) is still the best model for this style. When images must be made locally, MOSS-Image is adequate: it gets about 70% of the look, sent the prompt from `scripts/nosepilot.py prompt` with `--refs 0` (see "Local engines" in [NOTES.md](NOTES.md)).

## Layouts

| Layout | Use for |
|---|---|
| `page` (default) | Comic page on white: 5-7 skewed panels, warm yellow-to-maroon palette with one cool panel, a figure floating outside the panels |
| `spot` | One figure group alone on white, 3-4 tones of one hue |
| `black` | Comic page on black gutters, one jewel-tone color family per panel |

## Steps

1. **Brief.** Take the subject from the request and pick the layout. Options: `--refs N` (the first N style reference images for the layout from `refs/`, default 1; 3 gives slightly livelier faces; page has 6, spot 6, black 7), `--orientation portrait|landscape|square` (default portrait), `--palette "..."` (replaces the layout's palette), `--noses mixed|huge` (default mixed: small, medium and large noses side by side, none enormous; use huge only when the user asks for the full caricature). To choose a size for one figure, name it in the subject ("a captain with a long pointed nose"). For existing characters, describe their look in the subject and add `--char <image>` (a photo, toy or drawing of them; repeatable): it is attached after the style refs as a costume reference. Name every creature in the subject. Save to the folder the user names, else `./nosepilot/` with a short slug filename. Done when every image has a layout, a subject and an output path.
2. **Generate**, by the first route that is available:
   - **In T3** (the `delegate_task` tool exists): get the prompt and reference paths with `python3 scripts/nosepilot.py prompt <layout> "<subject>" --json [options]`. Call `delegate_task` with target provider `codex` (model from `orchestrator_capabilities`, reasoning effort low). Tell the child to use its built-in image generation tool with the prompt exactly as given, attach the reference images, and copy the PNG to the output path byte for byte: it must not resize, crop or pad. Several images can go in one child task.
   - **`codex` CLI on PATH:** `python3 scripts/nosepilot.py gen <layout> "<subject>" --out <path.png> [options]`. About one minute per image; run several in parallel with `&` and `wait`. It writes `<path.png>.json` with the prompt and refs.
   - **Neither:** run the same script with `chatgpt` instead of `gen` and give the user its output: the reference images to attach and the prompt to paste into ChatGPT.
3. **Check** every image by eye against the reference images for its layout in `refs/`. The target: flat tones; big heavy masses carved by sharp tone shapes; no outlines or gradients; noses of different sizes and shapes, none longer than half the head (unless `--noses huge`), slit, dot or closed eyes, brows raised; varied bewildered, startled, dreamy or delighted faces, whimsical rather than angry. If an image drifts, regenerate it once with one fix from [NOTES.md](NOTES.md), then report it. Done when every image has passed or been retried once.

Report the file paths and the route used. Show the images inline.
