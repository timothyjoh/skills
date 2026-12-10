# Character file format

One file per character at `characters/<slug>/character.md`. `<slug>` is the character's name in lower case with hyphens (`mara-venn`). The identity block is the part that every prompt copies, so write it once with care and then never change it without regenerating the sheets.

## Template

````markdown
# <Name>

Source: <story title>, <chapters or pages where the character appears>
Style token: <photorealistic | 3D animated feature film style | ...>
Seed: <seed of the kept master>
Alternative seed: <seed used when the main seed failed a check, or none>

## Story facts

- <fact> ("<short quote>", ch. <n>)
- <fact> (invented)

## Locked details

1. <detail, with "own left" or "own right" where it has a side>
2. ...
3. ...

## Identity block

```text
<One paragraph, in this order: who (age, kind, role), build, hair, face, eyes and skin, locked details, then the default outfit sentence.>
```

## Outfits

- default: <the outfit sentence used in the identity block>
- <name>: <one sentence that replaces the default outfit sentence>

## Images

| File | Tool | Seed | Notes |
|---|---|---|---|
| images/master.png | generate_image | <seed> | |
| images/turnaround.png | generate_image | <seed> | |
````

## Worked example

Tested on MOSS in December 2026. The streak and pendant held in every image; the thin eyebrow scar was too small to see at sheet scale, which is why the rules ask for bold details.

````markdown
# Mara Venn

Source: test character, no story
Style token: photorealistic
Seed: 4242
Alternative seed: none

## Locked details

1. One white streak in the hair on her own right side of her parting
2. A brass compass pendant on a leather cord
3. A long navy oilskin coat with an orange lining
4. A thin pale scar through her own right eyebrow

## Identity block

```text
A woman, about 30, a lighthouse keeper. Shoulder-length wavy dark auburn hair with one white streak on her own right side of her parting. Oval face, grey-green eyes, freckles, weathered skin. A thin pale scar cuts through her own right eyebrow. A brass compass pendant on a leather cord at her chest. She wears a long navy oilskin coat with an orange lining, a cream cable-knit sweater, dark grey wool trousers and brown leather lace-up boots.
```

## Outfits

- default: She wears a long navy oilskin coat with an orange lining, a cream cable-knit sweater, dark grey wool trousers and brown leather lace-up boots.
- sunday: She wears a fitted dark green wool dress to mid-calf with long sleeves and a narrow brown leather belt, black wool tights and brown leather lace-up boots.
````

## prompts.json

A JSON list in call order, the batch format of the `moss-image` script. Put the master first, because later `edit_image` calls read it. Every `args` sets `seed`.

```json
[
  {"tool": "generate_image", "args": {"prompt": "Full-body photorealistic character portrait of an original character. A woman, about 30, ...", "aspect_ratio": "2:3", "size": "large", "seed": 4242}},
  {"tool": "generate_image", "args": {"prompt": "Professional character reference sheet of one original character, photorealistic. ...", "aspect_ratio": "16:9", "size": "large", "seed": 4242}},
  {"tool": "edit_image", "args": {"image_path": "characters/mara-venn/images/master.png", "prompt": "...", "mask_boxes": [[0, 180, 624, 944]], "max_side": 944, "seed": 4242}}
]
```

The `...` stand for the full prompt text. In the real file, write every prompt out in full, so the file works without the character file.
