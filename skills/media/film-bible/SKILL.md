---
name: film-bible
description: Develop an idea for a short AI film into a film bible before any image or video is made. Writes bible.json with characters (what they want, what they fear losing, a contradiction, locked visual details, outfits, one constant line each), a world of six rules pasted into every generation (location, light, colour with a hex palette, objects, camera, never), a story spine (want, obstacle, turn, cost, three sentences, a care-first moment, beats as storyboard stills) and production engines, then builds world.txt, constants.txt, playbook.txt, a treatment for screenplay and story.json characters for character-sheet and casting. Use when the user has a film, short, trailer or AI video idea and wants a film bible, story bible, world bible, series bible, characters and world for an AI film, a treatment, a beat sheet or storyboard beats, consistent characters and look across AI video shots, or asks to start the filmmaker pipeline.
metadata:
  origin:
    author: AI Samson
    url: https://ltx.aifilmmaker.academy/model-wife-pack/
---

# Film bible

An idea goes in. A film bible comes out: who the characters are and what they want, the rules of the world, the story's spine and beats, and the engines that will make it. Every later stage (screenplay, character sheets, casting, storyboard, shot prompts) reads from it, so nothing is described twice and nothing drifts between shots.

The method comes from AI Samson's Model Wife workflow (credited above): decide character, world and story before generating anything, write the world down once and paste it into every generation, and make every shot from a locked reference. Use the method only. Never borrow another film's characters, story, dialogue or look; every film made with this skill is the user's own.

Read [references/bible-format.md](references/bible-format.md) before you write `bible.json`. It defines every field and what the builder checks. [references/example-bible.json](references/example-bible.json) is a complete original example.

## Prerequisites

Node 20 or newer, for `scripts/build-bible.mjs` (no packages). Resolve the script path from this skill folder. No image, voice or video engine is needed to write a bible.

## 1. Set up the story folder

Use the folder the user names. Otherwise make `stories/<slug>/` in the current project, `<slug>` being the working title in lower case with hyphens. This is the same folder `screenplay`, `character-sheet`, `voice-kit` and `story-panels` use.

If the folder already holds a `story.json` (a source adapted by `screenplay`), the bible serves that story: reuse its character `id`, `name`, `slug`, `facts` and `outfits` exactly, take the story from it, and skip the treatment hand-off in step 7.

## 2. Find the premise

A story is somebody wanting something with something in the way. Read the user's idea for the want and the obstacle.

- Both are there: go on and write the whole bible. Fill every gap with choices that fit, and list them in the report as invented.
- One or both are missing: offer three premises built from the idea, each one sentence naming who wants what and what is in the way, and ask which to build. Build them from the user's idea only; never reuse the worked example's story. This is the only question to ask before the draft; the user corrects the draft afterwards.

Ask for the target running time only if nothing hints at it. Otherwise assume 60 to 120 seconds for a short and say so.

## 3. Characters

A character is what they want and what they are afraid of losing, not what they look like. For each `main` or `supporting` character write:

- `want`, `fear` and a `contradiction`: one sentence with two true things that pull against each other ("She guards every passing ship from the rocks, and keeps every person away from herself."). The contradiction is what the story tests.
- A `minor` character gets a `job`: something the story needs them to do. A character with no job is cut.

Then lock the look so it survives dozens of generations:

- `facts`: body and face only (age, build, face, eyes, skin, hair). Clothes go in outfits.
- `locked`: 3 to 5 bold details visible at any distance (a white streak in the hair, round glasses, a tool roll on one shoulder). Small marks (a thin scar, a ring) vanish at sheet scale. Write a side as "own left" or "own right", never a bare "left".
- `outfits`: one sentence each naming top, bottom, shoes and accessories with colours. Costumes obey the palette: the accent colour belongs to one thing in the world, so keep it off clothes unless the costume is that thing.
- What a character is, the prompt must say plainly. A machine body is written as a body, not as clothing ("Her body is moulded metal plating. She wears no clothing."), or models dress it and filters stumble on it. A creature that must not look like a real animal says "clearly a machine, never a real animal". Put such phrases in `never`.
- `constant`: one line under 40 words that every shot prompt carries ("same man, about 40, round wire-rimmed glasses, short grey beard, charcoal waterproof jacket").
- `casting`: `invented`, or `photo` when the user casts a real person from a photograph. Cast a real person only with their agreement, and record who agreed and when in `consent`. A photo cast needs an image engine that takes reference images: not the Mac `moss-image` skill, but the ComfyUI `moss-image-edit` workflow in `gen-media` or a cloud engine.

## 4. World

Everything in the frame tells the audience something. A world is five things that agree with each other, plus what never appears. Write each as one or two plain sentences a camera could check:

