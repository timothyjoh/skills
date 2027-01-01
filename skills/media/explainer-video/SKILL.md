---
name: explainer-video
description: Make a narrated video from a topic or a script, drawn entirely in code, with a fact-checked script, a local voice, word-synced captions and synthesised or licensed music, in any aspect ratio. With no style named it directs a film with the cinetic-studio skill, the default for new videos. It also builds 29 named styles (toy brick, ink and toon comic, painted oil, tabletop miniature, cut-paper collage, paper shadowbox, woodblock print, pixel diorama, neon megacity, raymarched sci-fi, cartoon 3D, dusk poster (flat dark sunset inks, a tiny figure and a giant), 3D kinetic typography (flat or solid letters), mono motion graphics, black and white with one spot colour, ink scroll, watercolour, newsroom chart and more) in HyperFrames, Bloodshot or fframes. Use when asked for an explainer video, an animated short, a vertical short or reel, "make a video about X", a narrated animation, a fact-checked short, an explainer built with HyperFrames, Bloodshot or fframes, or to try several video styles side by side.
---

# Explainer Video

Make a narrated explainer in which every frame is computed by code: canvas, SVG, shaders and 3D scenes. No image model, video model, stock art or footage. One script and one narration drive every film, so several looks can be built from the same story and compared side by side.

## Two routes

| The user | Route |
|---|---|
| names no style | **Directed film**: one film designed for this story with the `cinetic-studio` skill. This is the default. Do not ask which style; say in one line that you are directing it with Cinetic Studio and that named styles are available. |
| names motionmaxxing, or wants a promo, brand sting or social ad for a product | **Directed film** with the `motionmaxxing` skill. It is also the second film to offer when the user wants to compare. |
| names a style or an engine, asks which styles there are, or wants styles side by side | **Named styles**: one film per style from the [catalogue](styles/README.md). |

Steps 4, 5, 9 and 10 (script, voice, report, space) are the same for both. For the picture, sound and checks of a directed film, follow [references/directed-film.md](references/directed-film.md) in place of steps 1, 3 and 6 to 8. The two kinds can share one project and one comparison.

## Inputs

| Input | Default |
|---|---|
| Topic, or a finished script | required |
| Style | none named: a directed film (above) |
| Aspect ratio | 9:16 for a "short" or "reel", 16:9 for a "video" or "explainer for YouTube"; any W:H works (1:1, 4:5, 21:9) |
| Length | short: 40 to 55 words, under 20 s |
| Narration | on, voice `af_heart`; `--silent` for a style piece with music only |
| Engine | the style's own ("Renders in"); a different one only when the user names it. When the user moves a style, keep its look and rebuild it with that engine's parts |
| Project folder | the one the user names, else `<topic-slug>-explainer` under the user's projects folder (`~/wrk` for this user; a bare `./` can be a temp dir) |

Each style has one render engine, in the "Renders in" column of the catalogue. Its file says how to set up, build, check and render:

| Engine | Read |
|---|---|
| HyperFrames (HTML in Chrome), most styles | [references/hyperframes.md](references/hyperframes.md), then [references/kit.md](references/kit.md) for the scene kit that most of them draw with. The two styles made of words have kits of their own: [flat-type-3d](references/flat-type-3d.md) and [type-3d](references/type-3d.md) |
| Bloodshot (path-traced light; Apple silicon Macs only) | [references/bloodshot.md](references/bloodshot.md), which hands the build to the **bloodshot** skill beside this one |
| fframes (Rust) | [references/fframes.md](references/fframes.md), which hands the build to the **fframes-video** skill beside this one |

## 1. Pick styles

If the user named styles, map each to an id in [styles/README.md](styles/README.md) (they may use the display name). If they want named styles but did not say which, read that catalogue, choose two to four that suit the topic (its "Choosing" list helps; mix rows for a useful comparison), and ask the user to pick one or more:

