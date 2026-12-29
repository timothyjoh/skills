# The Bloodshot engine

[Bloodshot](https://github.com/anomalyco/bloodshot) (Anomaly, MIT) renders a program written in the Blood language to video on the GPU, with path-traced light, real lens blur and motion blur. Use this route for tabletop-miniature and mono-motion-graphics, whose catalogue rows say Bloodshot, and for any style when the user names Bloodshot. It needs an Apple silicon Mac; on any other machine, build mono-motion-graphics in Remotion.

The **bloodshot** skill beside this one is the guide for the build. Call the Skill tool with `bloodshot` before step 6 and follow it. This file says how the shared script, narration and score reach the film.

## Contents

- [What changes, step by step](#what-changes-step-by-step)
- [Which style, which look](#which-style-which-look)
- [Narrate, then start the film](#narrate-then-start-the-film)
- [Music and effects](#music-and-effects)
- [Build](#build)
- [Check and render](#check-and-render)

## What changes, step by step

| Step | Remotion route | Bloodshot route |
|---|---|---|
| 1. Pick styles | as written | one film folder per style, from one of the skill's looks |
| 2. Check tools | Node, npm, ffmpeg | add `film.mjs doctor`; if there is no engine, ask before `film.mjs setup` downloads it (about 500 MB) |
| 3. Scaffold | `new-project.mjs` | `film.mjs new` per style (below); no Remotion project |
| 5. Narrate | `tools/narrate.mjs` | narrate directly, then `bloodshot-media.mjs` |
| 6. Build | `Scene.tsx` per style | `main.blood`, per the bloodshot skill |
| 7. Stills | `tools/render.mjs --stills` | `film.mjs still` at beat times |
| 8. Render | `tools/render.mjs` | `film.mjs render`, then `film.mjs check` |
| 10. Free the space | delete `node_modules` | `film.mjs clean` |

## Which style, which look

| Style | `--look` | Frames a second, 1080x1920, M5 Pro | Same style in Remotion, same Mac |
|---|---|---|---|
| [ink-toon](../styles/ink-toon.md) | `ink-toon` | 7 to 12 | 23 |
| [painted](../styles/painted.md) | `painted` | 5 to 13 | 23 |
| [tabletop-miniature](../styles/tabletop-miniature.md) | `tabletop` | 0.6 to 0.8, or 1.1 at half the rays | not built |
| [mono-motion-graphics](../styles/mono-motion-graphics.md) | `mono` | 110 to 240 | 56 |
| [toy-brick](../styles/toy-brick.md) | `tabletop`: `gloss` bricks, repeated from a few meshes, `t` rounded down to 12 a second | 1.3 at 1920x1080, 32 rays (3 second test) | 21 |
| [map-desk](../styles/map-desk.md) | `tabletop`: paper, tape and pins on a board facing the camera, one warm key light | 1.1 at 1920x1080, 32 rays (3 second test) | 17 |
| [type-3d](../styles/type-3d.md) | none: `type-3d.mjs bake` makes the film from its three.js version ([type-3d.md](type-3d.md#the-same-film-in-bloodshot)) | 1.6 at 1920x1080, 16 rays | not built |
| any other | `plain`, or the nearest of the four | measure one shot first | |

Side by side with the Remotion originals, `ink-toon`, `mono` and `tabletop` looked the same or close; `painted` came out darker, with rougher dabs and letters.

For a style with no look of its own, build one shot and compare it with the style file before you build the rest. If Bloodshot draws it worse or far slower than the style's own engine, tell the user and offer the usual engine.

At `tabletop` speeds a 20 second film takes 9 to 18 minutes to render. Say so before you start.

## Narrate, then start the film

```bash
B=<skill>/../bloodshot/scripts
node <skill>/../narrate/scripts/narrate.mjs --script <project>/script.json --out <project>/narration
node $B/film.mjs new <project>/bloodshot/<id> --look <look> --size 1080x1920 --fps 30
node <skill>/scripts/bloodshot-media.mjs --narration <project>/narration --film <project>/bloodshot/<id> --cuts 5.07,7.83
```

- When the project also has a Remotion style, do not narrate twice: the narration folder is `<project>/.cache/narration`. Add `--silent` to the narrate call for a film with no voice.
- `EXPLAINER_NARRATE` overrides the path to `narrate.mjs`, and `EXPLAINER_BLOODSHOT` the folder of the bloodshot skill.
- `bloodshot-media.mjs` writes the levelled voice and the caption pages, and prints the film's length and the time of every spoken word on whole frames. Copy the ones your events land on into constants at the top of `main.blood` (`priv const SIX: f32 = 4.2`), and set `LONG` to `long`.
- `--cuts` takes every cut in the film, so no caption page runs over one. Run the command again when the narration or the cuts change.
- Give the captions the style's font: put the `.ttf` in the film's `media/` folder, as the bloodshot skill's "Captions and fonts" shows.

## Music and effects

Write the score as [audio.md](audio.md) describes, make one finished track, and pass it in:

```bash
node <skill>/template/tools/synth.mjs --narration <project>/narration --score <project>/scores/<id>.json --out <project>/narration/<id>-bed.wav
node <skill>/scripts/bloodshot-media.mjs --narration <project>/narration --film <project>/bloodshot/<id> --cuts 5.07,7.83 --bed <project>/narration/<id>-bed.wav
```

In `film()`, play it with `bed`, which does not duck it a second time:

```blood
let mix = sound_desk(long, "media/narration.wav", "", 0.0)?
bed(mut mix, "media/bed.wav", 0.0)?
audio: [master(mut mix)?]
```

The engine's own effects (`mix.foley.stamp_thunk(ms(SIX), 0.0, 0.8)`) go on top. Give each event one sound: the score's or the engine's. For a silent film, `sound_desk` takes `""` for the voice.

## Build

- Read `styles/<id>.md` for the look. Where a style file describes React, SVG or three.js, keep the idea and build it with the look's own parts.
- Write only `main.blood`, one function per shot, each a function of time alone.
- Frame every shot by its action: on a tall frame the action fills the space above the captions. Stills show at once when a shot sits too low or too close, so take one per shot before you polish any.

## Check and render

```bash
node $B/film.mjs still <project>/bloodshot/<id> --at 0,2.8,4.5      # then open them
node $B/film.mjs lint <project>/bloodshot/<id>
node $B/film.mjs render <project>/bloodshot/<id> -o <project>/out/<id>.mp4
node $B/film.mjs check <project>/bloodshot/<id> <project>/out/<id>.mp4
node $B/film.mjs clean <project>/bloodshot/<id>
```

Check the stills against step 7's list. `check` must say `"ok": true`: it looks for unsafe flashing, broken sound and motion faults in the finished file, which the other engines' routes do not. One film renders at a time on one GPU, so build several styles side by side but render them in turn.

With several styles, make the comparison with `compare.mjs`, as `SKILL.md` step 8 shows.
