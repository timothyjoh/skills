---
name: explainer-video
description: Make short animated explainer videos built entirely in code (Remotion, fframes, HyperFrames or Bloodshot, chosen by the style), in one or more of 27 visual styles (toy brick, ink and toon comic, painted oil, tabletop miniature, cut-paper collage, paper shadowbox, woodblock print, pixel diorama, neon megacity, raymarched sci-fi, cartoon 3D, 3D kinetic typography, mono motion graphics, black and white with one spot colour, ink scroll, watercolour, newsroom chart and more), any aspect ratio, with local narration, word-synced captions and synthesised music. Use when asked for an explainer video, an animated short, a vertical short or reel, "make a video about X", a narrated animation, a fact-checked short, an explainer built with fframes, HyperFrames or Bloodshot, or to try several video styles side by side. With no style named, it asks which styles to build; several picks render from one script and play side by side.
---

# Explainer Video

Make a narrated, captioned explainer in which every frame is computed by code: SVG, canvas, shaders and 3D scenes. No image model, video model, stock art or footage. One script and one narration drive every style, so several styles can be built from the same story and compared side by side.

Each style has one render engine, in the "Renders in" column of [styles/README.md](styles/README.md). Use it unless the user names another. The steps below are the same for every engine; where they show Remotion commands, a style on another engine follows its own file instead:

- fframes (Rust): [references/fframes.md](references/fframes.md), which hands the build to the **fframes-video** skill beside this one.
- HyperFrames (HTML): [references/hyperframes.md](references/hyperframes.md). The type-3d style has a kit of its own: [references/type-3d.md](references/type-3d.md).
- Bloodshot (Blood, path-traced light): [references/bloodshot.md](references/bloodshot.md), which hands the build to the **bloodshot** skill beside this one. Apple silicon Macs only.

## Inputs

| Input | Default |
|---|---|
| Topic, or a finished script | required |
| Styles | none: ask (step 1) |
| Aspect ratio | ask with the styles; 9:16 for a "short" or "reel", 16:9 for a "video" or "explainer for YouTube"; any W:H works (1:1, 4:5, 21:9) |
| Length | short: 40 to 55 words, under 20 s |
| Narration | on, voice `af_heart`; `--silent` for a style piece with music only |
| Engine | the style's own ("Renders in"); a different one only when the user names it. When the user moves a style, keep its look and rebuild it with that engine's parts. Remotion is free for individuals, non-profits and companies of up to three people; larger companies need its paid licence |
| Project folder | the one the user names, else `<topic-slug>-explainer` under the user's projects folder (`~/wrk` for this user; a bare `./` can be a temp dir) |

## 1. Pick styles

If the user named styles, map each to an id in [styles/README.md](styles/README.md) (they may use the display name). Otherwise read that catalogue, choose two to four that suit the topic (its "Choosing" list helps; mix rows for a useful comparison), and ask the user to pick one or more:

- With an ask-the-user tool (Claude Code `AskUserQuestion`): one multi-select question with your recommended styles as options (up to four, each with its one-line look and its "Renders in" engine from the catalogue), and say in the question that any other id from the catalogue can be typed in. When the aspect ratio is not given, ask it in the same call (9:16, 16:9, 1:1).
- Without one: post the catalogue's ids, looks and "Renders in" engines as a numbered list, recommend two to four, ask for numbers or ids and the aspect ratio, and stop until the user answers.

One style makes one film. Two or more make one film per style plus a side-by-side comparison.

## 2. Check tools

Check before scaffolding, and report what is missing with the step it blocks:

- `node --version` 20 or newer, `npm`, `ffmpeg -version` and `ffprobe -version`.
- For the engines you picked: Remotion needs only the tools above; fframes needs Rust, HyperFrames needs `npx`, and Bloodshot needs its engine, about 500 MB (see their files).
- Remotion: each project's `npm install` takes about 1 GB while you work (including Remotion's headless Chrome, which the first render downloads); step 10 deletes it when the film is done.
- Narration uses the **narrate** skill installed beside this one (`../narrate/scripts/narrate.mjs`; `new-project.mjs` records its path in the project, and `EXPLAINER_NARRATE` overrides it). Its first run installs its packages and the Kokoro voice and builds whisper.cpp with the `base.en` model, about 700 MB in all, into `~/.cache/narrate` (`NARRATE_HOME` overrides), shared by every project. Building whisper needs a C compiler (Xcode Command Line Tools on macOS); without it narration still works, with estimated word times. Every film needs the narrate skill, `--silent` ones too (they take their beat times from it), but a `--silent` run downloads nothing.