- With an ask-the-user tool (Claude Code `AskUserQuestion`): one multi-select question with your recommended styles as options (up to four, each with its one-line look), and say in the question that any other id from the catalogue can be typed in. When the aspect ratio is not clear, ask it in the same call (9:16, 16:9, 1:1).
- Without one: post the catalogue's ids and looks as a numbered list, recommend two to four, ask for numbers or ids and the aspect ratio, and stop until the user answers.

One style makes one film. Two or more make one film per style plus a side-by-side comparison.

## 2. Check tools

Check before scaffolding, and report what is missing with the step it blocks:

- `node --version` 20 or newer, `npm`, `npx`, `ffmpeg -version` and `ffprobe -version`. HyperFrames needs no more than these.
- fframes needs Rust. Bloodshot needs its engine, about 500 MB. See their files.
- Narration uses the **narrate** skill installed beside this one (`../narrate/scripts/narrate.mjs`). Its first run installs its packages and the Kokoro voice, about 500 MB in all, into `~/.cache/narrate` (`NARRATE_HOME` overrides), shared by every project. Every film needs the narrate skill, `--silent` ones too (they take their beat times from it), but a `--silent` run downloads nothing.

## 3. Project folder

One project folder holds the shared story and every film, whatever the engine:

```
<project>/
  script.json  shots.md  scores/<id>.json
  narration/              the voice, words, beats and captions
  hyperframes/<id>/       one folder per HyperFrames style
  bloodshot/<id>/         one film folder per Bloodshot style
  fframes/<id>/           one crate per fframes style
  directed/<name>/        a directed film, when there is one
  out/<id>.mp4            every finished film
```

Write the script and the voice first. The engine's file then says how to start each style's folder, which copies the voice in. `<skill>` in every command is the folder holding this file.

## 4. Script

Follow [references/script.md](references/script.md): find the hook, write `script.json` with a spoken (`say`) and a shown (`show`) form of each line, fact-check every claim on the web and keep the sources, then write `shots.md` (one shot per line: picture, camera, the event on a named word, the explainer device, the transition, the sound). Every named style is built from the same `shots.md`; a directed film writes its own.

## 5. Narrate

Narrate once per project; every film uses the same files:

```bash
node <skill>/../narrate/scripts/narrate.mjs --script <project>/script.json --out <project>/narration    # add --silent for no voice
```

It writes the voice, word timings, caption pages and beats, and gives the film's length. Confirm the summary's `timing` says `voice model`. It speaks the whole script again on every run, so settle the script before running it.

## 6. Build each style

Read `styles/<id>.md`, the [references/techniques.md](references/techniques.md) sections it links and its engine's file. Then start its folder, write its scene and `scores/<id>.json` ([references/audio.md](references/audio.md)), and make its music and effects track with `scripts/synth.mjs`.

Recompose for the project's aspect ratio rather than cropping: tall frames stack subjects, wide frames set them side by side, and nothing that matters enters the bottom quarter on a tall frame (captions live there).

With three or more styles and a host that has subagents, give each style to its own subagent: the project path, the style id, the path to its style file and its engine's file, and `shots.md`. Each one writes only its own folder and `scores/<id>.json`, makes the sound and stills for its own style, and reports its stills. `script.json`, `shots.md` and `narration/` are read-only to them.

## 7. Check stills, then fix

Take one still per beat with the engine's still command, then tile them with ffmpeg (`hstack`/`vstack` of `scale=540:960` inputs) so one image shows several scenes. Tiles hide small flaws, so crop a region of the full-size still for anything small: crowds, text on halftone, thin strike-through lines. Open every still and check it against the style file's "Check the stills" list, the shot list (is the event of each beat visible?), and legibility (captions clear of the picture, numbers readable at phone size, nothing important cut off). Fix the weakest problem and take the stills again, up to three rounds per style. Look at the frames where key words land. If a still is weak after three rounds, render anyway and name the problem in the report.

## 8. Render and compare

