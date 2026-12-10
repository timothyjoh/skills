## What it does

`character-sheet` turns the characters in a story into reference material for the local MOSS-Image model. For each character it writes a character file (story facts, 3 to 5 locked details, one identity paragraph, outfits and a seed), then makes a master portrait, a turnaround sheet (front, side and back, plus three close-ups), an expression sheet, outfit variants and scene images. The method is adapted from [AI Samson's 360 character reference guide](https://delightfuldesignstudio.com/character-360-prompts/character-360-prompts/), which was written for GPT Image and Seedance.

The defining constraint: MOSS cannot take a reference image for a new picture, so consistency comes from text and seeds. The identity paragraph is copied word for word into every prompt, every image of a character uses the same seed, and every call is saved to a `prompts.json` batch file. The same arguments and seed give a byte-identical image, so that file rebuilds the whole set.

## When to reach for it

The agent reaches for it when you ask for a character sheet, a turnaround, a character bible, consistent characters, or character designs from a story or chapter. You can also type `/character-sheet`. For a single image with no character to keep consistent, use [moss-image](./moss-image.md) directly. For a 360 video or video scenes, it hands off to [gen-media](./gen-media.md), because MOSS makes stills only.

## Prerequisites

The [moss-image](./moss-image.md) skill installed beside this one, with MOSS set up on an Apple Silicon Mac.

## What it learned about MOSS

Tests in December 2026 set the rules the skill follows:

- MOSS reads a bare "left" or "right" from the viewer's side. Writing "her own right" puts the detail on the character's right. The skill always writes "own left" or "own right".
- A whole six-panel turnaround in one image keeps the face, hair and outfit consistent. Six separate images do not match as well.
- Thin scars and single small markings often disappear at sheet scale. Bold, high-contrast details (a white streak, an eye patch, a bright scarf) hold.
- Expression names give similar faces. Saying what the face does ("brows pulled down hard, teeth bared") gives distinct expressions.
- In profile, a detail on the far side tends to jump to the near side. Turning the side view toward the detail ("facing right" for a detail on the character's own right) fixed it in a retest.
- Inpainting below the chin of the master changes the outfit and keeps the head pixel for pixel.

## Common questions

**I already cast the story. Does it start over?**
No. In a story folder where you picked actors with `casting`, each character starts from the actor you chose: the same description, the same seed, and the casting sheet as the first turnaround. It then makes one sheet per outfit the story needs.

**Will the face be identical in every scene?**
Close, not identical. MOSS draws from the text each time. Only images made by inpainting the master keep its exact face. For exact faces in new scenes, use a paid engine that takes reference images, through `gen-media`.

**What if the story does not describe a character's clothes?**
The agent chooses clothes that fit the story, marks each invented fact `(invented)` in the character file, and lists them in its report for you to correct.

**How do I make the same images again later?**
Run the `moss-image` script with `--batch` on the character's `prompts.json`, from the folder that holds `characters/`. With the same moss-image-mac version, the images come out byte for byte the same.

## It's working if

- Each character has a `characters/<slug>/character.md` with an identity paragraph and a seed, and a `prompts.json` that lists every kept image.
- Every prompt for a character contains the same identity paragraph, word for word.
- Side details say "own left" or "own right", and they land on the correct side in the front views.
- The report names any detail that is still wrong instead of hiding it.
