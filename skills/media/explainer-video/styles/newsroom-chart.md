# Newsroom Chart

A print newspaper graphic that builds itself: a serif headline, thin rules, one chart at a time, engraved pictures, and an editor's hand-marked notes in red. Calm, exact and quick to read.

| | |
|---|---|
| Renders in | HyperFrames ([references/hyperframes.md](../references/hyperframes.md)) |
| Drawn with | One 2D canvas |
| Techniques | [explainer devices](../references/techniques.md#explainer-devices), [multiplane camera](../references/techniques.md#multiplane-camera) for the moves over the sheet |
| Best for | Numbers with a source, before and after, trends, "how much did it cost" |
| Less good for | Mood pieces, character comedy, topics with no numbers |
| Designed at | 9:16, one column; at 16:9 put the headline and text beside the chart |

## Look

- Paper: warm newsprint white `#f7f4ec` with a very faint fibre texture. Ink `#1a1a1a`, secondary grey `#6b6862`, hairlines `#cfcac0`, one red `#c8102e` for the thing that matters. A single muted blue `#5b7c99` is allowed for a second data series or for sea on a map.
- Page furniture: a thin double rule at the top, a small section word in spaced capitals, a serif headline set left (no more than seven words), and a one-line source note in small grey type at the foot of the chart. No logos or real newspaper names.
- Type: headlines in a high-contrast serif (Playfair Display, Source Serif or close); figures and labels in a plain sans with tabular figures (Libre Franklin, Source Sans or close).
- Chart ink is spare: light horizontal gridlines, direct labels at the data and no legend box, no borders, no gradients, no shadows, no 3D.
- Pictures are engraved-style spot illustrations: ink line with parallel hatching for tone, no solid grey fills.
- Editor's marks: loose red pen circles, arrows, underlines and short handwritten notes, slightly uneven, never more than two on screen.

## Build

1. Lay out one long sheet in its own coordinates, with a single column grid and 72 px margins. Everything sits on the grid except the red pen. Later beats are further down or across the same sheet, and `drawScene` moves the sheet under a fixed frame.
2. Hatching: parallel lines whose width carries the tone, as a burin cuts them. Build each line as a thin filled shape whose width at each point comes from a shade function (0 to 1), clip it to the picture's outline, and keep the result as a `Path2D` made once at load.
3. Pen marks: a list of points with a little seeded wobble and a width that swells in the middle. Draw the first `p` of its length, with `p` running 0 to 1.
4. True scale always: bars, areas and distances match their numbers, and axes start at zero. Work out sizes from the numbers in code, never by eye.
5. Playfair Display's default digits are old style, and a canvas cannot switch to its lining figures. Set large numbers in a serif whose digits already line up (check a still), or make a renamed copy of the font with its digit code points mapped to the `lnum` glyphs.
6. Greeked text columns (rows of short grey bars) fill empty parts of the page, so the camera never crosses bare paper.

## Motion and camera

- Rules draw on first (0.3 s), then the headline, then axes, then data, then the red mark on the word. Each has its own motion: rules draw, type rises from behind its rule, bars grow from the baseline, the pen writes stroke by stroke in 0.3 to 0.5 s.
- The camera moves over the sheet as if over a newspaper on a desk: slow pans and pushes with soft eases, on ones. No rotations over 2 degrees.
- Between beats the camera travels to the next part of the page, or a fold passes over. The reversal is a hard cut or a page turn.
- Nothing bounces. Something small is always moving: a counter, a pen, the slow push.

## Explainer devices

- Hook number: the figure as a very large serif numeral, counting up, with a red pen circle on the word.
- Crowd or grid: rows of small engraved figures as a unit chart, one mark each; the one that matters turns red.
- Map: an ink coastline with a hatched sea edge, places as small open circles with direct labels, the route drawn as a red dashed line, distances and counts as notes.
- Comparison: two bars or two stacks to true scale from one baseline, values set directly above them; a red arrow points to the one that is easy to miss.
- Reversal: the claim as a printed headline; a red pen strikes it through and writes the correction above it.
- Payoff: the last chart or picture fills the page, with one red mark and nothing else in colour.

## Captions

The label sans in bold, ink `#1a1a1a` on a paper-coloured strip, the spoken word in red: set `--caption: #1a1a1a; --spoken: #c8102e`, give `.cap p` a `#f7f4ec` background and take its text stroke away.

## Score

```json
{ "seed": 17,
  "music": { "bpm": 92, "key": "D", "scale": "dorian", "chords": [1, 4, 6, 5],
    "layers": [ { "inst": "piano", "part": "arp", "octave": 4, "db": -8, "rate": 8 },
                { "inst": "bass", "part": "root", "octave": 2, "db": -12 },
                { "kit": "soft", "db": -18 } ],
    "sections": [ { "from": "<reversal start>", "to": "<reversal end>", "level": 0.05 } ], "reverb": 0.15 },
  "sfx": [ { "type": "paper", "word": "<page move word>", "db": -6 },
           { "type": "tick", "every": 0.08, "from": "<count start>", "to": "<count end>", "db": -8 },
           { "type": "stamp", "word": "<key number word>" },
           { "type": "scratch", "word": "<reversal word>" },
           { "type": "hit", "word": "<payoff word>", "db": -4 } ] }
```

A quiet piano figure under the voice. Paper for page moves, a stamp on the number that matters, a scratch as the pen strikes the headline.

## Check the stills

- It reads as a printed page: paper ground, hairlines, serif headline, no gradients or drop shadows.
- Red marks only what matters, in at most two places.
- Every bar and area is to true scale and labelled directly.
- Pen marks look drawn by hand and do not cover the figures.
- Labels do not touch map lines or each other.
- The smallest type is readable at phone size (32 px or more at 1080 wide).
