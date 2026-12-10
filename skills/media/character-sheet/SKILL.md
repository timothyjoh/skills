---
name: character-sheet
description: Turn the characters in a story, script or brief into character reference sheets and fixed prompts that make the same character again and again with the local MOSS-Image model. Writes one character file per character (identity block, locked details, outfits, seed), then makes a master portrait, a turnaround sheet (front, side, back and three close-ups), an expression sheet, outfit variants and scene images, and saves every call as a batch file that rebuilds the images exactly. Use when the user asks for a character sheet, character reference, model sheet, turnaround, character bible, consistent characters, the same character across images, character designs from a story or chapter, or prompts that keep a character consistent in MOSS, or when a screenplay story folder needs sheets for its cast actors, one per outfit.
metadata:
  origin:
    author: AI Samson
    url: https://delightfuldesignstudio.com/character-360-prompts/character-360-prompts/
---

# Character sheets for MOSS

A story goes in. For each character, a character file, a set of reference sheets and a batch file of exact prompts come out. Anyone can run the batch file later and get the same images, byte for byte.

The method comes from AI Samson's 360 character reference guide (credited above), written for GPT Image and Seedance: lock a few recognisable details, make one master image, build a sheet from it, and repeat the same character wording in every later prompt. This skill adapts the still-image part of that method to MOSS-Image. MOSS takes no reference image for new pictures, so consistency comes from three things: the same identity text, word for word, in every prompt; a fixed seed; and inpainting on the master when the face must stay exactly the same.

## Prerequisites

- The `moss-image` skill installed beside this one, with a working MOSS install. Call the Skill tool with `moss-image` and follow its step 1 (check the install) before the first image. It also explains the tools and arguments used below.
- **MCP route:** if the session has the `moss-image` MCP tools (`generate_image` and others), call them directly.
- **Script route:** otherwise use `../moss-image/scripts/moss-image.sh` relative to this skill folder. Override the path with `CHARACTER_SHEET_MOSS=<path to moss-image.sh>`.
- Apple Silicon only, because MOSS is.

## What MOSS does with character prompts

These are measured results (MOSS-Image-SFT 4-bit, moss-image-mac, December 2026). They decide the rules in the steps below.

| Behaviour | Rule that follows |
|---|---|
| The same tool, arguments and seed give a byte-identical PNG. | Record every call. The batch file is the source of truth for repeatable results. |
| Bare "left" or "right" is read from the viewer's side. "Her own right" is read from the character's side (correct in every test). | Always write "his own left", "her own right", "their own left". Never a bare side word. |
| Different seeds with the same identity text give nearly the same face. | The identity block does most of the work. The seed fixes the rest. |
| A six-panel turnaround in one prompt keeps face, hair and outfit consistent across panels. | Make sheets as one image, not as six separate images. |
| Thin or small details (a fine scar, a white sock on one paw) often disappear or spread. | Lock bold, large, high-contrast details. Check each one on every image. |
| In three-quarter and profile views, a detail on the hidden side can jump to the visible side. | In scenes, choose a pose that shows the side with the key details, and check sides. |
| Emotion names ("angry", "afraid") give weak, similar faces. Physical descriptions ("brows pulled down hard, teeth bared") give distinct ones. | Describe what the face does, panel by panel. |
| `edit_image` with a mask over the body keeps the head pixel for pixel. | Use it for outfit changes and any image where the face must be exact. |
| Two characters in one layout image, each in their own box, do not swap traits. | Give each character its own box and its own identity block. |

## 1. Read the story and build the cast

Read the whole source. List every character who needs a sheet. If the user named characters, do only those. Otherwise take the named characters who appear in more than one scene, and say which minor characters you skipped.

For each character, collect what the text says about them: age, kind (human, animal, robot), build, face, hair, eyes, skin, marks, clothes, and objects they carry. Keep a short quote or a chapter reference for each fact.

Fill gaps yourself, with choices that fit the story's setting and period. Mark each invented fact `(invented)` in the character file. Do not stop to ask about gaps; the user corrects them after seeing the first sheet.

### From a story folder

When the folder holds a `story.json` from the `screenplay` skill, take the cast, facts and outfits from it instead of re-reading the source. Every character with outfits gets a sheet. Each outfit's `id` is its name, and the first outfit is the default.

When `casting/casting-options.json` (from the `casting` skill) names a chosen actor for the character, start from that actor:

- **Identity block:** the chosen actor's `identity`, word for word. The actor is `chosen.actor` in round `chosen.actor_round`. Do not reword it. If it must change, say that the casting sheet no longer matches, or re-cast.
- **Seed:** the `seed` in that actor's `call.args`. Skip the three-seed search in step 3, and make the master with this seed.
- **Default turnaround:** the casting sheet is already this character's turnaround in the default outfit, with the same template, identity and seed. Copy it to `images/turnaround.png`, and put its call in `prompts.json`. Do not draw it again.

Make one turnaround sheet per outfit. For each outfit after the default, make `images/turnaround-<outfit id>.png`: the identity block with its outfit sentence replaced by that outfit's sentence. Make the outfit variant on the master (step 4) per outfit too, as `images/outfit-<outfit id>.png`.

An outfit with `"changes_head": true` (a haircut, an injury, a wig, a hood) changes the head, so an outfit variant that keeps everything above the chin is wrong. For it:

1. Write a new identity block. Take out the hair sentence and any locked detail the change removes, then put in the outfit sentence, which describes the new look. Keep the hair colour: when the outfit sentence names a plainer one ("brown" for an actor cast as auburn-brown), use the actor's colour in it. Without that, MOSS drew the cut hair a different colour in testing.
2. Make a new master from that block with `generate_image` and the character's seed. Then make its turnaround.
3. Save the block in the character file under Outfits as `<id> (changes head)`, written out in full.

