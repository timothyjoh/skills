# 3D Type

The spoken words are the picture. Every word is a solid object that lands on a bright floor as it is said, and does what it means: steps are a staircase, a stamp comes down hard, "less" shrinks, "lose" falls over. The camera flies between them like a drone over a stage.

| | |
|---|---|
| Renders in | HyperFrames with three.js ([references/type-3d.md](../references/type-3d.md)); Bloodshot for a richer final from the same film file |
| Drawn with | three.js from the [kit](../type-3d/), 32 pictures averaged for each frame |
| Techniques | [the kit's words, moves and camera](../references/type-3d.md#write-the-film) |
| Best for | Lessons, arguments, exam answers, claims and rules, scripts with strong verbs, films people read with the sound off |
| Less good for | Places, characters, anything that has to be seen (a map, a machine), scripts of soft abstract words |
| Designed at | 16:9; at 9:16 use fewer words in a scene, and let each line fill the width |

## Which engine

| | three.js (default) | Bloodshot |
|---|---|---|
| Look | Bright and clean, like painted plastic | Deeper shadows, colour that bounces between letters, real reflections |
| 60 seconds at 1920x1080, M5 Pro | about 45 seconds | about 18 minutes |
| Use it for | Lessons, drafts, anything that will change | A trailer, a hook, a final for a big screen; Apple silicon Macs only |

Build and correct the film in three.js. When the user asks for Bloodshot or for the best picture, bake the finished film for it. Nothing is written twice.

## Look

- One floor colour from edge to edge, no horizon, no backdrop: a strong blue (paint `#1c3cb8`, which the light brings up to about `#4055d8` on screen). For another mood change the floor and the step together.
- Heavy grotesque capitals (Bricolage Grotesque ExtraBold), 0.42 as deep as they are high, with a small bevel. Lowercase tails would sink through the floor, so everything is in capitals.
- White is speech. Yellow is the thing being explained. Orange is what opposes it, or what goes wrong. Give each colour one meaning and keep it for the whole film.
- Gold metal only for money or a prize. Prints and labels in pale blue.
- Three sizes in a scene: small words 0.7 to 1, words that count 1.2 to 1.7, one word at 2 to 3.
- Props are plain solids: blocks, steps, stands, a ball, coins. No icons and no pictures.

## Motion and camera

- A word lands within a tenth of a second of being said. The one big move of a scene lands on its key word.
- Choose the move by the verb. At least one word in every scene acts out its meaning; the others land and stand still.
- One idea returns through the film in a new form (the staircase of the start comes back when the parts come apart). It makes the film feel written, not decorated.
- The camera drifts all the time, a few degrees of turn in each scene, and crosses to the next scene in about half a second. Words sink into the floor before it goes. That takes about 0.75 seconds in all, so write the pauses into `script.json`: `"gap": 0.6`, and a `pause` of up to 1 where a scene changes.
- The floor shakes only for heavy landings, two or three in a film.

## Explainer devices

- Hook: the word that matters lies flat on the floor from frame 0 and swings upright when it is said (`wake`).
- Process: a staircase, one step for each stage, each word landing on its own step (`s.stairs`). A ball runs down it to trace the steps.
- Comparison: stands of rising height with one name on each, and a ball that moves to the answer.
- Rule or repeat: the same word again at the same distance, on the same beat.
- Record: a word hops and leaves prints on the floor (`hop`, `s.print`).
- Less, more: the word changes size (`scale`).
- Reversal: a giant "NO." comes down and knocks the wrong answer away (`stamp`, `thrown`, `s.shake`).
- Question to think about: hold the shot and let the question mark jump at each tick (`swell`).
- Payoff: everything that matters in one wide shot, and one last small move.

## Captions

None. The words on the floor are the captions, so every spoken word must be on the set and readable: the audit in the reference checks each one.

## Score

```json
{ "seed": 21,
  "music": { "bpm": 104, "key": "D", "scale": "major_pentatonic", "chords": [1, 4, 5, 1],
    "layers": [ { "inst": "pluck", "part": "arp", "octave": 4, "db": -12, "rate": 8 },
                { "inst": "bass", "part": "root", "octave": 2, "db": -10 },
                { "kit": "soft", "db": -14 } ],
    "sections": [ { "from": "<think start>", "to": "<think end>", "level": 0.1 } ], "reverb": 0.15 },
  "sfx": [ { "type": "thud", "word": "<heavy landing word>" },
           { "type": "tick", "every": 0.6, "from": "<think start>", "to": "<think end>" },
           { "type": "hit", "word": "<reversal word>" } ] }
```

Sound the big landings only. A thud under every word turns into a drum roll. Replace the `<...>` placeholders with numbers in seconds or words from the script.

## Check the stills

- With the sound off, you can read what is being said at every still.
- Letters stand on the floor or a step and throw a shadow there. None sinks in or floats, unless it is meant to.
- No row hides the feet of the row behind it.
- Each colour means the same thing it meant in the first scene.
- The key word is the largest thing in the frame.
- Frames taken in the middle of a camera move show blank floor or whole words, never a pile of letters.
