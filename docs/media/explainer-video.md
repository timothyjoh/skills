## What it does

`explainer-video` makes a short narrated video (a vertical short, a reel, or a wide video) in which every frame is computed by code: SVG, canvas, shaders and 3D scenes. It writes and fact-checks the script, narrates it with a local Kokoro voice, times the picture to the spoken words, adds music and sound effects, renders an MP4 and checks it for unsafe flashing.

Name no style and you get a film directed for your story with [cinetic-studio](./cinetic-studio.md). Name one of 29 styles and you get that look.

The defining constraint: no image model, video model, stock art or footage. The code is the film, so a character never drifts, a re-render gives the same frames, and a change ("slower", "warmer light") is an edit to the code that leaves the rest alone.

## When to reach for it

The agent reaches for it when you ask for an explainer video, an animated short, a vertical short or reel, a narrated animation, "make a video about X", or to try several styles side by side. Ask which styles there are and it recommends two to four for your topic. Say "with motionmaxxing" for a film directed by [that skill](./motionmaxxing.md) instead. Any aspect ratio works: 9:16 and 16:9 are the usual ones, and 1:1, 4:5 or 21:9 are fine.

For a 3D motion graphic with an HTML player in one of Futurepedia's atlas looks, use `threejs-3d-styles`. For a video in Rust with no script or narration step, use [fframes-video](./fframes-video.md) on its own. To run several third-party video skills on one brief and compare them, use `video-lineup`.

## Prerequisites

Node 20 or newer, `npm`, `ffmpeg` and `ffprobe`, and the [narrate](./narrate.md) skill installed beside this one, which makes the voice and word timings. Styles that render in fframes also need Rust and fframes's system libraries. Styles that render in Bloodshot need an Apple silicon Mac and the [bloodshot](./bloodshot.md) skill, which asks before it downloads the engine (about 500 MB). After each finished render the agent deletes the fframes film's `target/` build folder (about 2 GB) without asking; the next build makes it again. The first narration sets up narrate's shared cache under `~/.cache/narrate` (about 500 MB: its packages and the Kokoro voice).

## One engine per style

You pick a style, and the style brings its render engine:

| Engine | Styles |
|---|---|
| [HyperFrames](https://github.com/heygen-com/hyperframes) (HTML, with canvas, shaders and three.js) | 23 of the 29 |
| [fframes](https://github.com/dmtrKovalenko/fframes) (Rust, through [fframes-video](./fframes-video.md)) | woodblock print, raymarched sci-fi |
| [Bloodshot](https://github.com/anomalyco/bloodshot) (path-traced, through [bloodshot](./bloodshot.md)) | ink and toon, painted, tabletop miniature, mono motion graphics; 3D type when you ask for it |

Name an engine to use it for any style ("tv-cartoon in HyperFrames"). The script, shot list, narration, captions, synthesised music and side-by-side comparison work the same with all three. Without an Apple silicon Mac, all the Bloodshot styles except tabletop miniature are built in HyperFrames.

**Licences:** fframes and Bloodshot are MIT and HyperFrames is Apache-2.0, so company videos need no paid licence. Earlier versions of this skill also used Remotion, which a company of more than three people has to pay for; it was removed on 2026-12-31. Projects made with it still render on their own.

## The styles

Paper and print: cut-paper collage, paper shadowbox, construction paper, editorial collage, woodblock print, watercolour, retro-futurism. Illustration and cartoon: painted anime, TV cartoon, quirky absurd, flat vector science, ink scroll, cartoon 3D, ink and toon (a printed comic with halftone dots), painted (thick oil on linen), spot colour (black, charcoal and white with one accent colour). 3D and cinematic: dusk poster (flat dark sunset colours, a huge sun and one tiny figure), toy brick, pixel diorama, neon megacity, raymarched sci-fi, holographic 3D, map desk, tabletop miniature (a photographed model set). Motion graphics and data: mono motion graphics, newsroom chart, data 3D, flat type in 3D space (the spoken words are flat black, white and yellow lettering that moves through depth), 3D type (the spoken words are solid letters that act out what they say). The last two have no captions.

Each style file says how the look is built in code (printing plates through a shader, paper-piece systems, 2D puppets, billboards in a toon world, instanced bricks, one raymarching shader, pixel sprites in a lit diorama) and how it draws the usual explainer devices: the hook number, the crowd where one figure lights up, the map, the comparison, the reversal and the payoff question.

Except spot colour, dusk poster, newsroom chart, ink and toon, painted, tabletop miniature, flat type in 3D space and 3D type, the looks are adapted from the films in AI Samson's Claude Video Prompt Library. Spot colour is drawn from the look of a YouTube Short by the Unprompted channel, and dusk poster from one by Domios. Styles that used an image model there are rebuilt here to be drawn in code.

## Dusk poster

A dark travel poster that moves: flat colours, no outlines, a huge ringed sun, something enormous in shadow and one small person in a yellow coat. The palette flips from orange to teal on the turn of the story. It comes with a jointed person whose feet stay where they are put, so walking, climbing stairs and rowing look right, and with a finished 13.7-second film, The Old Light, to learn from. It draws in three.js on any machine that runs HyperFrames.

For the engine that the look comes from, use [rendom](./rendom.md) on a Windows machine.

## Kinetic type in 3D

There are two kinds. Ask for kinetic typography and you get flat type in 3D space: letters as flat as on a poster, in three colours of strong contrast. Words swing in like doors, the camera turns a corner to the next wall of text, a drum rolls from step to step, and the words you are reading always face you. A minute of film renders in about 20 seconds with three.js.

3D type is the other kind: solid letters that land on a bright floor. The agent writes one film file that says where each word stands and what it does. three.js draws it by default: a minute of film renders in about 45 seconds. Ask for Bloodshot to get deeper shadows and real reflections from the same file, at about 18 minutes for that minute, on an Apple silicon Mac.

Two checks come with both. The word audit confirms that every spoken word is on screen when it is said, spelled right, large enough and not hidden; for flat type it also measures the contrast and how far each word is turned from you. The flash check looks for unsafe flashing in the finished film; it uses the Bloodshot engine, and without it the agent tells you the film was not checked.

## Several styles, one story

Every style is built from the same script, narration and shot list, so a comparison shows the looks rather than different stories. With two or more styles you get one MP4 per style, a labelled side-by-side MP4 with the narration, and a local HTML page that plays them in sync with per-style sound.

## It's working if

- Each film's events (a number counting up, a figure lighting up, a stamp on the reversal) land on the word that names them, and the captions (or, in the two kinetic type styles, the words themselves) show digits where the voice says the number.
- The film looks like its style in every still, with nothing important under the captions or cut off by the aspect ratio.
- Rendering a film again without changes gives the same film.
- With several styles, the comparison plays them in sync and each one sounds like its own material (paper, plastic, ink, synth).
- The report lists the script's sources.
