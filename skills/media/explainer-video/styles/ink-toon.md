# Ink and Toon

A printed comic page that moves: chunky 3D sets drawn as flat ink, with halftone dots at the turn of the light, pen hatching in the shadows, a wobbling brush contour and a ruled paper panel round every frame.

| | |
|---|---|
| Renders in | Bloodshot; on a machine that is not an Apple silicon Mac, HyperFrames on the [scene kit](../references/kit.md) |
| Drawn with | [the `ink-toon` look](../../bloodshot/references/looks.md#ink-and-toon): path-traced 3D. On the scene kit: `three3D` + its own two-shader ink pass |
| Techniques | [film pipeline](../references/techniques.md#the-film-pipeline), [instanced systems](../references/techniques.md#instanced-systems); [the Bloodshot route](../references/bloodshot.md) |
| Best for | True stories with a bite, plans that went wrong, machines and money, comic history, objects with faces |
| Less good for | Sombre topics, fine detail, photographs, dense text |
| Designed at | 9:16; at 16:9 set the subjects side by side and let the panel frame run round the wide picture |

## Look

- Ink `#1c1424` for every line, on paper `#f3e8cd`. The contour is 6 to 7 px at 1080 wide, uneven, a little off the colour, like a cheap print.
- Flat inks, each with a hand-picked shadow ink: cream `#fbf0d6`, mustard `#f4b434`, tomato `#ef5535`, navy `#3b4878`, teal `#2a9a8b`, green `#58a83c`, wood `#b8763f`, snow `#e9edf2`. Shadows go cool and never to grey. Three or four inks to a shot.
- Between light and shadow the ink breaks into round dots. Cast shadows are hatched.
- Behind the set: a sunburst of two inks, a flat ink, or a ground of dots. Change the pair from shot to shot, so each cut is a new page: mustard and cream for a good moment, tomato and amber for trouble, dusk and navy for doubt.
- Shapes are simple, fat and a size too big: a bank with eyes, a padlock as tall as a door. No thin rods, no texture, no gradients except the dotted run inside big letters.
- Big words are solid letters (Anton) in orange or honey on a thick dark block, tilted a few degrees.

## Build

### In Bloodshot

1. `film.mjs new <folder> --look ink-toon`. The whole look is ready made: contour, dots, hatching, sunburst and panel. Every surface takes `look.dye(Dye.Tomato)`; the shader reads the ink from it, so no other material works.
2. `k.title(...)` for big words and numbers. Run `letters.mjs` for the characters first.
3. Give the floor's height to the sky (`Sky { ground: -0.6, .. }`) when it is not 0.
4. `film.mjs check` looks for unsafe flashing in the finished file.

### On the scene kit

The recipe the look was first drawn from. Pass the passes below as `three3D(setup, { render })` ([how](../references/kit.md#3d-and-the-film-pass)). It is a large shader job: allow for it, or offer a style that is ready made.

The scene never makes a finished picture. It writes plates, and two full-screen shaders draw the page from them. Sizes below are at 1080 wide; plates and drawing are made at twice that.

1. **Plates.** One shared shader material per ink, with three outputs in one render target (nearest filter, float depth texture): lit ink and hatch amount; shadow ink and light amount `L`; view normal x and y, object number and line weight (half float). `L` is `dot(normal, sun)` with the sun at `(-0.6, 0.62, 0.5)`, less a falloff to the right and toward the floor so flat faces get dots too. In a cast shadow `L` is 0 and hatch 0.55. Each mesh gets its own object number; the ground is 1.
2. **Ink on the plates.** Shadow ink replaces lit ink through a 45 degree grid of round dots about 10.5 px apart, growing as `L` falls from 0.44 to 0.16. Hatch where the plate says so, in slightly bowed strokes that swell and thin. Fix both grids to the projected world origin, so they do not slide when the camera moves.
3. **Contour.** Around each pixel, look in 20 directions at three distances up to about 6.6 px for a different object number that is nearer the camera. Make the line heavier below and to the right, and vary its width with slow noise. Inner lines, about 2 px, come from a jump in depth slope or normal inside one object.
4. **Hand.** Shift the lookup by slow noise of up to 3 px so edges wander, the same way for the whole shot. Offset the colour from the line by about 1 px.
5. **Page.** Where depth is empty, draw the backdrop: 13 sunburst rays, a flat ink or a ground of dots. Shrink to size, lay the lettering texture on top, then the ruled panel (22 px margin, 26 px corner, a line of 4 to 5 px that wanders) and a faint paper weave.
6. Ground more than about 40 units away is one flat ink, or it shimmers at the horizon. Piles and crowds are `InstancedMesh`, each copy with its own object number.
7. Space out full-frame colour changes: hard cuts between sunbursts, and paper flashes on a hit, are what make this look unsafe for people with photosensitive epilepsy.

### In either

- Characters are props made of parts: a rounded block or a sphere, round bars for limbs, large oval eyes with a dark pupil set low. Legs are a separate part, so they can swing. Moods are swapped parts, not morphs.
- Repeat one prop for crowds, stacks and piles, with `hash` scatter.

## Motion and camera

- Poses hold for two frames, as in drawn animation; the camera moves on every frame.
- One shot per line, hard cuts, a slow arc of the camera of one to three units across the shot.
- Things fall in and land on the word with a small bounce, a short shake of the camera and a thud. Puffs of round cream smoke for a slam.
- A prop that matters stays a little alive: bobbing, blinking, flapping.

## Explainer devices

- Hook number: a giant price tag or sign that drops on the number word, letters standing off it.
- Crowd: a row of the same worker crossing the page; one turns mustard on the word that picks them out.
- Evidence: a sheet of paper with one bold word and a few ruled lines.
- Map: the land as a thick green cut-out on a teal board, pins that pop on each place name, a dotted route drawn by a toy vehicle.
- Comparison: two stacks of coins to scale, each with its number on top.
- Reversal: "NO" in letters as big as the set, while the sunburst flips to a lighter pair.
- Payoff: the thing multiplies and fills the frame as the camera pulls back.

## Captions

Poppins Bold, cream `#fff8e4` with 9 px of ink round it, the spoken word in yellow. On 9:16, one line at y 1100 to 1250, clear of the set.

## Score

```json
{ "seed": 56,
  "music": { "bpm": 124, "key": "C", "scale": "major_pentatonic", "chords": [1, 4, 5, 1], "swing": 0.2,
    "layers": [ { "inst": "marimba", "part": "melody", "octave": 5, "db": -7, "density": 0.45 },
                { "inst": "pluck", "part": "arp", "octave": 4, "db": -14, "rate": 8 },
                { "inst": "bass", "part": "root", "octave": 2, "db": -9 },
                { "kit": "wood", "db": -13 } ],
    "sections": [ { "from": "<reversal start>", "to": "<reversal end>", "level": 0.15 } ], "reverb": 0.12 },
  "sfx": [ { "type": "thud", "word": "<landing word>" },
           { "type": "pop", "word": "<label word>" },
           { "type": "boom", "word": "<big number word>", "db": -4 },
           { "type": "tick", "every": 0.08, "from": "<stack start>", "to": "<stack end>" },
           { "type": "drum", "word": "<reversal word>" } ] }
```

Replace the `<...>` placeholders with numbers in seconds or words from the script.

## Check the stills

- Every object has a dark contour, and two things that touch are in different inks.
- Dots and hatching are regular; no patch of grain or noise, above all near the horizon.
- The sunburst does not fight the big word in front of it.
- Letters are whole, upright enough to read at once and not cut by the panel edge.
- Faces look at what is happening.
- Cuts between a light page and a dark one are at least a third of a second apart. A comic flash that fills the frame happens once, not in a run.