## 2. Write the character file

Write one file per character at `characters/<slug>/character.md`, in the folder the user names or in the current project. Read [references/character-file.md](references/character-file.md) for the format. The file holds:

- **Style token:** one phrase used at the start of every prompt for this project, for example `photorealistic` or `3D animated feature film style`. All characters in one story use the same token.
- **Locked details:** 3 to 5 details a viewer would recognise from across a room, each with its side written as "own left" or "own right". Prefer large, high-contrast details. A detail the story makes important but that is small (a ring, a thin scar) can stay, but make it bolder in words ("a thick pale scar") and expect to check it.
- **Identity block:** one paragraph that describes the character completely, in this order: who (age, kind, role), build, hair, face, eyes and skin, locked details, then the default outfit (top, bottom, shoes, accessories, with colours and materials). This paragraph is copied word for word into every prompt. Never retype or paraphrase it; copy it from the file.
- **Outfits:** the default outfit plus each outfit the story needs, each written as one sentence that can replace the outfit sentence in the identity block.
- **Seed:** filled in at step 3.

## 3. Make and pick the master portrait

Generate the master portrait from the template in [references/prompt-templates.md](references/prompt-templates.md) (`generate_image`, 2:3, `size` large) with three different seeds (any integers, for example 101, 202 and 303). Look at all three. Keep the one where every locked detail is present and on the correct side, the whole body is in frame (shoes included), and there is no text. Write its seed into the character file, and list the rejected seeds in its Images table. Use the kept seed for every later image of this character.

If none of the three passes, change the wording of the failing detail (bigger, bolder, more specific), then try three more seeds. Update the identity block before you continue, so all later prompts use the fixed wording.

## 4. Make the sheets

Use the templates in [references/prompt-templates.md](references/prompt-templates.md). Each template shows where the identity block goes.

1. **Turnaround sheet** (`generate_image`, 16:9, `size` large): two rows, three full-body views on top (front, side profile, back) and three head-and-shoulders close-ups below (front, three-quarter, side profile). About 15 seconds.
2. **Labelled turnaround** (optional, `generate_layout_image`, 1344x768): the same views with the character's name and view labels drawn as text. Use it when the user wants a sheet to share or print. Give each panel a box of equal size. Uneven boxes make MOSS draw extra panels. About 35 seconds.
3. **Expression sheet** (`generate_layout_image`, 1152x768): six equal boxes, each with its own caption that describes the face in physical terms. Pick expressions the story needs.
4. **Outfit variants** (`edit_image` on the master): mask everything below the chin with `mask_boxes`, and give a prompt with the identity block where the outfit sentence is replaced. The head stays exactly the same. Then make a turnaround for the new outfit if the story needs one.

In the turnaround and labelled templates, set the side view to face the viewer's right when the most important side detail is on the character's own right, and the viewer's left when it is on the own left. A figure facing the viewer's right shows its own right side.

Make the turnaround first and check it before the other sheets. If the turnaround is wrong, everything after it is wrong too.

## 5. Make scene images on request

For a scene from the story, use the scene template: setting, time and light first, then the character's identity block with the outfit for that scene, then pose and framing. For two or more characters, use `generate_layout_image` with one box per character and that character's identity block as the box caption. Keep scenes to one clear action. Use the character's seed for a one-character scene; for a multi-character scene, use the seed of the character who matters most in it and record it.

A scene image matches the sheet closely but not exactly, because MOSS gets no reference image. If the user needs the exact master face in a scene, say so. The option is a scene built around the master with `edit_image` (mask the background) or a paid engine with reference images through `gen-media`.

## 6. Check every image

Open each image and look at it before you report it. A saved file does not prove the image is right. For small details (hands, eyes, jewellery), crop that area and enlarge it before you judge. A detail that is only a few pixels wide on a sheet cannot be checked there; check it on the master or a close-up and say so. Check:

- Every locked detail is present and on the correct side. In side and back views, a detail on the far side must not appear.
- The number and order of panels match the template, and all panels show the same character.
- The outfit matches the character file.
- There is no text, except labels you asked for, spelled correctly.

If a check fails: try the next seed (record it as the character's alternative seed), or, for one wrong small area, repair it with `edit_image` and a small mask box. After two failed attempts, keep the best image and name the defect in the report.

## 7. Save the prompts for repeatable results

Write every call you kept, in order, to `characters/<slug>/prompts.json` as a JSON list of `{"tool": ..., "args": {...}}` with the seed set in every `args`. This is the batch format of the `moss-image` script, so one command rebuilds all images for the character. Resolve the script path from this skill folder, and run it from the folder that holds `characters/`, because relative `image_path` values resolve from the current folder:

```bash
<skill-folder>/../moss-image/scripts/moss-image.sh run --batch characters/<slug>/prompts.json
```

Keep only the calls whose images you kept; rejected seeds go in the character file, not in `prompts.json`. `edit_image` calls point at the master by its path, so keep the master call first and copy the kept images (each tool result gives the saved path; by default MOSS saves to `~/Documents/moss-image-app/outputs`) into `characters/<slug>/images/` with clear names (`master.png`, `turnaround.png`, `expressions.png`, `outfit-<name>.png`). Then set each `image_path` to the copy in that folder. Byte-identical rebuilds need the same moss-image-mac version and the same arguments; if the install changes, the images will be close but not identical.

## Report

For each character: the character file path, the image paths, the seed, the facts marked `(invented)` for the user to confirm, and any defect you could not fix. Show the turnaround sheet. If the user wants a 360 video or video scenes, say that MOSS makes stills only and offer to call the Skill tool with `gen-media` for a paid video engine, with the master and turnaround as reference images.
