# ComfyUI workflows

Tested API-format workflows for a local ComfyUI server, run with [`../scripts/comfyui-run.mjs`](../scripts/comfyui-run.mjs). Each one was tested on a Windows machine with ComfyUI 0.46 on 2026-12-10 and 2026-12-11, and checked again with the runner on 2026-12-11. Times are ComfyUI execution seconds on that machine, which shared its GPU with other jobs during the tests, so treat them as a range, not a promise.

| File | Model files (ComfyUI folder) | For | Size | Steps | cfg | Sampler / scheduler | Seconds per image | Titled nodes |
|---|---|---|---|---|---|---|---|---|
| `workflows/moss-image.api.json` | `moss_image_sft_int8_convrot.safetensors` (diffusion_models), `qwen3.5_9b_w4a8_gptq.safetensors` (text_encoders), `flux2-vae_small.safetensors` (vae) | Realistic keepers: character sheets and start frames | 1360x768 | 25 | 2.5 | er_sde / simple | 135 to 200 (16 images), 149 in the runner check | POSITIVE, NEGATIVE, LATENT, SAMPLER, SAVE |
| `workflows/moss-image-edit.api.json` | the three MOSS files above, plus `moss_image_edit_lora_rank_64_bf16.safetensors` (loras) | A new shot of a person from a reference image, with partial identity hold | 1360x768 | 30 | 4 | euler / normal | 202 to 213 (3 images), 248 in the runner check | REFERENCE, POSITIVE, NEGATIVE, LATENT, SAMPLER, SAVE |
| `workflows/z-image-turbo.api.json` | `z_image_turbo_int8_convrot.safetensors` (diffusion_models), `qwen_3_4b.safetensors` (text_encoders), `ae.safetensors` (vae) | Quick realistic drafts, western cartoon, 3D animated-feature look | 1344x768 | 8 | 1 | res_multistep / simple | 30 to 34 (16 images), 42 in the runner check | POSITIVE, NEGATIVE, LATENT, SAMPLER, SAVE |
| `workflows/z-image-turbo-distill-lora.api.json` | the three Z-Image files above, plus `z_image_turbo_distill_patch_lora_bf16.safetensors` (loras) | Only as a base for stacking another Z-Image Turbo LoRA | 1344x768 | 8 | 1 | res_multistep / simple | 35 to 43 (4 images), not run in the runner check | POSITIVE, NEGATIVE, LATENT, SAMPLER, SAVE |
| `workflows/illustrious-anime.api.json` | `WAI-NSFW-illustrious-v8.0.safetensors` (checkpoints) | Manga and anime looks only | 1344x768 | 28 | 6 | euler_ancestral / normal | 32 to 46 (12 images), 40 in the runner check | POSITIVE, NEGATIVE, LATENT, SAMPLER, SAVE |

## MOSS-Image (`moss-image.api.json`)

Use it for images you mean to keep. In a blind-scored bake-off on 2026-12-11 (3 character sheets and 5 start frames, two seeds each, judged without knowing the engine), MOSS-Image beat Z-Image Turbo on every item: sheets averaged 3.61 against 3.17, frames 4.10 against 3.45. It costs about 135 to 200 seconds per image against Z-Image's 30 to 34, so draft with Z-Image and render the keeper with MOSS.

Neither engine reliably draws exactly four views on a turnaround sheet. Both often drew five figures for a four-view prompt, so check the count and reroll or crop.

16:9 is 1360x768. Settings: 25 steps, cfg 2.5, er_sde with the simple scheduler, MOSS-Image SFT int8 with the Qwen3.5-9B text encoder and the small FLUX.2 VAE.

## MOSS-Image edit (`moss-image-edit.api.json`)

It takes a reference image (the REFERENCE LoadImage node, filled by `--image`), scales it to 1 megapixel, and feeds it through TextEncodeMOSSImageEdit in the Moss-Image-Edit format, with the MOSS edit LoRA at 1.0 and skip-layer guidance on single layer 22. The output size comes from the LATENT node, not from the reference. Settings (30 steps, cfg 4, euler / normal) were copied from earlier successful edit runs on the same server, not from a model card.

It held identity only partly in the 2026-12-11 test (a start frame made from a MOSS character sheet, two seeds): one seed kept the hair streak, hair colour and long coat with a plausible face, the other lost the streak and the face; neither kept the pendant or the worn elbows. The plain MOSS text prompt already got the streak and coat, so the reference added little. A later single run with the runner (a different sheet as reference, a prompt that names every identity detail, seed 7) kept the streak, pendant, coat with pale forearms, shirt and boots, with a face that looked younger than the sheet's, so one good result is possible but not reliable. Write the identity into the prompt as well ("keep this exact woman: ..."). The `image_strength` input does nothing in the Moss-Image-Edit format: 1.0 and 1.6 gave identical pixels (the node's tooltip says it applies only to the ai-toolkit edit formats or when no VAE is connected), so do not tune it. Untested ideas for a stronger hold: an ai-toolkit edit format, or a face crop as a second reference.

## Z-Image Turbo (`z-image-turbo.api.json`)

The fast engine: 8 steps at cfg 1 with res_multistep / simple, the ComfyUI template's settings. Use it for quick realistic drafts and for looking at many prompt variants before a MOSS render. In the stylized looks test it was also the best engine for the western 2D cartoon look (bold outlines and flat colour from plain words) and the 3D animated-feature look (scored 5 of 5 on both subjects, where both Illustrious checkpoints failed). Give it prose prompts, not tags. 16:9 is 1344x768.

