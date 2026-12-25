# Spot Colour

A flat storybook drawn in near-black, charcoal and white with one spot colour, signal orange by default. Quiet night sets made from a few grey planes, one small mascot drawn in the spot colour, full-frame floods of that colour behind the key objects, and captions in a heavy grotesk that sit in the middle of the frame. It reads as a calm, warm, slightly wry personal story.

| | |
|---|---|
| Renders in | Remotion |
| Drawn with | SVG (React) |
| Techniques | [SVG motion graphics](../references/techniques.md#svg-motion-graphics), [explainer devices](../references/techniques.md#explainer-devices) |
| Best for | Personal and anecdotal true stories, AI and tech stories with one character, "a thing happened" narratives, stories built on quotes from a post, chat or article |
| Less good for | Dense statistics (use mono-motion-graphics), anything that needs real colour coding |
| Designed at | 9:16; at 16:9 put the set on the left two thirds and the caption beside it on the right |

## Look

- Three values of dark plus white. Base black `#0A0A0A`; ground and far planes `#101010` and `#141414`; walls, hills, devices and furniture `#1C1C1C` and `#262626`; outlines and edge highlights `#3A3A3A`; white `#FFFFFF` for text, stars and line props. No gradients anywhere.
- One spot colour: orange `#FB5212` by default. Put it in `const SPOT` at the top of the scene so one line changes it. Derive everything else from it: a light tint (`mix(SPOT, #FFFFFF, 0.2)`) for moon craters, a dusty tint (`mix(SPOT, #9F9F9F, 0.45)`, about `#D2775A` for orange) for the mascot body, a dull tint (`mix(SPOT, #0A0A0A, 0.55)`) for rings and dashes, and `rgba(SPOT, 0.35)` for signal rings. `mix` and `rgba` are not in the kit: write them beside the scene (hex to RGB, then lerp each channel). If the user names a colour, use it; teal `#18C29C`, electric blue `#2F6BFF`, acid yellow `#E8E200` and hot pink `#FF3D8B` all hold up on this black. The spot colour carries meaning: what is lit, what is wanted, what is said. Everything else stays grey.
- Without a flood, the wall around a window is `#1C1C1C` and the window frame `#141414`.
- Floods: about one beat in three (in a film of six beats or fewer, two floods are enough) puts a full-bleed block of the spot colour behind the subject, as the wall around a window, the wall behind a clock or the desk under a document. Floods change the rhythm. They are never decoration.
- Sets: hard-edged flat polygons and no outlines, except at the 2 px `#3A3A3A` edge on windows, devices and phones. A night sky with 60 to 120 white star dots of 2 to 5 px (a quarter of them at 50 percent opacity); a spot-colour moon (a disc with two light-tint craters, sometimes with one or two faint dull-tint rings) that becomes a crescent to show time passing; low charcoal hills; dark water drawn as horizontal dashed grey lines; a house with one lit window in the spot colour; pine trees as stacked charcoal triangles.
- A mascot: one small character in the dusty tint of the spot colour, built from simple shapes (a starburst of 12 rounded petals about 1.1 times the body diameter long and slightly uneven, a blob or a round body), with two black arc eyes and nothing else. Expressions come from the eyes only: arcs up for happy, dots for alert, lines for asleep. It has a home object, such as a small dark box with grille lines and one spot-colour LED, that it sits on in most beats.
- Props are line drawings in white (antennas, cables, ladders, hands in white gloves with black outlines) or dark planes with a spot-colour detail (a REC label, a clock wedge, a tag).
- Quote cards: a white `#FAFAFA` paper card with a hairline header (a small caps source name), a serif headline (`Newsreader` or `Source Serif 4`) and grey serif body text. The key phrase gets a spot-colour highlighter band behind the black text. For the pull quote, lift the phrase out into a larger card with a hard black offset shadow (8 to 12 px down and right, no blur).
- Chat screens: a dark phone (`#141414`, radius 48, a notch, a status bar with time and battery), a header with the mascot icon and a name in white, and messages as spot-colour bubbles (radius 14) with near-black `#1A0A04` text.
- Labels: mono capitals (`JetBrains Mono` Bold) in a white box with black text, or a spot-colour box with dark text for a date or counter.
- Type: captions and headings in `Bricolage Grotesque` ExtraBold (800), tight tracking (-0.01em). Imports: `@remotion/google-fonts/BricolageGrotesque`, `@remotion/google-fonts/Newsreader`, `@remotion/google-fonts/SourceSerif4`, `@remotion/google-fonts/JetBrainsMono`. Call each `loadFont("normal", { weights: ["800"], subsets: ["latin"] })` (with the weight you use) at module scope.

## Build

1. One full-frame `<svg>` per beat. Read `useCurrentFrame()` once at the top of the scene and pass that global frame to each set as a prop, then pick the set with `beatAt(frame).index`. Inside a `<Sequence>` the hook returns local frames, which do not match `at()` and `beatRange()`. Make a `Set` component for each recurring location: window view, house exterior, phone, document, map. Beats that return to a place reuse the same set with different props, so the world feels continuous.
2. Layout at 9:16: the picture fills the top 55 to 60 percent and ends on a hard horizon (a table edge, a sill or the ground at about y = 0.55 to 0.60 of the height). The caption sits just under that edge. The bottom third is quiet furniture in `#101010` to `#141414` (a drawer front with one rounded handle, a floor) and carries no information. Window set at 1080 by 1920: outer frame x 24 to 1056, y 140 to 1075; sill y 1075 to 1112; hill peaks near y 690; horizon band y 806 to 828; mascot about 200 px across on its box (220 by 230 px) on the sill at the right; drawer front x 78 to 1002, y 1462 to 1792 with a 156 by 24 px handle.
3. `Mascot` (props: x, y, scale, mood, bob) with petals as rotated rounded rects around a circle. The idle animation is a slow bob of 3 px on a 2 s sine and a petal rotation of ±4 degrees. `Stars` takes a seed and computes positions from a seeded random, so they never jump between beats.
4. Signals: concentric circles in the dull tint, 1.5 to 2 px stroke, born every 0.6 s at the source, growing to 3 to 4 times their size while their opacity falls to 0. Dashed paths (`strokeDasharray="10 8"`) for routes, cables and water. Dashed outline boxes for something that is missing or still on its way.
5. Highlighter: a spot-colour `rect` behind each line of the phrase, its width grown from 0 to full over 8 frames with `easeOutCubic`, starting on the first word of the phrase.
6. Chat typing: each message bubble pops in, then its words go from 35 percent opacity to 100 percent one by one, in step with the spoken words (`at(word)`). If the bubble text differs from the narration, spread its words evenly between the first and last word of the line that introduces it.
7. Clock or dial: a black face on a spot-colour flood, white ticks, mono numerals, and spot-colour wedges that fill clockwise on the words that name a time.
8. Maps: top down, land in `#3A3A3A`, water in black with a faint 40 px grid, the route as a dashed white line, places as mono labels in white boxes, and moving things as small white arrowheads with signal rings.

## Motion and camera

- Mostly held frames. The set does not move. Life comes from small loops: the mascot's bob, star twinkle (a few stars fade between 50 and 100 percent opacity), signal rings, the LED blinking every 2 s.
- Events land on the word: props slide 20 to 40 px into place with `backOut(prog(frame, at(word), 9))` from `src/lib/motion.ts` (or `pop(frame, at(word), 9)` for a scale-in), labels and tags pop, and highlighter bands sweep.
- Hard cuts between locations, on `beatRange(i).from`. No fades, and a flood arriving is a hard cut too unless it wipes (below). When the story returns to a location, use the same framing as before so the cut reads as "back here".
- Inside one location, change the framing with a slow push of 3 to 5 percent over the beat, scaled around a point on the horizon (x = width / 2, y about 0.35 of the height) and applied to the picture group only, never the floor or captions, or a cut to a tighter crop of the same set.
- A flood can arrive as a hard cut on the word, or as a wipe from the top edge over 6 frames.

## Explainer devices

- Hook number: a mono counter in a spot-colour label box (`2021`, `$40`), or the clock with a spot-colour wedge that fills on the number word.
- Crowd or grid: a row of identical grey mascot silhouettes; the one that matters fills with the spot colour and gets eyes.
- Evidence card: the white quote card on a spot-colour flood, with the key phrase highlighted, then pulled out large with the hard shadow.
- Map or diagram: the top-down map with signal rings on every moving thing, each ring in the dull tint, and the one the story follows in full spot colour.
- Comparison: two sets side by side or one set before and after (a dashed outline box, then the real object in its place).
- Reversal: the flood drops out to black for one beat, the mascot's eyes go to flat lines, and the music cuts.
- Payoff question: back to the opening set, same framing, with one thing changed (the object now present, the moon now a crescent), held quietly under the last line.

## Captions

Use `renderPage` to draw the captions like the reference: Bricolage Grotesque ExtraBold, white, the spoken word in the spot colour, no outline. Size them at 5 to 6 percent of the short side (about 60 px at 1080 wide), on one line where possible. Place the line just under the horizon of the set, about 0.60 to 0.62 of the height on 9:16: `renderPage` ignores the `bottom` prop, so return a full-width, centred flex row with `position: absolute` and `top: 0.61 * height`. `renderPage` gets `t` in seconds; use `beatAt(Math.round(t * FPS))` when the caption depends on the beat. Most captions sit in a black pill (`#0A0A0A`, radius 8, padding 0.25em 0.45em), floor included; leave the pill off only over flat black sky. Over a spot-colour flood, the spoken word in a pill switches to white on black, so the highlight never meets its own colour.

## Score

```json
{ "seed": 11,
  "music": { "bpm": 84, "key": "D", "scale": "major_pentatonic", "chords": [1, 5, 6, 4],
    "layers": [ { "inst": "musicbox", "part": "melody", "octave": 5, "db": -10, "density": 0.4 },
                { "inst": "pluck", "part": "arp", "octave": 4, "db": -16, "rate": 8 },
                { "inst": "pad", "part": "chord", "octave": 3, "db": -18 },
                { "inst": "bass", "part": "root", "octave": 2, "db": -14 } ],
    "sections": [ { "from": "<reversal start>", "to": "<reversal end>", "level": 0.05 } ], "reverb": 0.3 },
  "sfx": [ { "type": "water", "at": 0, "dur": "<film length>", "db": -20 },
           { "type": "pop", "word": "<first prop word>" },
           { "type": "typewriter", "every": 0.09, "from": "<chat start>", "to": "<chat end>" },
           { "type": "chime", "word": "<key moment word>" },
           { "type": "scratch", "word": "<reversal word>" },
           { "type": "boom", "word": "<final reveal word>" } ] }
```

Replace the `<...>` placeholders with numbers in seconds or words from the script. Drop the `water` bed if the story has no water in it, and use `wind` for outdoor night sets.

## Check the stills

- Only black, the greys, white and the one spot colour (with its tints); nothing else crept in. Quote cards are the only large white areas.
- About one beat in three has a spot-colour flood, and no two flood beats in a row look the same.
- The caption sits just under the horizon, never in the bottom third, and is readable at phone size; it has a pill wherever it crosses picture or a white card.
- The mascot is the same shape, size and colour in every beat it appears in.
- Each beat has one spot-colour focus; if three things are orange, two of them should be grey.
- Highlighted phrases and chat words are readable; text in bubbles is dark on the spot colour, never white.
