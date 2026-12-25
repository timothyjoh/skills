# Woodblock Print

An animated woodblock print: flat shapes cut into three plates and printed through a shader with slight misregistration, wood grain and paper fibre. Storm seas with clawed foam, banded clouds and one red sun, moving on twos like a print that has come to life.

| | |
|---|---|
| Renders in | fframes ([references/fframes.md](../references/fframes.md)) |
| Drawn with | SVG plates printed through SkSL shaders |
| Techniques | [printing plates](../references/techniques.md#printing-plates-canvas-layers-through-a-medium-shader), [cadence on twos and threes](../references/techniques.md#cadence-ones-twos-threes-and-stop-motion), [explainer devices](../references/techniques.md#explainer-devices) |
| Best for | History, nature, weather, the sea, voyages, any story with one big natural event |
| Less good for | Dense data beats, modern technology, close facial acting |
| Designed at | 16:9; for 9:16 stack the picture (sky and wave above, boats below) and keep the printed border on all four sides |

## Look

- Strictly flat and 2D. Never fake depth with shading; the only gradient allowed is the graded ink wipe across the top of the sky (light at the horizon, dark at the top edge), printed from the light block.
- Palette: cream paper `#f1e6cf`, pale blue-grey `#a9b8c2`, Prussian blue `#1f3a5f`, indigo `#14213d`, key-line black `#1b1b22`, and one red `#c8402f` kept for the sun, the seal and whatever the narration singles out.
- Water, cloud and wind are bold stylised shapes: wave crests curl over into rows of clawed foam fingers with flung foam dots; clouds are stacked rounded bands outlined in the key line; wind is a set of parallel curved strokes.
- The print sits on a sheet with a 40 px plain border and a deckled outer edge, on a dark mount `#2a2420`. A cartouche (a small bordered box, top right) holds labels; a red rectangular seal with invented, illegible marks sits in a corner.
- People and boats are small and simple: flat fills inside a key line, original designs, no recognisable print recreated.

## Build

1. Three plates per print, each an SVG group in flat ink colours: the light block (pale blue-grey areas and the sky wipe), the deep block (Prussian blue, indigo and the red) and the key block (all outlines, foam fingers, wind lines, fine detail).
2. A shader cannot take an SVG group as its input, so print each plate this way: an SkSL shader (`fframes::Shader::sksl`) draws the ink density for the whole frame, that image becomes the group's alpha `<mask>`, and the group is laid on the paper with `mix-blend-mode:multiply`. White shapes in a plate cut the other plates out, so a shifted plate shows real slivers of paper.
3. The density shader takes the plate, the drawing number, the beat, how much ink has transferred and the plate's offset as uniforms, and combines:
   - wood grain: 8 to 12 percent, from noise stretched along a fixed grain direction per plate, bent by a few knots, plus faint ring lines from a slow sine;
   - uneven ink: low-frequency blotches between 0.85 and 1.0 density, partly new in every drawing, heavier toward plate edges;
   - paper fibre: fine noise and a few long thin fibres that lighten the ink; this never moves;
   - a rough edge to the printed block.
4. Misregistration: move each plate's group, and its shader offset, 1 to 3 px by a hash of plate and drawing number. A new print every drawing.
5. A second shader draws the sheet: cream paper with a noisy rectangle for the deckle, the border left bare.
6. Shapes are closed paths of a few Bezier curves. A wave is a spine curve with 8 to 14 fingers along its crest; each finger is a short hook whose curl and length are parameters, so the crest can grow, claw and collapse. fframes has no path helpers, so write the smoothing, sampling and offset functions once in a `geom.rs`.
7. An SVG stroke has one width. For a brush-like key line, add a second, slightly shifted stroke.
8. The key block prints last and slightly heavier, so it always sits on top.

## Motion and camera

- Plates redraw on twos; the sea and foam on threes. Misregistration and ink unevenness re-seed per drawing; the paper fibre stays fixed because the paper does not move.
- The camera is mostly locked, as if looking at a print on a wall: a slow slide of the sheet of 1 to 2 percent on ones per beat, never a 3D move.
- The one big event (a wave rising, curling and breaking) takes about 1.5 s: fingers lengthen, curl over and fall on the spoken word, with a 6-frame decaying shake.
- Scene changes reprint: on a beat start the light block appears, then the deep block 6 frames later, then the key block 6 frames after that. A new sheet can also slide in over the old one.

## Explainer devices

- Hook number: large numerals cut into the key block and printed in the sky or in the cartouche; the counter steps on twos so it reads as successive prints.
- Crowd or grid: twelve small boats or figures in a 6 by 2 grid; on the number word the one that matters reprints in red.
- Map or diagram: a coastline in key line with the graded sky wipe for sea; the region fills with the deep block in a wipe, red seal dots stamp on where things happened.
- Comparison: wave crests or cloud bands of different heights side by side, each rising to its value.
- Reversal: the claim sits in the cartouche; on the word a thick red brush bar strikes it through, the plates jump 8 px out of register for two drawings and the music drops.
- Payoff: the storm clears to an empty sea under the red sun, with a carved question mark in the cartouche held for the final line.

## Captions

fframes's `Captions` component with a bold serif (Shippori Mincho B1 ExtraBold, its `.ttf` in `media/`), about 95 px on a tall frame, cream `#f1e6cf` with an indigo `#14213d` outline, the spoken word in the red `#c8402f`. Keep captions in the bottom border and margin, off the wave. Red on the dark mount has only about 3 to 1 contrast, so keep the outline.

## Score

```json
{ "seed": 11,
  "music": { "bpm": 84, "key": "D", "scale": "in_sen", "chords": [1, 4, 1, 5],
    "layers": [ { "inst": "koto", "part": "melody", "octave": 5, "db": -6, "density": 0.4 },
                { "inst": "flute", "part": "melody", "octave": 5, "db": -12, "density": 0.25 },
                { "inst": "drone", "part": "chord", "octave": 2, "db": -16 },
                { "kit": "taiko", "db": -10 } ],
    "sections": [ { "from": "<reversal start>", "to": "<reversal end>", "level": 0.05 } ], "reverb": 0.3 },
  "sfx": [ { "type": "water", "at": 0, "dur": "<film length>", "db": -8 },
           { "type": "wind", "word": "<storm word>", "dur": 3.0, "db": -10 },
           { "type": "drum", "word": "<wave breaks word>" },
           { "type": "stamp", "word": "<lit element word>" },
           { "type": "scratch", "word": "<reversal word>" },
           { "type": "boom", "word": "<payoff word>" } ] }
```

Sparse wooden percussion: taiko on the big moments, a stamp for each seal, sea and wind ambience underneath.

## Check the stills

- A sliver of misregistration is visible at some key-line edges (colour or bare paper peeking out beside the black line).
- Wood grain shows inside the large flat blues; paper fibre shows in the cream.
- Only the five print colours plus the red, and the red appears in at most two places.
- Wide shots show the border and deckled sheet edge; nothing is shaded like a 3D object.