## Z-Image Turbo with the distill LoRA (`z-image-turbo-distill-lora.api.json`)

The same graph with `z_image_turbo_distill_patch_lora_bf16` at 1.0 on a LoraLoaderModelOnly. On plain Z-Image Turbo it made results worse in 3 of 4 paired tests: crunchier textures and broken small objects. The patch exists to keep 8 steps at cfg 1 working when another Z-Image Turbo LoRA is stacked on top (DiffSynth-Studio/Z-Image-Turbo-DistillPatch model card). Use this file only as the base for a character or style LoRA, and add that LoRA after the patch.

## Illustrious, WAI v8 (`illustrious-anime.api.json`)

For manga and anime only. In the stylized looks test (four looks, two subjects, three engines, seed 33) WAI-illustrious v8 gave the only convincing black and white screentone manga and the crispest TV cel shading. Z-Image tied it on anime and followed prompts better, and Z-Image is better for western cartoon and the 3D feature look. Illustrious-XL v2.0 was tested too and lost or tied every look at twice the time, so it has no workflow here; it stays installed on Compy-z13 for other uses.

Settings: CheckpointLoaderSimple with the checkpoint's own VAE, KSampler euler_ancestral / normal, 28 steps, cfg 6, about 1 megapixel at SDXL buckets (1344x768 for 16:9, 832x1216 for portrait). There is no CLIPSetLastLayer node because ComfyUI's SDXL encoder already uses the penultimate CLIP layer (`comfy/sdxl_clip.py`).

Source: the Civitai model page's top-level description (`https://civitai.com/api/v1/models/827184`) gives Euler a, cfg 5 to 7, 15 to 30 steps (25 to 40 in the older v5 to v15 manual), a size above 1024x1024, and the quality prefix and negative below. That text is not specific to v8.0 (the v8.0 entry has no description), and it states no scheduler or clip skip.

WAI wants danbooru-style tags in this order:

`<style tags>, masterpiece, best quality, amazing quality, general, <subject tags>`

Base negative:

`bad quality, worst quality, worst detail, lowres, nsfw, explicit, text, watermark, signature, artist name, logo, speech bubble, bad anatomy, bad hands, extra fingers`

| Look | Style tags | Add to the negative |
|---|---|---|
| Manga | `monochrome, greyscale, manga, comic, screentone, halftone, hatching (texture), ink, bold lineart` | `color, colorful, 3d, realistic, photo` |
| Anime | `anime screencap, anime coloring, cel shading, key visual, painted background, detailed background` | `3d, realistic, photo, monochrome, sketch` |
| Western cartoon (Z-Image does this better) | `(toon (style):1.3), (western comics (style):1.2), cartoon, (thick outlines:1.2), flat color, (dot eyes:1.2), simple face, (exaggerated proportions:1.2), big head, long limbs, no shading, tv animation` | `(anime:1.3), anime coloring, moe, detailed eyes, big eyes, realistic, photo, 3d, gradient, shading, sketch` |
| 3D animated feature | none worked; use Z-Image | |

Known limits: prompt following is weak (in 16 scenes neither Illustrious checkpoint drew the woman polishing the lighthouse lens), turnarounds come out as three views rather than four, WAI often adds a floating black ribbon with eye shapes that a negative did not remove, and the tag `blender (medium)` is read literally (a kitchen blender appeared).

## Run one

ComfyUI must be running (default `http://127.0.0.1:8188`, or set `COMFYUI_URL` or pass `--url`) with the model files above in its model folders. Node 20, no packages.

```sh
node skills/media/gen-media/scripts/comfyui-run.mjs skills/media/gen-media/comfyui/workflows/z-image-turbo.api.json \
  --prompt "Photorealistic film still, 35mm. A red bicycle against a whitewashed wall." \
  --seed 7 --width 1344 --height 768 --out bicycle.png --log media.jsonl

node skills/media/gen-media/scripts/comfyui-run.mjs skills/media/gen-media/comfyui/workflows/moss-image-edit.api.json \
  --image sheet.png --prompt "Keep this exact woman: ... She stands on a wet pier at night." --out pier.png
```

Options: `--negative`, `--seed`, `--width` and `--height`, `--image` (uploaded to `/upload/image` and put in the REFERENCE node), `--timeout` in seconds (default 1800), `--log` to append one JSON line per image. The runner queues the job and waits; it never interrupts or clears the server's queue, so a busy server just means a longer wait.

## Add a workflow

1. Build and test the graph in the ComfyUI editor.
2. Set the title (right-click a node, Title) of the nodes the runner fills: POSITIVE and NEGATIVE on the text encoders, LATENT on the empty latent, SAMPLER on the KSampler (it sets `seed` or `noise_seed`), SAVE on SaveImage, and REFERENCE on a LoadImage if the workflow takes an input image. Each title must appear once. A workflow only needs the titles for the options you will pass.
3. Export with Save (API) and save it here as `<name>.api.json`. Keep model file names; take out anything tied to one machine or person (absolute paths, user names, keys, private prompts).
4. Run it once with the runner and look at the output, then add a row to the table above with its model files, settings and measured seconds.
