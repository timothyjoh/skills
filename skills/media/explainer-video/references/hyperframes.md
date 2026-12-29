# The HyperFrames engine

[HyperFrames](https://github.com/heygen-com/hyperframes) (HeyGen, Apache-2.0) renders an HTML page to video by moving a paused timeline to each frame in headless Chrome. Use this route for the styles whose catalogue row says HyperFrames, and for any style when the user names HyperFrames. Tested with version 0.10.67 on 2026-12-24.

## Contents

- [Set up and narrate](#set-up-and-narrate)
- [Build](#build)
- [Music and effects](#music-and-effects)
- [Check and render](#check-and-render)
- [Other styles in HyperFrames](#other-styles-in-hyperframes)
- [Known limits](#known-limits)

## Set up and narrate

Needs Node 20 or newer, `npx` and `ffmpeg`. Chrome is downloaded on the first render if it is missing. No account is needed.

The project layout is the shared one in `SKILL.md` step 3, with one folder per style in `hyperframes/<id>/`. Narrate first, then scaffold:

```bash
node <skill>/../narrate/scripts/narrate.mjs --script <project>/script.json --out <project>/narration
node <skill>/scripts/new-hyperframes.mjs --dir <project>/hyperframes/<id> --narration <project>/narration --aspect 9:16 --title "<title>"
```

When the project also has a Remotion style, do not narrate twice: the narration folder is `<project>/.cache/narration`. For a film with no voice, add `--silent` to the narrate call.

The scaffold makes:

| File | What it is |
|---|---|
| `assets/scene.js` | Yours: `drawScene(g, t, W, H)` paints the whole picture for time `t`. More helper files can sit beside it, loaded in `index.html`. |
| `index.html` | The canvas, the captions and the sound. Yours to style, except the block between the `story` marks. |
| `assets/words.json` | Every spoken word with its start and end. |
| `hf` | The HyperFrames command, with the version pinned and telemetry off. Always use it in place of `npx hyperframes`. |

Run the same `new-hyperframes.mjs` command again after the narration changes: it replaces only the voice, `words.json`, the film's length and the `story` block.

If a **hyperframes** skill is installed, read it for motion, format and 3D advice. This file wins where they disagree: no usage notes or `events`, no `share` or `publish`, no storyline picking, no desktop app offer. The script and shot list are already agreed.

## Build

- Read `styles/<id>.md` for the look. Links into [techniques.md](techniques.md) describe Remotion code: keep the idea and draw it on the canvas.
- Everything visible depends only on `t`. No `Date.now()`, timers, network requests, unseeded `Math.random()` or values that carry over from the last frame: frames can render in any order.
- Copy the times of the key words from `words.json` into named constants at the top of `scene.js` (`const DOUBLED = 4.82; // "doubled", beat 3`). Do not `fetch` it.
- For stop motion or drawings on twos, round `t` down to the exposure clock first (`Math.floor(t * 12) / 12`).
- Keep `willReadFrequently: true` on the canvas. Without it Chrome draws on the graphics card, and two renders of one test film differed slightly in 126 of 657 frames.
- Shapes that never change (hatching, textures) are made once at load, as `Path2D` or an offscreen canvas.
- Fonts: these work by name in captions and canvas: Inter, Montserrat, Outfit, Nunito, Oswald, League Gothic, Archivo Black, Space Mono, IBM Plex Mono, JetBrains Mono, EB Garamond, Playfair Display, Source Code Pro, Noto Sans JP, Roboto, Open Sans, Lato, Poppins. For any other, put the file in `assets/fonts/` with an `@font-face` rule; Google Fonts files come from `https://raw.githubusercontent.com/google/fonts/main/ofl/<family>/<File>.ttf`. List every font the canvas uses in `buildReady.fonts` in `index.html`.
- Captions: set the colours with `--caption` and `--spoken` on `#root`, and the type and position in `.cap`. On a tall frame they sit in the bottom quarter, and nothing that matters goes under them.
- Libraries such as three.js: a local copy in `assets/`.

## Music and effects

Write the score as [audio.md](audio.md) describes, then make one finished track and refresh the page so it plays:

```bash
node <skill>/template/tools/synth.mjs --narration <project>/narration --score <project>/scores/<id>.json --out <project>/hyperframes/<id>/assets/bed.wav
node <skill>/scripts/new-hyperframes.mjs --dir <project>/hyperframes/<id> --narration <project>/narration
```

`bed.wav` is already at its level under the voice and quieter while a word is spoken, so it plays at full volume.

## Check and render

Inside `<project>/hyperframes/<id>`:

```bash
./hf check --json
./hf snapshot --at 4.2,6.7
./hf render -q high -o <project>/out/<id>.mp4
```

- `check` must report no errors. Its warnings about dense tracks, nested captions and captions outside the social safe area are expected with this layout. It cannot see inside a canvas, so check labels, numbers and overlaps yourself in the stills.
- Check the stills as `SKILL.md` step 7 says, up to three rounds.
- Only one render runs at a time per user account; a second one waits. Do not turn that off.
- Verify the film with `ffprobe`: its duration matches `seconds` in `narration.json` within 0.1 s, and it has an audio stream.

A project takes a few megabytes and has no build folder to delete.

## Other styles in HyperFrames

The 2D styles redraw on the canvas. [flat-type-3d](../styles/flat-type-3d.md) and [type-3d](../styles/type-3d.md) each have a ready three.js scene and their own start command ([flat-type-3d.md](flat-type-3d.md), [type-3d.md](type-3d.md)). Other shader and 3D styles need their own WebGL or three.js scene that draws from `hf-seek`; in one test the toy-brick film took 128 seconds to render here against 17 in Remotion.

## Known limits

- Canvas text cannot switch on OpenType features such as lining figures.
- An extra `.html` file in the project root is read as a second film and fails the check. Keep templates in a subfolder with another extension.