## 3. Scaffold

One project folder holds the shared story and every style, whatever the engine:

```
<project>/
  script.json  shots.md  scores/<id>.json
  narration/              the voice, words, beats and captions (no Remotion style)
  .cache/narration/       the same files, when a Remotion style is in the project
  src/  tools/  public/   the Remotion project, only when a Remotion style is picked
  fframes/<id>/           one crate per fframes style
  hyperframes/<id>/       one folder per HyperFrames style
  bloodshot/<id>/         one film folder per Bloodshot style
  out/<id>.mp4            every finished film
```

For the Remotion styles, and only those:

```bash
node <skill>/scripts/new-project.mjs --dir <project> --aspect 9:16 --styles toy-brick,ink-scroll --title "<title>"
```

`<skill>` is the folder holding this file. The script copies [template/](template/) (a Remotion project with the shared kit and tools), sets the size (the short side is 1080 px; `--short` changes it), adds a stub scene per style and runs `npm install`. Re-running it on an existing project adds styles or changes the aspect ratio without touching scenes, data or audio. Every later command runs inside `<project>`.

## 4. Script

Follow [references/script.md](references/script.md): find the hook, write `script.json` with a spoken (`say`) and a shown (`show`) form of each line, fact-check every claim on the web and keep the sources, then write `shots.md` (one shot per line: picture, camera, the event on a named word, the explainer device, the transition, the sound). Every style is built from the same `shots.md`.

## 5. Narrate

Narrate once per project; every style uses the same files. With a Remotion style in the project:

```bash
node tools/narrate.mjs            # or --silent for no voice
```

With none, run the narrate skill directly, as the engine's file shows. Then set up the fframes, HyperFrames and Bloodshot folders, which copy the narration in.