- `location`: the place and its materials.
- `light`: where light comes from, its quality, and the light that is never allowed ("Never a warm light on a face unless it comes from the lamp.").
- `colour`: the palette in words, where the accent may appear, the colours that never appear.
- `objects`: the recurring objects, and one thing in every frame.
- `camera`: movement, height, shot sizes, what is never used.
- `never`: no brands, no logos, no readable writing, every design original. Image and video models misspell text, so the world has none.

Then:

- `palette`: usually three named colours with hex codes and a role each; one is the accent, used once per frame.
- `motifs`: objects that return and carry meaning between shots.
- `influences`: films, painters or photographers the look draws on, each with what is taken from it in plain words. Never put an influence's name in a prompt field; a name invites a copy of someone else's look, and the builder warns on it. Write what you take instead ("dry, muted colour and one figure small against a plain building").
- `summary` and `sound`: one line each for `constants.txt`.

## 5. Story

- The spine: `want`, `obstacle`, `turn` (the surprise that changes what the want means), `cost` (what winning takes). Then the whole film in `three_sentences`.
- `care_moment`: give the audience a reason to care about the main character before asking them to care what happens to them. One small act of kindness or skill, early, before the stakes.
- `moves`: 3 to 7 one-line movements of the whole story.
- `beats`: one beat per shot on the storyboard, about one per 10 to 20 seconds of film. Each has a two- or three-word `name`, a `line` saying what happens, and a `still`: one frozen picture, present tense, who, doing what, where, and one telling detail. Write stills that obey the world's light and colour rules, contain no readable text, and show tension without violent words (filters refuse "kills the snake"; "throws the snake into the jungle" passes).
- `key_lines`: only the lines a beat cannot play without, as short spoken sentences. `screenplay` writes the rest.

Work rough to fine: a first pass with blocks of story, then detail. Do not polish beats before the spine holds.

## 6. Production

Record the engines the user will use, each with `engine` and `where` (`local` or `cloud`), or `{"engine": "decide later"}`. Ask only if the user has not said and the choice changes what you write.

- Image: local `moss-image` on a Mac (its MCP tools or its script), ComfyUI on the user's machine through `gen-media` (tested workflows for MOSS-Image, Z-Image Turbo and a manga and anime model), or a cloud service through `gen-media`. Record the one the user will run. For a stylized film, note the look: manga and anime suit the anime model; western cartoon and a 3D animated-feature look suit Z-Image Turbo.
- Voice: local `tts-voice` (Drama 3 or Chatterbox), with `voice-kit` references, unless the video engine will speak the lines.
- Video: name it when the user does: ComfyUI on the user's machine, or a cloud service through `gen-media`. Otherwise "decide later".
- `format`: aspect, fps and resolution; 16:9, 24 fps, 1080p unless the user says otherwise.
- `rules`: any other standing rule, one sentence each.

## 7. Build and check

```bash
node <skill-folder>/scripts/build-bible.mjs stories/<slug>/bible.json
```

It checks `bible.json` and writes `bible.md`, `world.txt`, `constants.txt`, `playbook.txt`, `treatment.md` and `story-characters.json`; on an error it writes nothing. Fix every error and run it again. Fix each warning unless you have a reason to keep it. `--check` validates without writing.

A clean build does not prove a good bible. Then read `bible.md` and check what the builder cannot:

- Every still and outfit obeys the light and colour rules (a warm stove lighting faces breaks "never a warm light on a face"; a green shirt outdoors breaks "no green outdoors").
- The accent colour appears only where its role says.
- The care moment comes before the stakes, and the turn changes what the want means rather than only making things harder.
- Each main character's contradiction is tested by the story.
- Every minor character's job happens in a beat.
- No prompt field names a real film, artist, brand or living person.

Fix `bible.json`, never the generated files, and build again.

## 8. Show the bible and hand off

Show the user the logline, the three sentences, each character's want and contradiction, the palette and the beat names. Ask what to change, and rebuild after each change.

Then offer the next stage:

- **Screenplay**: call the Skill tool with `screenplay`. Give it `treatment.md` as the source (kind `other`, adaptation `dramatized`), tell it the target running time from the build summary, and tell it to copy the characters from `story-characters.json` unchanged and to keep the `key_lines` as dialogue. Skip this when the bible was made for an existing `story.json`.
- **Character sheets**: call the Skill tool with `character-sheet` once `story.json` exists. The `locked` details and constants in `bible.md` are its locked details.
- **World references**: four images per world rule (location, light, colour, objects, camera) with the image engine, each prompt being one world rule plus `world.txt`, to build the look before any character appears.
- **Shots**: every shot prompt ends with `constants.txt`; every generation follows `playbook.txt`.

## Report

Give the folder path, the build summary (characters, beats, seconds per beat, palette, warnings kept and why), the premise and whether you chose it or the user did, every invented choice (facts, names, palette, influences), and the next stage you offer.
