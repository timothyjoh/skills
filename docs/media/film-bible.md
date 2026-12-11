## What it does

`film-bible` turns an idea for a short AI film into a film bible before any image or video exists. It writes one file, `bible.json`. That file holds:

- **Characters:** what each wants, what they are afraid of losing, a contradiction, 3 to 5 bold locked details, outfits, and one constant line.
- **World:** six rules (location, light, colour, objects, camera, never) with a named hex palette, motifs and influences.
- **Story:** the spine (want, obstacle, turn, cost), the film in three sentences, a care-first moment, and beats written as storyboard stills.
- **Production:** the image, voice and video engines.

A builder checks `bible.json` and writes the files the later stages read: `world.txt`, `constants.txt`, `playbook.txt`, a `treatment.md` for `screenplay`, and characters in the `story.json` format.

The defining constraint: nothing is described twice. The world rules are pasted word for word into every generation. The constant lines go under every shot prompt. Every shot comes from a locked character reference, never from another shot. The method is adapted from [AI Samson's Model Wife prompt pack](https://ltx.aifilmmaker.academy/model-wife-pack/), kept verbatim in [filmmaker-library](../../skills/media/filmmaker-library/README.md). The skill uses the method only: films made with it are your own, and its worked example is original.

## When to reach for it

The agent reaches for it when you have an idea for a film, short, trailer or AI video and want a film bible, a story or world bible, a treatment, a beat sheet, or characters and a look that stay the same across shots. You can also type `/film-bible`.

Choose another skill for these cases:

- **Adapting an existing story or article:** start with [screenplay](../writing/screenplay.md). Then use `film-bible` to add the world and production rules to that story folder.
- **Character sheets only:** go straight to [character-sheet](./character-sheet.md).

## Prerequisites

Node 20 or newer for the builder. No image, voice or video engine is needed to write a bible.

## Where it sits

```text
idea -> film-bible -> treatment.md + story-characters.json -> screenplay -> story.json
                   -> constants.txt, world.txt, playbook.txt -> every image and shot prompt
                   -> locked details -> character-sheet, casting
```

The skill asks at most one question before drafting: when your idea has no clear want or obstacle, it offers three premises to pick from. After that it drafts the whole bible, shows you the logline, characters, palette and beats, and rebuilds after each change you ask for.

## Common questions

**Why do the influences never appear in prompts?**
A film or painter's name in a prompt pulls the model toward copying that look. The bible records what you take from each influence in plain words ("dry, muted colour and one figure small against a plain building"), and the builder warns when a name leaks into a prompt field.

**Can I cast a real person?**
Yes, from a photograph, with their agreement recorded in the bible. It needs an image engine that takes reference images. The Mac MOSS skill does not, so a photo cast goes through ComfyUI's MOSS edit workflow (in [gen-media](./gen-media.md)) or a cloud engine.

**Does it work on Windows?**
The bible itself is plain JSON and a Node script, so yes. Stills on the Windows machine run through ComfyUI with gen-media's tested workflows (MOSS-Image, Z-Image Turbo, an anime model); video runs through a tested MiniMax H3 workflow that turns each start frame into a 5 second clip.

**Which video engine does it use?**
None. The bible records your engines, or "decide later". The shot stages read them from there.

## It's working if

- `bible.md` lets someone who never heard the idea say what the main character wants, what is in the way, and how it turns.
- Every character has a constant line short enough to sit under every prompt, and locked details you could spot in a wide shot.
- No still or outfit breaks the light or colour rules, and no prompt field names a film, artist or brand.
- The build reports no errors, and every kept warning has a reason.
- `screenplay` can take `treatment.md` and `story-characters.json` without retyping a character.
