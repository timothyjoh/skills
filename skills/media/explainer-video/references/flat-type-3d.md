# The flat type kit

How to build [flat-type-3d](../styles/flat-type-3d.md). You write one file, `film.mjs`, that says where each word stands, how it arrives and what the camera does. three.js draws it in HyperFrames.

## Contents

- [Start](#start)
- [Write the film](#write-the-film)
- [How words arrive](#how-words-arrive)
- [Recipes](#recipes)
- [Rules that keep it readable](#rules-that-keep-it-readable)
- [Check and render](#check-and-render)
- [Another font](#another-font)

## Start

Needs what the [HyperFrames route](hyperframes.md) needs. Narrate first, then:

```bash
T=<skill>/scripts/flat-type-3d.mjs
node <skill>/../narrate/scripts/narrate.mjs --script <project>/script.json --out <project>/narration
node $T new --dir <project>/hyperframes/flat-type-3d --narration <project>/narration --aspect 16:9 --title "<title>"
```

This replaces the `new-hyperframes.mjs` call. It adds three.js, the letters and the kit in `assets/`. Run it again when the narration changes or after you write `assets/bed.wav`: it brings in the new words and sound and leaves `film.mjs` alone. When the project also has a Remotion style, the narration folder is `<project>/.cache/narration`.

The starter film already sets any script as plain posters with doors between them, and passes the audit. Take a few stills to see that the machine works, then replace its scenes one by one, following `shots.md`. Left as it is, the starter is dull: it has none of the ideas in depth that make the style.

The project folder also holds an `AGENTS.md` and a `CLAUDE.md` that HyperFrames writes. This file wins where they disagree.

`narration.json` must say `"timing": "voice model"`. With `whisper base.en` the words can be up to 0.7 seconds off, and the audit trusts them: run narrate again.

Write the pauses into `script.json` ([narrate](../../narrate/SKILL.md) has the fields): about 0.4 seconds of silence before a door, a drum roll, a dive or a burst, 0.6 before a corner, and 2 or more where the viewer should think. Give every step on a drum its own line, so that there is a pause between them. A scene change with no pause has to be a straight cut.

## Write the film

`assets/film.mjs` exports `COLOR` and `film(F)`. Units: size 1 is a capital letter 1 high. `x` is right, `y` is up, `+z` comes toward the viewer, a word's `x y` is the left end of its baseline. Angles are in degrees. The camera sees 40 degrees from top to bottom, so at distance `d` the picture is `0.73 d` high, and `1.29 d` wide at 16:9. Each scene has its own space around 0, 0, 0.

```js
import { arrive, letter, all, at, ry } from "./space.mjs";
export const COLOR = { black: 0x0b0b0b, white: 0xffffff, yellow: 0xffe100 };
const { swing, fly, still } = arrive, linear = (p) => p;

export function film(F) {
  // "Every claim costs money. Who pays?"  One wall, then round the corner to the next.
  const T = (i) => F.words[i].start, s = F.scene(0, 6, "black", "white");
  const claim = s.block([
    [[0, 1], { act: swing("left") }],
    [[2, [3, { color: "yellow" }]], { act: fly(-60, 0) }],
  ], { wide: 20, x: -10, y: 5 });
  const wall = all(at(20, 0, 10), ry(-90)); // stands at a right angle to the first, on the right
  const ask = s.block([[[4, 5], { act: still(), each: letter.flip() }]], { wide: 15, x: -7.5, y: 3, sheet: wall });
  s.fit(0, claim, { yaw: 8 });
  s.fit(T(4) - 0.45, claim, { yaw: -8, how: linear }); // drift while the words are read
  s.fit(T(4), ask);                                    // turn the corner as the first word arrives
  s.fit(6, ask, { yaw: 6, how: linear });
}
```

| Call | What it does |
|---|---|
| `F.words[i]`, `F.find("step", { beat: 2, nth: 1 })` | A spoken word (`text`, `start`, `end`); its number. Beats and `nth` count from 0 |
| `F.seconds`, `F.tall` | The length of the film, for the last scene and its last key; true at 9:16 |
| `F.scene(from, to, ground, ink)` | A scene: its times in seconds, the ground colour and the usual letter colour. The first starts at 0, each starts where the last one ends |
| `s.row(items, { size, x, y, align, ...o })` | One line of words. An item is a word's number, `[number, options]`, or a string that is not spoken. `align: "mid"` centres it on `x` |
| `s.block(rows, { wide, x, y, gap, most, ...o })` | Lines set to one width, from the top `y` down. A row is `[items, options]`. `most` is the largest letter size (9), for the block or for a row; `size` fixes a row's size |
| `s.text(i, { size, x, y, ...o })` | One word, or a string: a number on a step, a copy. Returned words carry `x`, `y`, `size` and `wide`, their true width, to place others by. Keep strings few, since the viewer reads them as speech |
| `s.sheet({ color, wide, high, x, y, z, wall, sheet })` | A flat sheet, placed by its middle. `wall: true` for one that words hang on |
| `s.fit(t, words, { yaw, pitch, roll, fill, how })` | A camera key that frames these words, wherever their wall stands. `words` is what `row`, `block`, `text` and `sheet` return, or a list of them. Tall films keep the bottom free |
| `s.look(t, [x, y, z], d, yaw, pitch, roll, how)` | A camera key by hand: a point, the distance to it, the turn |
| `s.door(t, side, color, dur)` | A sheet of the next ground colour swings shut at `t`, from `left`, `right`, `top` or `foot`. End the scene at `t` |
| `s.dive(t, word, yaw)`, `s.burst(t, word, dur)` | The camera falls into the dot of a word; the full stop comes at the viewer. The next scene's ground is that word's colour |
| `s.drum({ rolls, colors, wide, high, faces, leave })` | A drum of flat faces. Returns `face(k)`, a wall for the words of face `k` |

Options for words, in `o` or beside an item: `color`, `act` (how the word arrives), `each` (how its letters arrive), `also` (a second movement on top), `sheet` (the wall it hangs on), `z`, `at` (its time, when it is not its spoken time), `from` and `to` (when it exists at all).

`how` is the pace from the key before to this one: slow at both ends by default, `(p) => p` for an even drift. Give each scene a key at its start, one just before each large move and one at its end.

Everything depends only on `t`. For a random number use `hash(i, k)` from `space.mjs`, never `Math.random()`.

## How words arrive

| Move | Use it for |
|---|---|
| `arrive.still()` (default) | There from the start of the scene, before it is said. Pair it with an `each`, which hides the letters until their word. Give every other word a `swing` or a `fly`, or it shows too early |
| `arrive.swing(side, turn)` | A door on its `left`, `right`, `top`, `foot` or `mid`. `turn` is how far it has to swing, about 100 to 115. From the front: `("left", -110)`, `("right", 110)`, `("top", -110)`, `("foot", 110)`; with the other sign it comes from behind. Words on a sheet come from the front |
| `arrive.fly(z, turn, x, y)` | From behind the viewer (`z` 9 to 16) or out of the distance (-50 to -70), turning `turn` degrees |
| `letter.flip(gap)` | Each letter turns to face you, one after another. For the word that matters |
| `letter.spin(t0)` | Flips in; from `t0` each letter turns once. For the pause after a question |
| `letter.part(room, deep)` | The letters part and stand at different depths. Give the word a line of its own with room at the right |
| `letter.away(t0, t1)` | From `t0` the letters drift off into the distance, each turning its own way |
| `fold(t0)`, for `also` | The word folds away over its top edge. For words the camera is about to fly through |

`act` and `also` are `(w, t) => matrix`, or `null` while hidden, in the word's own frame (`w.wide`, `w.size`, `w.at`). `each` is `(w, k, n, t) => matrix` about the middle of letter `k` of `n`. Build matrices with `all(...)`, which applies the last one first, from `at(x, y, z)`, `rx`, `ry`, `rz` and `big`. "Less" moving away:

```js
const away = (w, t) => (t < w.at - 0.12 ? null : at(0, 0, -14 * io(span(t, w.at + 0.25, w.at + 1))));
```

## Recipes

**Corner.** The example above. Put the second wall as far to the right as it is to the front (`at(20, 0, 10)` for walls about 20 wide) and turn it by -90, or mirror both for a corner to the left. The camera takes 0.4 to 0.5 seconds and may leave 0.6 seconds after the last word of the first wall began. Fold away large words that the camera would sweep past: `also: fold(T(4) - 0.45)`.

**Drum.** One face for each step; `rolls` has one `[start, end]` for each face after the first, each ending as its step begins. It turns 60 degrees at a time and shows the edges of the faces beside it, so give the faces two colours in turn.

```js
const s = F.scene(from, to, "black", "black"), first = [F.find("received"), F.find("checked")];
const rolls = first.map((i) => [T(i - 2) - 0.4, T(i - 2) - 0.03]);
const face = s.drum({ rolls, colors: ["yellow", "white"], leave: [to - 0.6, to - 0.2] });
s.block([[[intro, intro + 1]]], { wide: 20, x: -10, y: 2, most: 3.4, sheet: face(0), act: swing("left", -110) });
first.forEach((i, k) => {
  s.text(String(k + 1), { size: 7, x: -12, y: -3.5, sheet: face(k + 1), at: rolls[k][0] });
  s.block([[[i - 2, i - 1], { size: 1.9, act: swing("top", -110), gap: 1.3 }], [[i], { act: fly(12, -40), most: 3.7 }]], { wide: 15, x: -4, y: 4.6, sheet: face(k + 1) });
});
s.look(from, [0, 0, 0], 21, 8).look(to, [0, 0, 0], 20.4, -8, 0, 0, (p) => p);
```

`leave` lifts the drum straight out of the picture. Do not let it roll on: the old faces rush past and flash. Words for the end of the scene can wait behind it at `z: -30`, or a door can close on it: without either, the picture is empty for a moment.

**Words one behind another.** Rows at `z` 0, -30 and -60. Give each `also: fold(t)` from about 0.2 seconds before the camera reaches it, then `look` or `fit` the next one 0.25 seconds later.

**Page.** A sheet and its words on one wall that turns about its top edge. Both have `from: open`, and the wall lies flat before that, so that a camera key set earlier frames the open page:

```js
const page = (t) => all(at(0, -0.5, 0), rx(t < open ? 0 : -118 * spring(t - open, 1.3, 9)));
s.sheet({ color: "black", wide: 21.6, high: 7.4, y: -3.7, wall: true, sheet: page, from: open });
s.block([[[a, b, c], { color: "white" }]], { wide: 19.4, x: -9.7, y: -1.1, sheet: page, from: open, act: swing("top", -110) });
```

**Swaying wall.** `sheet: (t) => all(at(0, 7), ry(11 * Math.sin(t - t0) * span(t, t0, t0 + 1.2)), at(0, -7))` on a block, with `letter.spin` on its key words.

**Copies into the distance.** Each copy comes out of the one in front and stops 5 further back. `seen` is the height at which it shows, one line lower each time; keep room for them under the word, or stack them upward. `d` is the camera's distance and `mid` the height it looks at.

```js
const [w] = s.row([i], { size: 2.2, x: -10, y: -0.6, color: "yellow", act: fly(12, 30) });
for (let k = 1, seen = w.y; k < 5; k++) {
  seen -= 1.25 * w.size * (d / (d + 5 * (k - 0.5)));
  s.text(w.s, { size: w.size, x: w.x, y: mid + (seen - mid) * (d + 5 * k) / d, z: -5 * k, at: T(i) + 0.36 + 0.09 * k, color: k % 2 ? "white" : "yellow",
    act: (c, t) => { const p = out(span(t, c.at, c.at + 0.24)); return p ? at(0, 3 * (1 - p), 5 * (1 - p)) : null; } });
}
```

**Change of ground.** `s.door(to, "right", next)` needs about 0.35 seconds after the last word has been read. `s.dive(to, word)` needs a word that ends in a dot (`?`, `.`, `!`) and 0.3 to 0.4 seconds since the key before it. `s.burst(to, word)` needs a full stop. Use `burst` rather than `dive` when large letters stand near the dot: a dive past them can fail the flash check. To dive all the same, fold the other lines first and open the next scene on the colour of the dot.

## Rules that keep it readable

- At most 11 words on one wall at 16:9, 8 at 9:16. Longer sentences go to a second wall.
- `yaw` and `pitch` within 12 while words are read. Add the turn of a swaying wall to that.
- A word is on screen from its first sound until at least 0.35 seconds later, longer when no other word follows. Doors, folds and camera turns begin after that. The audit looks at 0.6 seconds when the pause is long enough.
- A sheet that words hang on has `wall: true`. Without it, a word that swings past its place dips behind the sheet and is cut in half.
- The letters under the line of one row (`g`, `p`, `y`) need the `gap` to the next: 0.55 is the least.
- Before the camera goes anywhere fast, clear its way: fold the words it passes, or send them away from the viewer. Large letters sweeping past or tumbling toward the viewer fail the flash check.
- Ground colours change by a door, a dive, a burst or a straight cut, at most three in any second.

## Check and render

```bash
node $T audit <project>/hyperframes/flat-type-3d
cd <project>/hyperframes/flat-type-3d && ./hf check --json && ./hf snapshot --at 0,2.9,4.4
./hf render -q high -o <project>/out/flat-type-3d.mp4
node $T flash <project>/out/flat-type-3d.mp4
```

- `audit` looks at every spoken word 0.12, 0.35 and 0.6 seconds after it starts, unless the next word has come by then. It names words that are missing or misspelled, outside the picture, turned more than 25 degrees, too small (under 54 px in a 1080 film), under 7 to 1 in contrast, behind something, or on top of another word. Run it after every change; it takes a second or two. It must report `"ok": true`.
- `check_times_by_ear` lists words that start on top of the one before, the sign of a bad time. It does not fail the audit.
- The audit does not judge how the film looks. Open stills at each key word and in the middle of each camera move, door and arrival.
- `./hf check` may warn that nothing on screen moves (`sweep_static`). Expected: it cannot see inside a canvas.
- `./hf snapshot` prints where it puts its pictures, a folder in `.hyperframes/artifacts/snapshots/`.
- `flash` must report no `flashes`. `small_patches` do not fail a film. The check comes with the Bloodshot engine; without it the answer is `"checked": false`, and you say in the report that the film was not checked.

A minute of film renders in about 20 seconds at 1920x1080 on an M5 Pro. The picture is drawn on the graphics card, so two renders can differ by a hair.

## Another font

```bash
node $T letters --font <static .ttf> --to <project>/hyperframes/flat-type-3d/assets/letters.json
node $T new --dir <project>/hyperframes/flat-type-3d --narration <project>/narration
```

Use a heavy, wide face. The font must be a static `.ttf` (a variable font gives its default weight). Needs the bloodshot skill beside this one for the outlines, and `hb-shape` (HarfBuzz) for kerning: without it letters keep their plain spacing. A letter the kit lacks stops the film with its name. The letters that come with the kit are Archivo, under the [SIL Open Font License](../flat-type-3d/OFL.txt).