Render each film to `out/<id>.mp4` with its engine's command. A render that outlasts a foreground shell call goes to the background with completion notification and its output in a log. Check each film with `ffprobe`: its duration matches `seconds` in `narration.json` within 0.1 s, and it has an audio stream. Look at two frames from the final file.

Check each film for unsafe flashing, whatever drew it (needs the Bloodshot engine; with no check at all, say in the report that the film was not checked):

```bash
node <skill>/scripts/type-3d.mjs flash <project>/out/<id>.mp4
```

Bloodshot runs only on a Mac. Elsewhere, when the `rendom` skill is beside this one, use its check in its place (black stretches and large flashes, no small patches), and name it in the report: `node <skill>/../rendom/scripts/rendom.mjs check <project>/out/<id>.mp4`.

`ok` must be true. `flashes` lists what fails, with its frames. `small_patches` are areas too small to count as unsafe: look at those frames, and slow them down only if they bother you.

With two or more films, make the comparison after the last render:

```bash
node <skill>/scripts/compare.mjs --films <project>/out/<id>.mp4,<project>/out/<other-id>.mp4 --sound <project>/narration/narration.wav --title "<title>"
```

It writes `out/compare.mp4` (a labelled grid, playing in sync, narration once) and `out/compare.html` (the same films with play, scrub and per-film sound; open it with a `file://` URL).

## 9. Report

Give the film paths, the comparison paths when there are several, the script with its sources, the result of the flash check, any credit line that outside music or fonts need, and anything that fell short of the style or the shot list. Say that nobody has listened to the sound unless someone has.

## 10. Free the space

After every finished and checked render (the first one and every re-render after a change), delete the build folder without asking. Measure it with `du -sh` first and say in the report how much space came back.

- HyperFrames: nothing to delete.
- Bloodshot: `film.mjs clean` on each film folder.
- fframes: each crate's `target/` ([references/fframes.md](references/fframes.md)).
- A directed film: `node_modules`, frame folders and draft renders. Keep the source, the sound files and their licences.

## Changes and reuse

- Asked to change a film ("slower", "warmer light", "bigger counter"): edit that film's scene or score and re-render only it. The rest stays the same because the code is the film.
- Script changes move every word time: narrate again, set up each film's folder again, make each style's sound again, then stills.
- A finished scene is an engine for its look. Copy its files into a new project and key them to the new script for the same look on a new story.
- A project with `remotion` in its `package.json` was made by an earlier version of this skill. It still renders with its own `tools/render.mjs`, but Remotion needs a paid licence at a company of more than three people. For a new version, build the style again on the scene kit; the story, score and drawing code carry over ([references/kit.md](references/kit.md#moving-an-older-scene)).

## References

| File | Read when |
|---|---|
| [references/directed-film.md](references/directed-film.md) | No style was named, or the user asked for Cinetic Studio or motionmaxxing |
| [styles/README.md](styles/README.md) | Picking styles |
| `styles/<id>.md` | Building that style |
| [references/script.md](references/script.md) | Writing and fact-checking the script, `script.json`, `shots.md` |
| [references/hyperframes.md](references/hyperframes.md) | A style renders in HyperFrames: scaffold, sound, checks, render |
| [references/kit.md](references/kit.md) | Before the first scene on the scene kit: layers, timeline, motion, captions, shaders, 3D |
| [references/techniques.md](references/techniques.md) | The sections a style file links: how each look is built in code |
| [references/audio.md](references/audio.md) | Writing a score: instruments, kits, effects, mix |
| [references/bloodshot.md](references/bloodshot.md) | A style renders in Bloodshot: looks and speeds, narration into the film, sound, checks, render |
| [references/fframes.md](references/fframes.md) | A style renders in fframes: what changes from scaffold to render |
| [references/flat-type-3d.md](references/flat-type-3d.md) | Building flat-type-3d: scaffold, the film file, how words arrive, recipes, the word audit, the flash check |
| [references/type-3d.md](references/type-3d.md) | Building type-3d, in three.js or Bloodshot: scaffold, the film file, moves, the word audit, the flash check |
