## What it does

`bloodshot` makes films with [Bloodshot](https://github.com/anomalyco/bloodshot), Anomaly's open source engine for path-traced motion graphics: a film is a program in the Blood language, and the graphics card traces real light, lens blur and motion blur for every frame. The skill installs the engine, starts a film in one of four finished looks, sets solid 3D letters and word-synced captions, mixes the sound, renders the MP4 and checks it.

The defining constraint: a film is not finished until the check on the rendered file passes. The check measures flashing against the web accessibility limits, plus loudness, clicks, and text or shapes that jump, so an unsafe or broken film is caught before you publish it.

## When to reach for it

The agent reaches for it when you name Bloodshot, or ask for a path-traced or miniature 3D film, a comic-print film or a painted one made in code. For an explainer from a topic or a script, ask for `explainer-video`: it writes the script, narrates it and hands the build to this skill for the styles that render here. For video in Rust use [fframes-video](./fframes-video.md); for three.js with an HTML player use `threejs-3d-styles`.

## Prerequisites

An Apple silicon Mac with macOS 15 or later, Xcode's command line tools, Node 20 or newer, `git`, `ffmpeg` and `ffprobe`. The engine and its compiler take about 500 MB, and the agent asks before it downloads them. Set `BLOODSHOT_HOME` to use a copy you already have; the skill never moves that copy to another version. The engine also has Windows and Linux backends that this skill has not been tried on.

## The four looks

| Look | The picture | Frames a second at 1080x1920 on an M5 Pro |
|---|---|---|
| Ink and Toon | A printed comic: brush lines, halftone dots, hatching, a ruled panel | 7 to 12 |
| Painted | Thick oil dabs on linen that travel with the set | 5 to 13 |
| Tabletop miniature | Plaster, enamel and gold models under a long lens | 0.6 to 0.8, or 1.1 with half the rays |
| Mono motion graphics | White and one glowing accent on black | 110 to 240 |

You can also start from a plain set and design a look of your own. Each look is one source file in the film's folder, so a film keeps its look when the skill changes.

## Your film stays yours

The engine only compiles films that sit inside its own source tree. The skill keeps your film in a folder you choose and copies it in for the few seconds a build takes, then removes the copy. Put the folder outside any repository that must not hold media.

## Common questions

**Why does a film that looks fine fail the check?** Usually flashing: something bright that repeats faster than about 1.3 times a second over a tenth of the frame. The report gives the time and the box. Small patches of flicker are listed as a warning and only fail the film in strict mode.

**Why is Tabletop so slow?** Its whole effect is real light, so every pixel is traced many times. Twenty seconds of film takes 9 to 18 minutes. The other looks need far fewer rays.

## It's working if

- The agent shows you stills and fixes them before it renders the film.
- Falls, pops and numbers land on the word or beat you named.
- You get the MP4's path, its render speed and a check that says it passed, or a plain list of what is left.
- Nothing of yours is left inside the engine's folder.
