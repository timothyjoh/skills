# Painted

A thick oil painting on linen, in motion. Real 3D sets are lit like a stage and repainted dab by dab; the dabs sit on the surfaces, so the paint travels with the scene and does not swim over it. (For soft skies and cel characters, see [painted-anime](painted-anime.md).)

| | |
|---|---|
| Renders in | Bloodshot; on a machine that is not an Apple silicon Mac, HyperFrames on the [scene kit](../references/kit.md) |
| Drawn with | [the `painted` look](../../bloodshot/references/looks.md#painted): path-traced 3D. On the scene kit: `three3D` + its own dab pass |
| Techniques | [film pipeline](../references/techniques.md#the-film-pipeline), [instanced systems](../references/techniques.md#instanced-systems); [the Bloodshot route](../references/bloodshot.md) |
| Best for | Dramatic true stories, disasters, great machines, places, history with weather in it |
| Less good for | Interfaces, charts, small text, jokes that need a clean line |
| Designed at | 9:16; at 16:9 widen the set and keep one light source in the sky |

## Look

- Warm light against cool shadow. Sky from violet `#8f7fc4` to apricot `#ffb48c` with a pale sun `#fff2cc`; ground `#93604a`, brick `#6f5672`, timber `#5a3420`, stone `#ecdcb8`, teal metal `#1c9e9a`. One loud red or green for the thing that matters.
- Dabs about 17 px wide on broad surfaces and smaller where there is detail, all following the form. Light rakes across the ridges.
- The picture ends in a ragged brushed edge with bare linen round it.
- Sets are bold shapes with few parts: a building, a machine with a screen, a cart. The paint supplies the detail.
- Letters belong to the set, painted on signs and screens in a slab face (Alfa Slab One), capitals 60 px or taller.

## Build

### In Bloodshot

1. `film.mjs new <folder> --look painted`. The whole look is ready made: dabs, raking light, linen and the caption strip. Materials are `paint(hex)` and `lamp(hex, power)`.
2. Leave the ray count alone. Each dab averages its colour, so more rays cost four times the time for the same picture.
3. Set the film's `theme` to `Light`, because the captions are dark on a pale strip.
4. `film.mjs check` looks for unsafe flashing in the finished file.

### On the scene kit

The recipe the look was first drawn from. Pass the passes below as `three3D(setup, { render })` ([how](../references/kit.md#3d-and-the-film-pass)). It is a large shader job: allow for it, or offer a style that is ready made.

Four renders a frame at twice the size, then one canvas shader. Sizes are at 1080 wide.

1. **Base.** The lit scene with ordinary materials and shadows, half float, with mipmaps. Nobody sees it; the dabs take their colours from it.
2. **Ids.** The same scene again, writing an object number and the view depth.
3. **Dabs.** Plan them once per geometry, in the object's own space, with seeded points spread over its triangles: width the smaller of 0.085 units and 0.3 of the second-longest side, length 4.6 times the width, surface covered about 2.6 times, direction along the long side give or take 0.34 radians. Never plan again during the film, or the paint boils. Draw them as instanced quads that face the camera. Each takes the average of five base samples under it, only from its own object (test the id), then varies a little in value and warmth. Cut a bristle-edged shape in the fragment shader and write paint height to alpha.
4. **Order.** Give each dab a small depth offset from its seed, so which one lies on top never changes. Drop dabs that face away, and fade in those that are very small on screen.
5. **Letters.** A separate layer, hidden by nearer objects through the depth plate, kept out of the dabs so they stay whole.
6. **Canvas.** Light from the upper left raking over the height plate, a soft roll-off for brights, a faint linen weave, the ragged edge with bare cloth `#e6dcc2`, and the caption strip.
7. Crowds and paper piles are `InstancedMesh` with one plan shared by every copy. Dust, sparks and smoke are loose dabs with their own colour.

### In either

- Choose colours a step more saturated than you want: the light and the linen pull them down. Pale grey goes dirty; use a warm cream.

## Motion and camera

- Slow, weighty camera moves: a push toward the machine, a drift along the wall. No whip pans, because the dabs smear.
- Things swing, sag, pour and pile up. Paper falls slowly, under about 0.6 units a second; faster slips flicker.
- Light carries the turn of the story: the sky darkens, a red lamp comes on, smoke hides the sun.
- Hard cuts between shots, on the line.

## Explainer devices

- Hook number: painted on a screen or a board that lights up on the word.
- Crowd: figures as simple silhouettes with a hat and a coat; one in a loud colour.
- Evidence: a sign, a ledger or a letter filling half the frame.
- Map: land and water as two paints on a table, with a painted line drawn along the route.
- Comparison: two piles of the same slips or coins, side by side in one light.
- Reversal: the lamp goes from green to red, and the sky follows.
- Payoff: the camera pulls out to the whole place, with the consequence lying all round it.

## Captions

Caveat Brush, dark ink `#1d1730` on a strip of cream paint `#fbf1d8`, the spoken word in a deep red. The canvas shader draws the strip and sizes it to the words.

## Score

```json
{ "seed": 41,
  "music": { "bpm": 76, "key": "E", "scale": "dorian", "chords": [1, 6, 4, 5],
    "layers": [ { "inst": "piano", "part": "melody", "octave": 4, "db": -8, "density": 0.35 },
                { "inst": "strings", "part": "chord", "octave": 3, "db": -13 },
                { "inst": "drone", "part": "root", "octave": 2, "db": -16 } ],
    "sections": [ { "from": "<reversal start>", "to": "<reversal end>", "level": 0.2 } ], "reverb": 0.35 },
  "sfx": [ { "type": "thud", "word": "<landing word>" },
           { "type": "tick", "every": 0.12, "from": "<count start>", "to": "<count end>", "db": -10 },
           { "type": "riser", "word": "<disaster word>", "offset": -1.2, "dur": 1.2 },
           { "type": "boom", "word": "<disaster word>", "db": -4 } ] }
```

Replace the `<...>` placeholders with numbers in seconds or words from the script.

## Check the stills

- Dabs are visible on every broad surface and follow its shape. No smooth plastic area is left.
- No black specks, above all in the sky.
- Letters are whole; a word that lost an edge to a dab is too small.
- Light comes from one side, and shadows are coloured, not grey.
- In two frames a tenth of a second apart, the dabs have moved with the set.
- Lamps and explosions flash at most three times in any second.
