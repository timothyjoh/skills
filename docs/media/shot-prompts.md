## What it does

`shot-prompts` turns a story folder with a film bible into a shot list and two prompts per shot. The start-frame prompt is for the image engine. The video prompt is one continuous piece in numbered beats: dialogue quoted with how it is said, the camera, every sound, the constant line of each person on screen, and the six world rules. A builder checks the list against the bible and the screenplay, writes the prompts, and writes a manifest of each shot's reference sheets and voice clips.

The defining constraint: a video model never learns anyone's name. Every person in a prompt is named by their look ("the man with round wire-rimmed glasses and a short grey beard"), and the builder warns when a name slips into an action. Everything else that keeps shots consistent comes from the bible, word for word. The method is adapted from [AI Samson's Model Wife prompt pack](https://ltx.aifilmmaker.academy/model-wife-pack/); the films are your own.

## When to reach for it

The agent reaches for it when you have a film bible or story folder and ask for shot prompts, video prompts, a shot list, start frames, or prompts for a named video model or ComfyUI. You can also type `/shot-prompts`. With no bible yet, start with [film-bible](./film-bible.md). For panels in a graphic-novel style, use [story-panels](./story-panels.md).

## Prerequisites

Node 20 or newer, and a story folder with `bible.json`. `story.json` from [screenplay](../writing/screenplay.md) is used when present. Generating needs the engines the bible names: [moss-image](./moss-image.md) or ComfyUI for frames, ComfyUI or [gen-media](./gen-media.md) for video.

## The order it makes a film in

1. Reference sheets for every person on screen ([character-sheet](./character-sheet.md)).
2. Every start frame, viewed in order as a storyboard before anything moves.
3. One test shot, checked for face, world, motion and mouth.
4. The rest, each from its own prompt and the same references, with earlier clips as voice references so voices carry over.
5. Fixes by changing a shot (regrade, extend, swap the room) rather than regenerating it.

It asks before generating anything.

## Common questions

**Which video models does it support?**
Any. The prompts are plain text in a shape that suits long single shots, and the manifest lists the files to attach. You set the engine's longest clip; the builder splits nothing itself, it stops with an error on a shot that runs over.

**Who speaks the dialogue?**
Your choice per film: the video model (`in-video`), separate voices from [storytime](./storytime.md) laid over the clip (`dubbed`), or nobody. Dubbed voices need the mouths to match afterwards.

**Has it run on ComfyUI?**
For stills, yes: start frames and sheets go through [gen-media](./gen-media.md)'s tested ComfyUI workflows (MOSS-Image, Z-Image Turbo, an anime model) on the Compy-z13 Windows machine. Video too: a tested MiniMax H3 workflow turns each start frame into a 5 second clip with sound, about 25 minutes per clip on that machine. In the first five clips two were good, two usable with small faults, and one broke in its last second when the light flared.

## It's working if

- Every video prompt reads as something a camera can film, beat by beat, and no action names a character.
- Every shot's frame and camera obey the bible's world rules.
- The shots add up to about the bible's running time, and every beat and dialogue line is in a shot.
- The same character looks the same in the test shot and in their reference sheet before the rest are made.
