---
name: shot-prompts
description: Turn a film bible (and its screenplay, when there is one) into a shot list and one ready-to-use prompt pair per shot, a start-frame image prompt and a video prompt, for any video engine (ComfyUI on the user's machine, a cloud model through gen-media, or one chosen later). Each video prompt is one continuous piece in numbered beats, with dialogue quoted and given a delivery, the camera, the sound, each character's constant line and the six world rules; people are named by their look, never by name. Writes shots.json, the prompts, a manifest of reference sheets and voice clips per shot, and a shot table, then runs the storyboard-first, test-one-shot order. Use when the user has a film bible or story folder and asks for shot prompts, video prompts, a shot list, prompts for Seedance, Kling, Veo, Wan, LTX or ComfyUI, image-to-video prompts, start frames, or to make the shots or the video for their film.
metadata:
  origin:
    author: AI Samson
    url: https://ltx.aifilmmaker.academy/model-wife-pack/
---

# Shot prompts

A story folder with a film bible goes in. A shot list comes out, with two prompts per shot: a start frame for the image engine and a video prompt for the video engine. Both carry the same locked descriptions, so the characters and the world stay the same from shot to shot. Then the shots are made in a safe order: stills first, one test shot, then the rest.

The method comes from AI Samson's Model Wife workflow (credited above): never describe a shot twice, generate every shot from the same locked references, and write each video prompt as one continuous piece in beats. Use the method only; the film is the user's own.

Read [references/shots-format.md](references/shots-format.md) before you write `shots.json`. [references/example/](references/example/) is a complete story folder that builds with no warnings.

## Prerequisites

- Node 20 or newer, for `scripts/build-shots.mjs` (no packages). Resolve the script path from this skill folder.
- `bible.json` in the story folder. If there is none, call the Skill tool with `film-bible` first.
- `story.json` (from `screenplay`) when the film has dialogue beyond the bible's key lines. Without it, write the dialogue into the shots with `say`.
- Making the images and clips needs the engines named in the bible's `production`; writing the prompts needs none.

## 1. Read the story folder

Read `bible.md` (or `bible.json`), `world.txt`, `constants.txt`, and `story.json` if it exists. Note the running time, the beats, the format, and the engines. Ask the user two things only if the bible does not settle them:

- **Longest clip** the video engine makes (`engine.max_seconds`). Default 15 seconds.
- **Who speaks the lines** (`engine.speech`): the video model (`in-video`, the default when the video engine makes sound), separate voices from `storytime` (`dubbed`, the default when the bible's voice engine is `tts-voice`), or nobody (`none`). Dubbed lines need the mouths to match later; expect to fix some.

## 2. Plan the shots

- Start with one shot per beat. Join beats into one continuous shot when they happen in one place without a jump in time; a long take keeps faces and light consistent better than a cut. Split a beat that changes place or that runs past the engine's limit.
- Give each shot its `seconds` so the total lands near the bible's running time.
- Speech takes time: at most about 2.5 words a second, with room for the action around it.

## 3. Write the tags

For every character on screen, a `tag` that picks them out by look in 12 words or fewer: "the man with round wire-rimmed glasses and a short grey beard". The constant line already carries the full description; the tag only has to point. The video model has never heard a name, so use the exact tag (or a pronoun) in every action and never a shortened variant, or one person reads as two. A name belongs only inside a quoted line of dialogue.

## 4. Write each shot

- `frame`: the start frame as one still, usually the beat's `still` with tags for names. It must obey the world rules: the light, the colour, and the accent where its role says.
- `camera`: inside the bible's camera rule. If the rule says locked off or a slow pan, a push-in breaks it.
- `moments`: what the camera sees, in order, physical and specific ("crosses in three unhurried steps, crouches, closes her hand around it"). Show inner state as what a face or body does ("She does not speak. Nothing in her face tells you what she is thinking."). Several moments make a piece in beats; that is the strongest form for a 10 to 25 second shot.
- Dialogue: `line` with a `story.json` id, or `say` with speaker, text and delivery. The delivery is how it is said, not what it means ("evenly and without any fear").
- `sound`: every sound in the shot. Music only where the bible's sound rule allows it; set `music` true there.
- No violent words (a filter refused "kills the snake" and passed "throws it into the jungle"), no readable text, no film or artist names.

## 5. Build and check

```bash
node <skill-folder>/scripts/build-shots.mjs stories/<slug>
```

It checks `shots.json` against the bible and `story.json`, and writes `shots/prompts/<id>.frame.txt`, `shots/prompts/<id>.video.txt`, `shots/manifest.json` and `shots/shots.md`. On an error it writes nothing. Fix every error, and fix each warning unless you have a reason to keep it. `--check` validates without writing.

Then read three video prompts aloud in your head, the first shot, the longest and the one with the most dialogue, and check: every action uses tags, every beat is something a camera can see, the camera and every frame obey `world.txt`, and nothing in the shot contradicts the bible.

## 6. Make the film in order

Ask before generating anything; it takes the user's machine time or money. Then:

1. **Reference sheets.** The manifest lists each cast member's `characters/<slug>/images/turnaround.png`. If missing, call the Skill tool with `character-sheet`. The build prints which are missing.
2. **Storyboard.** Make every start frame from its `.frame.txt` with the bible's image engine, saving to `shots/frames/<id>.png`. Show them in order and look at the film before it exists; a broken story costs nothing to fix here.
3. **Test one shot.** Pick the shot with the main character moving and speaking, framed medium or closer, so the face can be checked against the sheet; a wide shot hides likeness problems. If no shot qualifies, test a medium variant of one. Generate it from its `.video.txt`, its start frame and its references. Check that the face matches the sheet, the world matches the rules, the motion reads, and the mouth matches the words. Fix the bible, the sheet or the shot before going on.
4. **Generate the rest**, one shot at a time, each with its own prompt and the same references, saving to `shots/clips/<id>.mp4`. With `in-video` speech, give each shot the voice clips the manifest lists, so voices carry over.
5. **Change rather than regenerate.** For a shot that is nearly right, regrade it, extend it or swap the room with a video-to-video edit. Expect the room and the light to transfer and the face not to; regenerate face problems from the reference.

Engines, from the bible's `production`:

- **ComfyUI on the user's machine** (the Compy-z13 Windows machine): for start frames and sheets, call the Skill tool with `gen-media` and name the job (realistic keeper, quick draft, anime); it runs a tested ComfyUI workflow. For realistic frames the user likes to compare MOSS-Image and Z-Image Turbo on the same prompt and seed, so offer both for the storyboard. For video, gen-media's tested `minimax-h3-i2v` workflow turns each start frame into a 5 second clip with sound, about 25 minutes per clip at 1344x768 or 11 at 960x544. In the test, short prompts that describe only the motion worked, because the start frame already sets the look. Clips brighten toward their end, so leave light words like "pulses" or "flickers" out of a video prompt, and ask gen-media for the 20-step workflow for faces and lit close-ups. For another video model, ask which workflow to use and say it is untested.
- **Cloud**: call the Skill tool with `gen-media`, giving it the shot's prompt file, its start frame and references, its seconds, aspect and fps.
- **MOSS on a Mac** for start frames: call the Skill tool with `moss-image`. It takes no reference images, so likeness comes from the constants and a fixed seed. Through ComfyUI, the `moss-image-edit` workflow does take a reference sheet, but it held identity only partly in tests; keep the constants in the prompt either way.
- **Decide later**: stop after step 5 and hand over the prompts.

## Report

Give the folder path; the build summary (shots, seconds against the target, warnings kept and why); the speech mode and the engine limit you assumed; the shot you would test first and why; the reference sheets still missing; and what was generated, if anything, with the engine and any cost.
