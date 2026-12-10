# Prompt templates

Fill the parts in angle brackets. `<STYLE>` is the style token and `<IDENTITY>` is the identity block, both copied word for word from the character file. `<SEED>` is the character's seed. Keep the rest of each template as written: these exact layouts were tested on MOSS.

## Contents

- [Master portrait](#master-portrait)
- [Turnaround sheet](#turnaround-sheet)
- [Labelled turnaround](#labelled-turnaround)
- [Expression sheet](#expression-sheet)
- [Outfit variant](#outfit-variant)
- [Scene, one character](#scene-one-character)
- [Scene, two characters](#scene-two-characters)
- [Non-human characters](#non-human-characters)

## Master portrait

Tool `generate_image`, `aspect_ratio` 2:3, `size` large, `seed` `<SEED>`.

```text
Full-body <STYLE> character portrait of an original character. <IDENTITY> <He/She/They> stand<s> facing the camera, relaxed, arms at <his/her/their> sides, whole body in frame from head to shoes with space above and below. Seamless light grey studio background, soft even three-point lighting, 85mm lens, sharp focus. No text, no logos.
```

## Turnaround sheet

Tool `generate_image`, `aspect_ratio` 16:9, `size` large, `seed` `<SEED>`.

```text
Professional character reference sheet of one original character, <STYLE>. Two rows of panels on a seamless light grey background, evenly spaced and aligned. Top row: three full-body views at the same scale, front view, side profile view facing <right/left>, back view, whole body from head to shoes in each. Bottom row: three head-and-shoulders close-ups, front, three-quarter view, side profile. The same character in every panel: <IDENTITY> Outfit identical in every panel. Soft even three-point studio lighting, consistent colour. No text, no labels, no logos.
```

## Labelled turnaround

Tool `generate_layout_image`, `width` 1344, `height` 768, `seed` `<SEED>`. The caption holds the style and identity; each box says only which view it is.

```json
{
  "caption": "Professional <STYLE> character reference sheet on a seamless light grey background, clean model-sheet layout, soft even three-point studio lighting, consistent colour, the same character in every panel. <IDENTITY>",
  "width": 1344, "height": 768, "seed": <SEED>,
  "items": [
    {"label": "text", "caption": "'<NAME IN CAPITALS>' in bold dark grey sans-serif capitals", "box": [40, 20, 440, 76]},
    {"label": "object", "caption": "the character, full body front view, head to shoes, arms at sides", "box": [60, 96, 320, 720]},
    {"label": "object", "caption": "the same character, full body side profile view facing <right/left>, head to shoes", "box": [360, 96, 620, 720]},
    {"label": "object", "caption": "the same character, full body back view, head to shoes", "box": [660, 96, 920, 720]},
    {"label": "object", "caption": "the same character, head-and-shoulders close-up, front view", "box": [1000, 96, 1260, 300]},
    {"label": "object", "caption": "the same character, head-and-shoulders close-up, three-quarter view", "box": [1000, 308, 1260, 512]},
    {"label": "object", "caption": "the same character, head-and-shoulders close-up, side profile", "box": [1000, 520, 1260, 724]},
    {"label": "text", "caption": "'FRONT' small grey capitals", "box": [140, 728, 240, 756]},
    {"label": "text", "caption": "'SIDE' small grey capitals", "box": [450, 728, 530, 756]},
    {"label": "text", "caption": "'BACK' small grey capitals", "box": [750, 728, 830, 756]}
  ]
}
```

Pick `<right/left>` for the side views as SKILL.md step 4 says: facing the viewer's right shows the character's own right side. Keep the three close-up boxes the same size. In testing, one large and two small close-up boxes produced four faces.

## Expression sheet

Tool `generate_layout_image`, `width` 1152, `height` 768, `seed` `<SEED>`. Replace the six expression captions with the ones the story needs, always written as what the face and hands do.

```json
{
  "caption": "<STYLE> character expression sheet on a seamless light grey background, six front-facing head-and-shoulders portraits of the same character at the same scale, soft even studio lighting, consistent colour. <IDENTITY>",
  "width": 1152, "height": 768, "seed": <SEED>,
  "items": [
    {"label": "object", "caption": "the character, calm neutral face, mouth closed", "box": [16, 16, 376, 376]},
    {"label": "object", "caption": "the character laughing hard, head tipped back, eyes squeezed shut, mouth wide open", "box": [396, 16, 756, 376]},
    {"label": "object", "caption": "the character furious, shouting, teeth bared, brows pulled down hard, face flushed red", "box": [776, 16, 1136, 376]},
    {"label": "object", "caption": "the character terrified, eyes wide open showing white all round, mouth open in a gasp, hands raised to the face", "box": [16, 392, 376, 752]},
    {"label": "object", "caption": "the character crying, tears running down the cheeks, lips trembling, brows raised in the middle", "box": [396, 392, 756, 752]},
    {"label": "object", "caption": "the character suspicious, one eyebrow raised, eyes narrowed, a slight sideways smirk", "box": [776, 392, 1136, 752]}
  ]
}
```

Use "the woman", "the man", "the fox" or similar in place of "the character" when that is clearer; MOSS followed both.

## Outfit variant

Tool `edit_image` on the master, `seed` `<SEED>`, `strength` 1.0. `<IDENTITY WITH NEW OUTFIT>` is the identity block with its outfit sentence replaced by the new outfit sentence from the character file.

```json
{
  "image_path": "characters/<slug>/images/master.png",
  "prompt": "Full-body <STYLE> character portrait. <IDENTITY WITH NEW OUTFIT> <He/She/They> stand<s> facing the camera, arms at <his/her/their> sides, whole body in frame. Seamless light grey studio background, soft even three-point lighting, 85mm lens. No text, no logos.",
  "mask_boxes": [[0, <CHIN_Y>, <WIDTH>, <HEIGHT>]],
  "max_side": <LONGEST SIDE OF THE MASTER>,
  "seed": <SEED>
}
```

`<CHIN_Y>` is the pixel row just below the chin in the master. Look at the master to find it. A `large` 2:3 master is 624x944, and in a full-body master the chin sits near row 180 (about one fifth of the height). Everything above it, the head, stays unchanged. If a hat or hood must change too, put the mask line above the hair and accept that the hair may change.

## Scene, one character

Tool `generate_image`, `aspect_ratio` 16:9, `size` large, `seed` `<SEED>`.

```text
<STYLE> cinematic still. <SETTING: place, time of day, weather, key props>. <ONE ACTION, framing (full body, waist-up, close-up) and view (front, three-quarter, profile)>. <IDENTITY WITH SCENE OUTFIT> <LIGHT: key light and colour>, <LENS>, shallow depth of field. No text, no logos.
```

Pick a view that shows the side with the locked details. A detail on the character's own right shows when the character turns to face the viewer's right, and a detail on the own left shows when the character faces the viewer's left.

## Scene, two characters

Tool `generate_layout_image`, `width` 1344, `height` 768, `seed` `<SEED of the main character>`. The first box is the whole background; then one box per character, each holding that character's identity block.

```json
{
  "caption": "<STYLE> cinematic still, <SETTING>, <LIGHT>, <LENS>. <WHAT THE TWO ARE DOING TOGETHER>.",
  "width": 1344, "height": 768, "seed": <SEED>,
  "items": [
    {"label": "object", "caption": "<SETTING in one sentence>", "box": [0, 0, 1344, 768]},
    {"label": "object", "caption": "<A: who, view and framing, e.g. a woman, three-quarter view facing right, waist-up>: <IDENTITY A>", "box": [120, 120, 620, 768]},
    {"label": "object", "caption": "<B: who, view and framing>: <IDENTITY B>", "box": [720, 100, 1240, 768]}
  ]
}
```

## Non-human characters

The same templates work for animals, creatures and robots. Change "head to shoes" to the whole body, including tail, wings or other parts ("whole body including tail in each"). Name the species, the colour of each body area, the eye colour, and one worn item (a scarf, a collar, a badge). A worn item in a strong colour stays consistent across panels more reliably than a marking on fur or skin.
