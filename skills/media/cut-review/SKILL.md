---
name: cut-review
description: Review a cut of an AI-made film and turn it into a short, timecoded fix list. Pulls frames, contact sheets, detected cuts mapped to shots, and a transcript checked against the script from the video file; checks every shot against the film bible (faces against the reference sheets, wardrobe, light, colour, the accent, objects, readable text, continuity) without generating anything; keeps four real notes and one most important fix; writes the one-prompt fix list and a version log with a lesson per cut; then hands the listed shots back to shot-prompts to fix only those. Use when the user has a cut, a rough cut, an edit or a v2 of their film and asks to review it, give notes, find what broke, check continuity or likeness, make a fix list, or decide what to regenerate.
metadata:
  origin:
    author: AI Samson
    url: https://ltx.aifilmmaker.academy/model-wife-pack/
---

# Cut review

A cut of the film goes in. Four notes come out, each with a timecode, what is wrong, what it should be and how to fix it, plus one most important fix and a one-prompt fix list. The film is not regenerated: only the shots on the list are touched, and everything else stays exactly as it is.

The method comes from AI Samson's Model Wife workflow (credited above): leave the cut a day, watch it cold, name what broke, fix only that. An agent that only watches and reports, four real notes rather than twenty soft ones, every note timecoded, never blame the prompt. Use the method only; the film is the user's own.

Read [references/review-format.md](references/review-format.md) before you write `notes.json`. [references/example/](references/example/) is a review that builds with no warnings.

## Prerequisites

- Node 20 or newer and `ffmpeg`/`ffprobe` on PATH, for `scripts/prepare-cut.mjs` and `scripts/build-review.mjs` (no packages). Resolve the script paths from this skill folder.
- whisper.cpp for the dialogue check: the binary and a model at `~/.cache/narrate/whisper/` (the **narrate** skill beside this one puts them there: `node <skill>/../narrate/scripts/narrate.mjs setup --whisper`, about 220 MB), or set `CUT_REVIEW_WHISPER` and `CUT_REVIEW_WHISPER_MODEL`. Without it, the review runs and the dialogue is checked by ear only.
- A story folder with `bible.json` (from `film-bible`) and, for shot ids, `shots/manifest.json` (from `shot-prompts`). Without a manifest, notes carry timecodes only.

## 1. Name the version and watch it cold

Find the cut and give it the next version number: `v1` for the first full cut, then `v2`, `v3`. Check `review/versions.json` for the last one.

Ask the user whether they have watched this cut fresh, ideally a day after making it, start to finish without stopping. Ask for what they noticed, in their own words, with rough times. Their notes come first: a person hears a looped score, a dead pause, a mouth out of time and a joke that does not land, and you cannot. If they have not watched it, say the review is stronger after they do, then continue and set `watched_cold` to false.

## 2. Prepare the cut

```bash
node <skill-folder>/scripts/prepare-cut.mjs stories/<slug> <cut.mp4> --version v2
```

It writes `review/v2/`: a frame every 2 seconds plus one just after each detected cut, 3x3 contact sheets with a legend per sheet, `cuts.json` with each shot's time range, and (with whisper.cpp) `transcript.srt` and `lines.json`. `--every 1` for a short or fast cut; `--scene 0.2` if cuts are missed, `0.4` if a camera move reads as a cut; `--no-audio` to skip the transcript.

If the summary says shots were mapped by `lengths`, the shot labels are approximate. Confirm each note's shot from the frame.

## 3. The agent pass

You watch and report. Do not generate anything, do not write prompts, and do not change any file but `notes.json` and `versions.json`.

Read `world.txt`, `constants.txt`, `playbook.txt` and each cast member's `characters/<slug>/images/turnaround.png`. Then look at every contact sheet in order, with its legend, and check each frame against:

- **Faces.** Each person against their sheet: face shape, hair, the one distinguishing mark. Faces drift most in dark shots, wide shots and the second half of a long shot.
- **Wardrobe and props** against the constants, including which side things are on.
- **The world rules**: where the light comes from, the palette, the accent only where its role allows, the objects that must be in frame, the camera rule.
- **Readable text and logos.** Anything that looks like writing is a note; screen text rarely spells.
- **Continuity** from shot to shot: what someone holds, wears, or has just done; the weather; the time of day.
- **Dialogue**, from `lines.json`: a `missing` line was dropped, unspoken or buried. Listen to `partial` lines before noting them.

What you cannot judge from frames: music (loops, where it starts), the mix, whether mouths match words, pacing, and motion problems between frames (a hand passing through a cup, a jump in a walk). Ask the user about each of these by timecode if their cold watch did not cover it.

Every note needs a timecode; a note without one is an opinion, not a job. Describe what is on screen, never what made it: "her hair has no white streak", not "the prompt lost the streak". Name people by their look ("the woman in the navy oilskin coat"), never by name: the fix list may go to a model that has never heard the names.

## 4. Choose the notes

Put every real note in one list, the user's and yours, then keep the four that hurt the film most in `notes`. Move the rest to `later`; they wait for the next round. Rank by what a viewer would feel: a broken story beat or a face that turns into someone else before a wrong button colour.

Mark one note `"top": true`: the single fix that would most improve the cut. Then give each note its `fix`:

- `regenerate` for a face, a body, an action that reads wrong, or a missing object. The face does not survive a transform; it comes back only from the reference sheet.
- `transform` for light, colour, grade, a room or background, a stray piece of text: change the existing clip (regrade, repaint, video-to-video). The room and the light transfer; keep it when the performance is good.
- `edit` for anything the edit can solve: trim, reorder, hold, mute or replace the music, move a sound.
- `leave` when it is real but not worth the cost; say so in the report.

A shot that is regenerated gets one note. Fold its other picture problems (the light, a prop) into that note's `what` and `should`, since the new clip is checked as a whole, and use the freed place for another shot. Sound and trims on the same shot stay separate `edit` notes.

## 5. Build

```bash
node <skill-folder>/scripts/build-review.mjs stories/<slug> --version v2
```

It writes `review/v2/fix-list.txt` (the one-prompt fix list), `review/v2/notes.md` and `review/versions.md`. On an error it writes nothing. Fix every error and each warning unless you have a reason to keep it.

Log the version in `review/versions.json` (date, length, what changed since the last cut) and, if the previous version has no `lesson`, ask the user for one sentence on what it taught, or propose one from the notes. Rebuild.

## 6. Hand off the fixes

Show the user the fix list and the top fix, and ask before any work starts. Then:

- **Regenerate**: the shot's prompt and references already exist. If the note shows the shot itself contradicts the bible (it describes the wrong light, say), fix that shot in `shots/shots.json` and call the Skill tool with `shot-prompts` to rebuild. Regenerate only the listed shots, one at a time, from the same references.
- **Transform**: give the existing clip and the note's `should` to the engine that does video-to-video or regrading (ComfyUI, or `gen-media` for a cloud model).
- **Edit**: give the list to the person or tool cutting the film; `fix-list.txt` pastes as one prompt.

Never regenerate the whole film for a note. Each new cut is a new version and a new review.

## Report

Give the version and the cut's length; whether the user watched it cold; the four notes with timecodes and fixes, the top fix first; what went to `later` and anything marked `leave`; what you could not judge and what the user said about it; the dialogue result from `lines.json`; any build warnings kept and why; and the paths to `fix-list.txt` and `notes.md`.
