# Flat Type in 3D Space

The spoken words are the picture. They are ordinary flat letters, set like a bold poster, and everything happens to them in depth: words swing in like doors, the camera turns a corner to the next wall of text, a drum rolls to the next step, a sheet of new colour slams across the screen. Whatever moves, the words you are reading face you.

This is the 3D kinetic typography to use when the user asks for kinetic type and names no other look. [type-3d](type-3d.md) is the other kind: solid letters standing on a floor.

| | |
|---|---|
| Renders in | HyperFrames with three.js ([references/flat-type-3d.md](../references/flat-type-3d.md)) |
| Drawn with | three.js from the [kit](../flat-type-3d/): flat shapes, no light, 24 moments averaged for each frame |
| Techniques | [the kit's calls](../references/flat-type-3d.md#write-the-film) and [recipes](../references/flat-type-3d.md#recipes) |
| Best for | Lessons, arguments, exam answers, claims and rules, hooks, films people read with the sound off |
| Less good for | Places, characters, anything that has to be seen (a map, a machine) |
| Designed at | 16:9; at 9:16 use fewer words in a scene and shorter lines |

## Look

- Three flat colours: black `#0b0b0b`, white, one yellow `#ffe100`. No grey, no gradient, no shadow, no light, no texture, no outline.
- Only pairs of strong contrast: white or yellow on black, black on white or yellow. These all measure 15 to 1 or more. Never yellow and white on each other. A brand colour may replace the yellow when it keeps at least 7 to 1 on the black and black keeps 7 to 1 on it.
- Every scene has one ground colour from edge to edge. The next scene has another, so a change of thought is a change of colour.
- One heavy, wide grotesque in capitals and lowercase (Archivo, weight 800, width 112). No second font.
- Lines are set to one width, like a poster, so short lines come out large. Two or three sizes in a scene, the word that matters largest.
- Yellow on black marks the word that matters, one or two in a scene. On white or yellow grounds, size does that job.
- Letters have no thickness. Seen from the side they vanish: that is how they come and go.

## Motion and camera

- Words turned at most 25 degrees from the viewer while they are read, usually about 5. Steep angles belong to the quarter of a second in which something arrives or leaves.
- A word is there within a tenth of a second of being said, and settles with one small swing past its place.
- Mix the ways in: doors on an edge, words out of the distance, letters flipping one after another. One way for each line, not one for each word.
- The camera drifts a few degrees across every scene and never stops. The large moves (a corner, a drum, a dive) take 0.35 to 0.5 seconds.
- Every scene has one idea in depth that says what the words say. Plain posters may stand between them, never two in a row.

## Explainer devices

- Hook: the claim on one wall, then the camera turns a corner to the question on the next.
- Steps of a process: a drum with one step on each face. It rolls on the word that starts the step, with a large number at the left.
- Path or trace: words one behind another. Each folds away and the camera flies through to the next.
- Question to think about: the wall sways and each letter of the key words turns once in the silence.
- Reversal: "No." comes from behind the viewer and fills the picture.
- Always, every time: copies of the word one behind another into the distance.
- Record, page, document: a sheet in the other colour folds open from its top edge with the words on it.
- Less, fewer: the word moves away and gets small. Apart, separate: its letters part to different depths. Loose, risky, free: its letters drift off into the distance while the rest of the sentence stands still.
- Change of subject: a door of the next colour, the camera falling into the dot of a question mark, or a full stop that comes at the viewer.
- Payoff: the rule on two walls, a corner between them, then stillness.

## Captions

None. The words are the captions, so every spoken word must be on screen and readable: the audit in the reference checks each one.

## Score

```json
{ "seed": 9,
  "music": { "bpm": 112, "key": "E", "scale": "minor_pentatonic", "chords": [1, 1, 4, 5],
    "layers": [ { "inst": "bass", "part": "pulse", "octave": 2, "db": -9 },
                { "inst": "pluck", "part": "arp", "octave": 4, "db": -14, "rate": 8 },
                { "kit": "synth", "db": -13 } ],
    "sections": [ { "from": "<think start>", "to": "<think end>", "level": 0.2 } ], "fadeIn": 0.2, "fadeOut": 1.6, "reverb": 0.12 },
  "sfx": [ { "type": "whoosh", "at": "<camera turn start>", "db": -12, "dur": 0.4 },
           { "type": "thud", "at": "<drum face lands>", "db": -8 },
           { "type": "paper", "at": "<door starts>", "db": -8 },
           { "type": "riser", "at": "<dive starts>", "db": -14, "dur": 0.35 },
           { "type": "boom", "word": "<reversal word>", "db": -4 } ] }
```

Sound the camera, the drum and the doors, not the words. Replace the `<...>` placeholders with numbers in seconds or words from the script.

## Check the stills

- With the sound off, you can read what is being said at every still, without tilting your head.
- Three colours and nothing between them, except the blur of something moving.
- The word that matters is the largest or the only yellow one.
- No word is cut by a sheet or lies on another word.
- Two scenes in a row do not have the same ground and the same layout.
- Stills taken in the middle of a camera move show depth: edges running away, words seen from the side.
