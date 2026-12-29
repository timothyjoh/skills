## What it does

`cut-review` turns a cut of your film into four timecoded notes and one fix list. A script pulls frames from the video (every 2 seconds and just after each cut), lays them out on contact sheets labelled with the time and the shot, maps the detected cuts to your shot list, and transcribes the sound to check each scripted line was spoken. The agent then checks every frame against the film bible: faces against the reference sheets, wardrobe, light, colour, the accent, required objects, readable text, and continuity from shot to shot. It does not generate anything.

The defining constraint: four real notes, not twenty soft ones. Your notes and the agent's go in one list; the four that hurt the film most stay, one is marked the most important fix, and the rest wait for the next round. Each note says how to fix it: regenerate the shot, transform the clip, change the edit, or leave it. The method is adapted from [AI Samson's Model Wife prompt pack](https://ltx.aifilmmaker.academy/model-wife-pack/); the films are your own.

## When to reach for it

The agent reaches for it when you have a cut of a film made with [film-bible](./film-bible.md) and [shot-prompts](./shot-prompts.md) and ask to review it, give notes, find what broke, check likeness or continuity, or decide what to regenerate. You can also type `/cut-review`. Watch the cut yourself first, ideally a day after making it.

## Prerequisites

Node 20 or newer, and `ffmpeg` and `ffprobe` on PATH. For the dialogue check, whisper.cpp in `~/.cache/narrate/whisper/` (installed by [narrate](./narrate.md)'s `setup --whisper`) or set `CUT_REVIEW_WHISPER` and `CUT_REVIEW_WHISPER_MODEL`. A story folder with `bible.json`, and `shots/manifest.json` for shot ids.

## What it writes

In `stories/<slug>/review/<version>/`: frames, contact sheets with a legend per sheet, `cuts.json`, `transcript.srt` and `lines.json`, your `notes.json`, `notes.md`, and `fix-list.txt`, a single prompt that lists every change by timecode and ends with "fix only these and leave everything else exactly as it is". `review/versions.md` logs every cut with what changed and the lesson it taught.

## Common questions

**Why does it ask whether I watched it?**
The agent sees frames, not the film. It cannot hear a looped score, judge whether a mouth matches the words, feel a slow scene, or catch a hand passing through a cup between two frames. Your cold watch covers those; the agent covers likeness and the rules, frame by frame.

**What does "never blame the prompt" mean here?**
Notes describe the film, not how it was made: "her hair has no white streak", not "the prompt lost the streak". The builder warns on a note that talks about the prompt.

**Does it regenerate the shots?**
No. It hands the listed shots back to [shot-prompts](./shot-prompts.md) and the engine you use, one shot at a time, after you agree. Everything not on the list stays as it is.

**What if the cuts are not detected cleanly?**
The summary says the shots were mapped by length rather than by cuts. Shot labels are then approximate, and the agent confirms each note's shot from the frame. Adjust detection with `--scene`.

## It's working if

- Every note has a timecode, says what is wrong and what it should be, and names a fix.
- There are about four notes, with exactly one marked most important, and the rest are in `later`.
- Faces were checked against the reference sheets and the world against the bible's rules.
- The next cut changes only the shots on the fix list, and the version log has a lesson for each earlier cut.
