# Tabletop Miniature

A small model set photographed for real: plaster buildings, enamel letters and polished gold on a paper sweep, a long lens with a shallow focus, soft window light and true motion blur.

| | |
|---|---|
| Renders in | Bloodshot |
| Drawn with | Path-traced 3D with nothing drawn on top: [the `tabletop` look](../../bloodshot/references/looks.md#tabletop) |
| Techniques | [the Bloodshot route](../references/bloodshot.md) |
| Best for | Money, trade, products, objects that land, stack and tip, one idea made solid |
| Less good for | Crowds of characters, long films (it is the slowest style), fast comedy |
| Designed at | 9:16; at 16:9 lay the set out along the sweep and pan along it |

## Look

- Materials do the work: chalky plaster, enamel under a clear coat, brushed steel, gold with soft reflections, a little glass. At most one glowing thing.
- One quiet background colour on a seamless sweep: deep teal, warm grey, dusty rose. Props in cream and one accent, red or green.
- Key light from the upper left like a window, a warm fill, a thin edge light from behind. No black shadows.
- Shallow focus: the subject is sharp, coins or props close to the lens and the far wall are soft.
- Words are solid objects on the table: thick enamel capitals that cast shadows.

## Build

1. `film.mjs new <folder> --look tabletop`. Fill a `Table` with `s.put(prop, pose)` for the opening and the closing of the shutter, and call `shoot`.
2. Work with `Mood { rays: 24u32, ..day() }`. Render the last pass at the standard 48 when the user can wait.
3. Bevel every edge a little (the `r` in `block`): a real model has no knife edges, and the bevel catches the light.
4. `gold()` and `steel()` need something to reflect. Leave the look's light cards in place.

For another engine this style does not carry over: its whole effect is real light. Offer [toy-brick](toy-brick.md) or [paper-shadowbox](paper-shadowbox.md) there instead.

## Motion and camera

- Weight: things drop, land on the word, bounce once and settle; the letters shiver. Nothing floats without a reason.
- The camera makes one slow arc or push per shot, never faster than a hand on a slider.
- Stay in a shot for 2.5 to 4 seconds. Two or three landings are enough to fill one.

## Explainer devices

- Hook number: enamel digits dropped on the table in front of the set.
- Crowd: rows of the same small object (coins, pegs, cups) with one in the accent colour.
- Evidence: a card or a banknote standing on a small stand.
- Map: a relief of the land in plaster, with pins and a thread.
- Comparison: two stacks to scale on two stands.
- Reversal: the thing tips over, a green tick is knocked down by a red word.
- Payoff: the light goes from day to evening (`night()`), with one lit window or lamp left.

## Captions

Poppins Bold, white with the spoken word in warm yellow `#ffcd54`, on a dark plate at 70 percent.

## Score

```json
{ "seed": 12,
  "music": { "bpm": 96, "key": "F", "scale": "major", "chords": [1, 6, 4, 5],
    "layers": [ { "inst": "musicbox", "part": "melody", "octave": 5, "db": -9, "density": 0.35 },
                { "inst": "pluck", "part": "arp", "octave": 4, "db": -14, "rate": 8 },
                { "inst": "bass", "part": "root", "octave": 2, "db": -10 } ],
    "sections": [ { "from": "<reversal start>", "to": "<reversal end>", "level": 0.1 } ], "reverb": 0.2 },
  "sfx": [ { "type": "thud", "word": "<landing word>" },
           { "type": "chime", "word": "<success word>" } ] }
```

The engine's own `stamp_thunk` and `strike` (metal, wood, glass) suit this style better than synthesised thuds; use one or the other for each landing. Replace the `<...>` placeholders with numbers in seconds or words from the script.

## Check the stills

- It could be a photograph of a model: soft shadows, rounded edges, real reflections.
- Every prop touches the table and throws a shadow there. Nothing floats, sinks in or passes through another.
- The subject is the sharpest thing in the frame.
- Metal shows light and dark, not one flat colour.
- Shadows and undersides are free of grain.
