# Dusk Poster

A travel poster at sunset that moves. Real 3D, drawn with a handful of flat colours and no outlines: a huge sun with flat rings round it, something enormous in shadow in front of it, one tiny figure in a bright coat, black land across the bottom. On the turn of the story the whole palette flips from orange and plum to teal, and flips back when it is put right.

| | |
|---|---|
| Renders in | HyperFrames, on the [scene kit](../references/kit.md), with its own files in [dusk-poster/](../dusk-poster/) |
| Drawn with | three.js: `three3D` with the materials in `look.js` and the person in `figure.js` |
| Techniques | [instanced systems](../references/techniques.md#instanced-systems) |
| Best for | A person against something huge, loss and return, awe, fear of a technology, myths, short true stories with one turn |
| Less good for | Numbers, lists, dialogue between several people, faces, busy streets |
| Designed at | 9:16; at 16:9 the same sets work with the camera lower and the figure further away |

## Start

```bash
node <skill>/scripts/new-scene.mjs --dir <project>/hyperframes/dusk-poster --narration <project>/narration --fps 24 --look dusk-poster --title "<title>"
```

It gives you a working film for any narration: a figure walks toward a ring of stone, and the mood flips on the last beat. Take stills of it first, so you know the machine works, then change it into your story. `look.js`, `figure.js` and `scene.js` in `assets/` are yours after the first run.

[old-light/scene.js](../dusk-poster/old-light/scene.js) is a finished film of five shots in 13.7 seconds, with its `script.json` and `score.json`. Read it for the parts you need: a tower of loose blocks, a sea and a rowing boat, a spiral stair, a lens that lights up. It names the words of its own script, so it runs only with that script.

## Look

- Light picks the colour. Every surface has five inks, darkest to brightest: `[deep, shade, mid, lit, edge]`. Most of a frame is `deep`, `shade` and `mid`; `lit` is a side or a top; `edge` is a thin line. If more than about a third of the giant is `lit`, move the light.
- The light comes from the side and a little behind the subject, whatever way the camera looks. In `old-light`, `keyFrom(left, up, behind)` sets it from the camera's own direction. Where the figure's dark legs must read, light the wall behind them instead.
- The sun is a flat disc with five flat rings. The key light is a separate setting and does not have to point at the disc.
- One accent for the whole film, on the person: a yellow coat by default. Nothing else gets that colour except the spoken word in the captions.
- Scale does the drama. The giant fills two thirds of the frame, the figure a tenth or less in the wide shots. One closer shot per film, no nearer than the whole body.
- Black land, a rock or a doorway in front frames the picture and holds the captions.
- Bevel every edge (`bevelSize`): the cut edge is what catches the light. A plain `BoxGeometry` looks dead.
- Draw your own giant and your own person for each story. Do not copy the characters or places of the short that gave the look its idea.

## The parts

| From `look.js` | What it does |
|---|---|
| `ink(warm, cold, { rough, grain, rim, glow, side })` | A surface in five flat inks, for the two moods. `rough` tears the edge of the shadow (0.6 stone, 0.12 cloth), `grain` is the size of the tears (larger number, smaller tears), `rim` draws a bright line toward the light, `glow: 1` ignores the light. |
| `flat(warm, cold, { air, opacity })` | One colour: black foreground, far hills (`air: 0.55`), light beams |
| `sky(clouds)` | Sun, rings and lens-shaped clouds, each `[turn, height, half width, half thickness]` in radians |
| `sea({ x, z, r, h })` | Water that mirrors the rings in torn strips, and one round tower |
| `finish(renderer, w, h)` | The last pass, given as `render`: glow, paper tooth, vignette |
| `world` | Values every material shares: `uSun` (where the disc is), `uKey` (where the light is), `uCentre`, `uWave`, `uWaveSky` (below), `uLampPos` and `uLampPower` (a warm lamp), `uHaze` (starts at, full at, mist height, most), `uSky` (six warm and six cold sky inks), `uRing` (ring sizes) |

**The flip.** `uWave` is the distance in metres from `uCentre` that is painted in the cold inks, `uWaveSky` the same for the sky in radians from the sun. Run them from -1 to 420 and 3.3 over about 1.1 seconds, starting on the word. A closed set is flipped at once with 900 and 4.

## The person

`person({ coat, skirt, dark })` is a jointed figure 1.75 high that faces +z. You say where the hips, hands and feet are; knees, elbows and the coat follow. Animate it with these helpers and not by turning limbs by hand: stiff legs and sliding feet are the first thing people notice.

```js
const p = t * 2;                                                       // steps so far; may stop, never jumps
hero.g.position.set(0, 0, p * 0.7); hero.g.updateMatrixWorld(true);    // the body
const feet = stride(p, (n, i) => V(i ? 0.09 : -0.09, 0, n * 0.7))      // where step n is, for foot i
  .map((f) => ({ ...f, at: hero.local(f.at) }));
hero.pose({ ...gait(p, feet), feet, look: [-0.1, 0], wind: [0.1, t] });
```

- `stride` keeps a planted foot exactly where step `n` is. For stairs, return the middle of tread `n`; the foot then goes up before it goes forward. Give `gait` a lower `height` (0.81) and more `lean` (0.17). Make each tread short in the direction of the walk and wide across it, so no tread covers the one before.
- Walk about 1.8 steps a second, climb at 2. Stop a walk on a whole step plus 0.4, when both feet are down. A step is 0.7 of the figure's own scale: multiply by the scale when the figure is larger.
- `hands: [right, left]` are points in the figure's own space. To hold something, move the thing first and put the hand on it, as the oars do in `old-light`. `null` lets an arm hang.
- `pose` also takes `hips`, `lean`, `twist`, `tilt`, `look: [pitch, turn]`, `elbows` and `knees` (the way each joint points) and `wind: [strength, time]`.
- An action has three parts: a small dip or lean the other way, the move, then a settle in which something comes back late (the coat, the other hand). Reaching in `old-light` is the example.
- Show the back or the side. There is no face: the head's turn, the lean and the pace do the acting.

## Motion and camera

- One slow move per shot, a push of 3 to 5 percent or a rise. The last shot pulls back to show the size of the thing.
- Things that break drift, turn slowly and stop in the air. They come back faster than they left.
- 24 frames a second. Everything moves on every frame.

## Explainer devices

- Hook: the giant and the figure in frame 0, already moving.
- Crowd: many dark figures with one in the accent colour.
- Reversal: the flip, on the word.
- Comparison: the same place in the warm and the cold mood, as two shots with one camera.
- Number: blocks of the giant missing or lit, or one large figure cut into the stone. For more than one number use another style.
- Payoff: the figure's own small act turns the light back on.

## Captions

Poppins Bold 74, white with a `#14081c` outline, the spoken word in the accent `#ffd21f`. On 9:16 they sit on the black land or on calm water, `bottom: 0.155`.

## Score

A low drone, slow strings and a few piano notes; the music falls almost silent at the flip and comes back fuller.

```json
{ "seed": 11,
  "music": { "bpm": 72, "key": "D", "scale": "minor", "chords": [1, 6, 1, 4],
    "layers": [ { "inst": "drone", "part": "root", "octave": 2, "db": -8 },
                { "inst": "strings", "part": "chord", "octave": 3, "db": -10 },
                { "inst": "piano", "part": "melody", "octave": 5, "db": -9, "density": 0.35 } ],
    "sections": [ { "from": "<flip>", "to": "<return>", "level": 0.35 } ],
    "fadeIn": 0.4, "fadeOut": 1.6, "reverb": 0.35 },
  "sfx": [ { "type": "boom", "word": "<flip word>", "db": -3 },
           { "type": "wind", "at": "<flip>", "dur": 4, "db": -11 },
           { "type": "shimmer", "word": "<return word>", "db": -4 } ] }
```

Replace the `<...>` placeholders with numbers in seconds or words from the script.

## Check the stills

- The figure reads at phone size: a clear gap between the coat and what is behind it, and legs that are not lost against a dark wall.
- Take 8 stills 0.08 seconds apart through every walk, climb or reach, and crop to the figure. Planted feet stay on the ground, no boot goes through a step, hands touch what they hold, no elbow sticks out at rest.
- The giant is mostly in shadow, with clean light edges.
- No outlines, no gradient on a surface, no grey.
- Nothing bright sits behind the captions.
- The flip happens once each way. Two flips are at least a second apart.

A film of 13.75 seconds at 1080x1920 rendered in 6 seconds on an M5 Pro (2026-12-31).
