# The HyperFrames engine

[HyperFrames](https://github.com/heygen-com/hyperframes) (HeyGen, Apache-2.0) renders an HTML page to video by moving a paused timeline to each frame in headless Chrome. Use this route for the styles whose catalogue row says HyperFrames, for a directed film, and for any style when the user names HyperFrames. Tested with version 0.10.67 on 2026-12-24.

## Contents

- [Set up and narrate](#set-up-and-narrate)
- [Which start command](#which-start-command)
- [The scene kit](#the-scene-kit)
- [One plain canvas](#one-plain-canvas)
- [Build](#build)
- [Music and effects](#music-and-effects)
- [Check and render](#check-and-render)
- [Known limits](#known-limits)

## Set up and narrate

Needs Node 20 or newer, `npx` and `ffmpeg`. Chrome is downloaded on the first render if it is missing. No account is needed.

The project layout is the shared one in `SKILL.md` step 3, with one folder per style in `hyperframes/<id>/`. Narrate first (`SKILL.md` step 5), then start the style's folder.

If a **hyperframes** skill is installed, read it for motion, format and 3D advice. This file wins where they disagree: no usage notes or `events`, no `share` or `publish`, no storyline picking, no desktop app offer. The script and shot list are already agreed.

## Which start command

| Style | Command | Guide |
|---|---|---|
| Any style whose row in the catalogue says "scene kit", a directed film, and any other look the user wants here | `new-scene.mjs` | [kit.md](kit.md) |
| dusk-poster | `new-scene.mjs --look dusk-poster` | [its style file](../styles/dusk-poster.md) |
| flat-vector-science, newsroom-chart | `new-hyperframes.mjs` | [One plain canvas](#one-plain-canvas) |
| flat-type-3d | `flat-type-3d.mjs new` | [flat-type-3d.md](flat-type-3d.md) |
| type-3d | `type-3d.mjs new` | [type-3d.md](type-3d.md) |

All of them make a `hf` file in the folder: the HyperFrames command, with the version pinned and telemetry off. Always use it in place of `npx hyperframes`. Run the same start command again after the narration changes; it brings in the new voice and length and leaves your scene alone.

## The scene kit

```bash
node <skill>/scripts/new-scene.mjs --dir <project>/hyperframes/<id> --narration <project>/narration --aspect 9:16 --fonts "Lora:700" --title "<title>"
```

You write `assets/scene.js` from layers (canvas, SVG, shader, three.js, captions). [kit.md](kit.md) has the options and every helper.

## One plain canvas

One canvas, painted by one function. flat-vector-science and newsroom-chart use it; their files describe canvas drawing.

```bash
node <skill>/scripts/new-hyperframes.mjs --dir <project>/hyperframes/<id> --narration <project>/narration --aspect 9:16 --title "<title>"
```

It makes:

| File | What it is |
|---|---|
| `assets/scene.js` | Yours: `drawScene(g, t, W, H)` paints the whole picture for time `t`. More helper files can sit beside it, loaded in `index.html`. |
| `index.html` | The canvas, the captions and the sound. Yours to style, except the block between the `story` marks. |
| `assets/words.json` | Every spoken word with its start and end. |

A second run replaces only the voice, `words.json`, the film's length and the `story` block.

- Copy the times of the key words from `words.json` into named constants at the top of `scene.js` (`const DOUBLED = 4.82; // "doubled", beat 3`). Do not `fetch` it.
- Keep `willReadFrequently: true` on the canvas. Without it Chrome draws on the graphics card, and two renders of one test film differed slightly in 126 of 657 frames.
- These fonts work by name: Inter, Montserrat, Outfit, Nunito, Oswald, League Gothic, Archivo Black, Space Mono, IBM Plex Mono, JetBrains Mono, EB Garamond, Playfair Display, Source Code Pro, Noto Sans JP, Roboto, Open Sans, Lato, Poppins. For any other, put the file in `assets/fonts/` with an `@font-face` rule; Google Fonts files come from `https://raw.githubusercontent.com/google/fonts/main/ofl/<family>/<File>.ttf`. List every font the canvas uses in `buildReady.fonts` in `index.html`.
- Captions: set the colours with `--caption` and `--spoken` on `#root`, and the type and position in `.cap`.

## Build

- Read `styles/<id>.md` for the look, and the sections of [techniques.md](techniques.md) that it links.
- Everything visible depends only on the frame. No `Date.now()`, timers, network requests, unseeded `Math.random()` or values that carry over from the last frame: frames can render in any order.
- For stop motion or drawings on twos, round the time down to the exposure clock first (12 a second).
- Shapes that never change (hatching, textures) are made once at load, as `Path2D` or an offscreen canvas.
- On a tall frame the captions sit in the bottom quarter, and nothing that matters goes under them.
- Libraries: a local copy in `assets/`. A render must not need the network.

## Music and effects

Write the score as [audio.md](audio.md) describes, make one finished track, then run the style's start command again so the page plays it:

```bash
node <skill>/scripts/synth.mjs --narration <project>/narration --score <project>/scores/<id>.json --out <project>/hyperframes/<id>/assets/bed.wav
node <skill>/scripts/new-scene.mjs --dir <project>/hyperframes/<id> --narration <project>/narration
```

`bed.wav` is already at its level under the voice and quieter while a word is spoken, so it plays at full volume.

## Check and render

Inside `<project>/hyperframes/<id>`:

```bash
./hf check --json
./hf snapshot --at 4.2,6.7
./hf render -q high -o <project>/out/<id>.mp4
```

- `check` must report no errors. Its warnings about dense tracks, nested captions, captions outside the social safe area and "Only the audio advanced under seek" are expected with these layouts. It cannot see inside a canvas, so check labels, numbers and overlaps yourself in the stills.
- `snapshot` saves the stills and a `contact-sheet.jpg` in a new folder under `.hyperframes/artifacts/snapshots/`; `ls -td .hyperframes/artifacts/snapshots/*/ | head -1` names the newest.
- Check the stills as `SKILL.md` step 7 says, up to three rounds.
- Only one render runs at a time per user account; a second one waits. Do not turn that off.
- Windows is much slower. On a Ryzen AI Max+ 395, The Old Light (13.75 s, 330 frames) took 4 m 21 s to render, `check` about 2 minutes, and the log said "software gpu"; `--browser-gpu` was no faster (5 m 59 s). Send both to the background.
- Verify the film with `ffprobe`: its duration matches `seconds` in `narration.json` within 0.1 s, and it has an audio stream.

A project takes a few megabytes and has no build folder to delete.

## Known limits

- Canvas text cannot switch on OpenType features such as lining figures.
- An extra `.html` file in the project root is read as a second film and fails the check. Keep templates in a subfolder with another extension.