It writes the voice, word timings, caption pages and beats, and sets the film's length. Confirm the summary's `timing` says `whisper base.en`; with `estimate`, check the stills at key words more carefully. A script that speaks numbers as words often lands on `estimate` (whisper prints digits); the fix is in [references/script.md](references/script.md#when-timing-falls-back-to-estimate). `narrate.mjs` synthesises the whole voice again on every run, so settle the script before running it.

## 6. Build each style

For a style on fframes, HyperFrames or Bloodshot, follow the engine's file. For the Remotion styles, read [references/kit.md](references/kit.md) once per project. For each one: read `styles/<id>.md` and the [references/techniques.md](references/techniques.md) sections it links, then write `src/styles/<id>/Scene.tsx` (helpers go beside it) and `scores/<id>.json` ([references/audio.md](references/audio.md)), and run `node tools/synth.mjs --style <id>`.

Recompose for the project's aspect ratio rather than cropping: tall frames stack subjects, wide frames set them side by side, and nothing that matters enters the bottom quarter on a tall frame (captions live there).

With three or more styles and a host that has subagents, give each style to its own subagent: the project path, the style id, the path to its style file and its engine's file, and `shots.md`. Each one writes only its own folder (`src/styles/<id>/`, `fframes/<id>/`, `hyperframes/<id>/` or `bloodshot/<id>/`) and `scores/<id>.json`, runs synth and stills for its own style, and reports its stills. Shared files (`script.json`, `src/data`, `src/lib`, `tools`) are read-only to them.

## 7. Check stills, then fix

```bash
npx tsc --noEmit
node tools/render.mjs --stills --styles <id>      # one still per beat
```

Render stills in one batch of frames (about one minute for a dozen frames), then tile them with ffmpeg (`hstack`/`vstack` of `scale=540:960` inputs) so one image shows several scenes; PIL is not guaranteed to be installed. Tiles hide small flaws, so crop a region of the full-size still (the image viewer's `region`) for anything small: crowds, text on halftone, thin strike-through lines. Open every still and check it against the style file's "Check the stills" list, the shot list (is the event of each beat visible?), and legibility (captions clear of the picture, numbers readable at phone size, nothing important cut off). Fix the weakest problem and re-render, up to three rounds per style. Use `--frames a,b,c` to look at the frames where key words land. If a still is still weak after three rounds, render anyway and name the problem in the report.

## 8. Render

```bash
node tools/render.mjs
```

A full render of a minute-plus film outlasts a foreground shell call: start it in the background with completion notification, redirect its output to a log, and keep working or end the turn until it reports. Films go to `out/<id>.mp4`. With two or more Remotion styles it also writes `out/compare.mp4` (all styles in a labelled grid, playing in sync, narration once) and `out/compare.html` (the same films with play, scrub and per-style sound; open it with a `file://` URL). When the films come from more than one engine, or none from Remotion, make the comparison yourself after the last render:

```bash
node <skill>/template/tools/compare.mjs --films out/<id>.mp4,out/<other-id>.mp4 --sound <narration folder>/narration.wav --title "<title>"
```

Check each film with `ffprobe`: its duration matches `durationInFrames / fps` and it has an audio stream. Look at two frames from the final file.

## 9. Report

Give the film paths, the comparison paths when there are several styles, the script with its sources, the timing mode, and anything that fell short of the style or the shot list.

## 10. Free the space

After every finished and checked render (the first one and every re-render after a change), delete the build folder without asking. Measure it with `du -sh` first and say in the report how much space came back.

- Remotion: `rm -rf <project>/node_modules` and nothing else. Keep `package-lock.json`, `src/`, `public/`, `scores/`, `out/` and the shared caches under `~/.cache/explainer-video`. Give the reinstall command (`npm install` in the project).
- fframes: each crate's `target/` ([references/fframes.md](references/fframes.md)).
- HyperFrames: nothing to delete.
- Bloodshot: `film.mjs clean` on each film folder.

## Changes and reuse

- Before a change to a Remotion style, check that `<project>/node_modules` exists. If it was deleted, run `npm install` in the project first (the lockfile brings back the same versions; it takes a minute or two and about 1.5 GB, and the next render downloads Remotion's headless Chrome again, which lives inside `node_modules`). The voice model and whisper stay in the shared cache, so narration needs no new download.
- Asked to change a film ("slower", "warmer light", "bigger counter"): edit that style's scene or score and re-render only it (`--styles <id>`). The rest stays the same because the code is the film.
- Script changes move every word time: re-run the narration, set up each fframes, HyperFrames and Bloodshot folder again, then `synth.mjs` for each style, then stills.
- A finished scene is an engine for its look. Copy `src/styles/<id>/` into a new project and key it to the new script for the same look on a new story.
- Adding a Remotion style later: re-run `new-project.mjs --dir <project> --styles <new-id>`.

## References

| File | Read when |
|---|---|
| [styles/README.md](styles/README.md) | Picking styles |
| `styles/<id>.md` | Building that style |
| [references/script.md](references/script.md) | Writing and fact-checking the script, `script.json`, `shots.md` |
| [references/kit.md](references/kit.md) | Before the first Remotion scene: project layout, timeline, motion, captions, canvas, shaders, 3D, known problems |
| [references/techniques.md](references/techniques.md) | The sections a style file links: how each look is built in code |
| [references/audio.md](references/audio.md) | Writing a score: instruments, kits, effects, mix |
| [references/fframes.md](references/fframes.md) | A style renders in fframes: what changes from scaffold to render |
| [references/hyperframes.md](references/hyperframes.md) | A style renders in HyperFrames: scaffold, scene, sound, checks, render |
| [references/type-3d.md](references/type-3d.md) | Building type-3d, in three.js or Bloodshot: scaffold, the film file, moves, the word audit, the flash check |
| [references/bloodshot.md](references/bloodshot.md) | A style renders in Bloodshot: looks and speeds, narration into the film, sound, checks, render |
