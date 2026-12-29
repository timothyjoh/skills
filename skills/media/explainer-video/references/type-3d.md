# The 3D type kit

How to build [type-3d](../styles/type-3d.md). You write one file, `film.mjs`, that says where each word stands and what it does. three.js in HyperFrames draws it for drafts and for most finals; Bloodshot can draw the same file, path traced.

## Contents

- [Start](#start)
- [Write the film](#write-the-film)
- [Moves](#moves)
- [Rules that keep it readable](#rules-that-keep-it-readable)
- [Check and render](#check-and-render)
- [The same film in Bloodshot](#the-same-film-in-bloodshot)
- [Another font](#another-font)

## Start

Needs what the [HyperFrames route](hyperframes.md) needs. Narrate first, then:

```bash
T=<skill>/scripts/type-3d.mjs
node <skill>/../narrate/scripts/narrate.mjs --script <project>/script.json --out <project>/narration
node $T new --dir <project>/hyperframes/type-3d --narration <project>/narration --aspect 16:9 --title "<title>"
```

This replaces the `new-hyperframes.mjs` call. It adds three.js, the letters and the kit in `assets/`. Run it again when the narration changes or after you write `assets/bed.wav`: it brings in the new words and sound and leaves `film.mjs` alone. When the project also has a Remotion style, the narration folder is `<project>/.cache/narration`.

The starter film already works for any script: every word stands on the floor in plain scenes. Take a few stills of it to see that the machine works, then replace its scenes one by one, following `shots.md`.

The project folder also holds an `AGENTS.md` and a `CLAUDE.md` that HyperFrames writes. This file wins where they disagree.

**Check the word times by ear or by eye before you build on them.** Even with `"timing": "whisper base.en"`, some words can be 0.2 to 0.4 seconds off, and `audit` trusts the times. It lists words that start on top of the one before (`check_times_by_ear`), which is the sure sign. Pauses are exact in the sound:

```bash
ffmpeg -hide_banner -nostats -i <project>/narration/narration.wav -af silencedetect=n=-38dB:d=0.12 -f null - 2>&1 | grep silence_
```

A word after a pause starts at a `silence_end`. Correct `start` and `end` in `narration/words.json` for the words your big moves land on, and run `new` again. A new narration run overwrites the corrections.

## Write the film

`assets/film.mjs` exports `COLOR` and `film(s)`. Units: a small word is about 0.8 high, `y` is up, `+z` comes toward the camera, the floor is `y = 0`. Give each scene its own ground, 34 units or more apart along `x`.

```js
import { PALETTE, moves } from "./set.mjs";
export const COLOR = { ...PALETTE, floor: [0x14532d, 0x0c4a25], step: 0x2b8a4e };

export function film(s) {
  // "It is heavy. It stays."  The stamp comes first, so nothing stands behind it.
  const X = 34, from = 3.2, to = 7.2, leave = 6.95, it = s.find("heavy") - 2;
  const rows = [
    ...s.row(from, to, X, 0, [[it, 0.9], [it + 1, 0.9], [it + 2, 2, { color: "orange", act: moves.stamp }]], { leave }),
    ...s.row(from, to, X, 2.6, [[it + 3, 0.9], [it + 4, 1.3]], { leave, act: moves.rise }),
  ];
  s.shake(s.words[it + 2].start + 0.05, 0.16);
  s.fit(3.4, rows, { yaw: -4 });
  s.fit(leave, rows, { yaw: 5 });
}
```

| Call | What it does |
|---|---|
| `s.words[i]`, `s.find("step", { beat: 2, nth: 1 })`, `s.at("step")` | A spoken word (`text`, `start`, `end`), its number, its start time. Beats count from 0 |
| `s.row(from, to, x, z, [[i, size, extra], ...], opt)` | Spoken words side by side, centred on `x`. `extra` and `opt` take `color`, `act`, `leave`, `ground`, `finish`; `opt.left` sets a left edge instead of a centre. Returns its texts |
| `s.put({ s, size, x, z, at, from, to, act, color, leave })` | One text that is not in the script: a number on a step, a label, a word that comes back. Keep these few, since the viewer reads them as speech. `x` is its left edge, `s.wide("TEXT", size)` its width |
| `leave` | When a text sinks into the floor. Set it a quarter of a second before the camera goes |
| `scale: (t) => ...` | Resizes a word from its left edge: 1 is full size |
| `s.stairs({ from, to, x, z, count, width, hits })` | A flight of steps. Put a row on step `i` with `s.row(from, to, x, st.z(i), items, { ground: st.ground(i) })` |
| `s.block(id, from, to, x, z, wide, high, deep, color)` | A block standing on the floor. `high` can be a function of `t` |
| `s.ball(id, radius, [[t, x, y, z, hop], ...], { color, to })` | A ball that is at each place on time. `hop` is the height of the arc that ends there |
| `s.print(w, at, z)` | A flat print of a word on the floor |
| `s.prop((t, emit) => ...)` | Any other solid ([below](#a-solid-of-your-own)) |
| `s.fit(t, texts, { pitch, yaw, zoom })` | A camera key that frames these texts (from `s.row` or `s.put`, not props: leave room for those with a `zoom` under 1). Returns how wide the picture is. Tall frames keep the bottom quarter free |
| `s.look(t, x, y, z, wide, pitch, yaw)` | A camera key by hand: the point it looks at and how wide the picture is there |
| `s.shake(t, amount)` | 0.05 a tap, 0.16 a stamp, 0.4 the biggest hit in the film |
| `s.scene(first, last, { x, next, big: [i], color, act })` | The starter's plain scene for words `first` to `last`. Fine for a line that needs no acting |

Colours are names from `COLOR`: `white`, `yellow`, `orange`, `gold`, `print`, `step`, `floor`. Two values are three.js and Bloodshot; one value serves both. `finish: 1` is metal and `finish: 2` is gloss.

### A solid of your own

`s.prop` runs for every frame. `emit` one solid, or several, each with its own `id`:

```js
import { axes, ease } from "./set.mjs";
s.prop((t, emit) => { // a door, 1.6 wide and 3 high, that swings open on its left edge
  if (t < 9 || t > 13) return;
  const turn = -1.9 * ease(t, 10.3, 10.8), { ax, ay, az } = axes(0, turn, 0, 1), size = (v, k) => v.map((c) => c * k);
  emit({ id: "door", g: "box", o: [X + 0.8 * ax[0], 0, 0.8 * ax[2]], ax: size(ax, 1.6), ay: size(ay, 3), az: size(az, 0.15), color: "step", mat: 0 });
});
```

`g` is `box`, `ball` or `coin`. `ax`, `ay` and `az` are its three sides as vectors, and `axes(rx, ry, rz, size)` makes them. `o` is the middle of a box's foot, or the middle of a ball or a coin. `mat` is the finish: 0 paint, 1 metal, 2 gloss.

Everything depends only on `t`. For a random number use `hash(i, k)` from `set.mjs`, never `Math.random()`.

## Moves

`act` says how a word arrives and what it does. Most moves take another move as their last argument, so they stack: `moves.topple(42.1, moves.rise)`.

| Move | Use it for |
|---|---|
| `fall` (default), `rise`, `stand` | Landing from above, coming up through the floor, already there |
| `wake` | Lies flat from the start of the shot, swings upright on the word |
| `stamp` | One slab that comes down hard: approve, no, never |
| `set(gap)` | One letter for each even beat: a fixed plan |
| `restless(amount)` | Never still: agents, crowds, doubt |
| `turn(at)`, `spin(at)` | Turned round to be checked; spins like a coin |
| `bent(at)` | Lands broken and is set straight from `at`; `bent()` stays broken |
| `swell([t, ...])` | Jumps and grows at each time: a question, a countdown |
| `hop([t, ...], dz)` | Jumps `dz` (2.9) toward the camera at each time |
| `wave(at)` | Each letter lifts once: read this again |
| `topple(at)`, `thrown(at, cx, cz, power)`, `drift(at)` | Falls over; knocked away by a hit at `cx, cz`; lets go and floats off |
| `sink(at)` | Goes down early, to make room |

Write your own as `(w, k, n, t, p) => { moves.fall(w, k, n, t, p); p.ry += ...; }`: the word, the letter's number, how many letters, the time and the letter's pose. The pose has `x y z`, `rx ry rz` in radians, `k` (its size, 1 is normal) and `hide`.

## Rules that keep it readable

- A letter hides the floor behind it for about 1.2 times its height. Put a row at least 1.65 times its size, plus 0.45, in front of the row behind it.
- Keep the camera's `pitch` at 36 degrees or more.
- Only a word with nothing behind it may come from above (`fall`, `stamp`, `set`). A word that drops in front of other rows flickers and can fail the flash check, so those `rise`. One exception in a film, for its biggest hit, usually passes.
- Let a scene sink (`leave`) before the camera crosses to the next. A fast pass over standing letters fails the flash check too.
- Camera keys must be in the picture before the word is: put the first key of a scene at or just before its first word.
- Twelve words in a scene at 16:9, nine at 9:16. A longer sentence with no pause stays on the same ground: put its next rows further forward, slide the camera to them with a second `s.fit`, and sink the first rows (`leave`) once the camera has moved. `s.scene` does this by itself.

## Check and render

```bash
node $T audit <project>/hyperframes/type-3d
cd <project>/hyperframes/type-3d && ./hf check --json && ./hf snapshot --at 0,2.9,4.4
./hf render -q high -o <project>/out/type-3d.mp4
node $T flash <project>/out/type-3d.mp4
```

- `audit` looks at every spoken word 0.12 and 0.35 seconds after it starts, so a word must be standing by the first and still be in the picture at the second. It names words that are missing, misspelled, outside the picture, too small to read (under 40 px at 1920x1080, 54 px at 1080x1920) or hidden behind something else. Run it after every change; it takes a second. It must report `"ok": true`. A word reported behind one that is still falling is cured by making that one `rise`.
- It does not judge how the film looks or what happens later in a scene. Open stills at each key word, in the middle of each camera move, and during each fast move.
- `./hf check` warns that nothing on screen moves (`sweep_static`). Expected: it cannot see inside a canvas.
- `./hf snapshot` prints where it puts its pictures, a folder in `.hyperframes/artifacts/snapshots/`.
- `flash` must report no `flashes`. `small_patches` do not fail a film. Pull the frames of each one (`ffmpeg -ss <first frame / 30> -i out/type-3d.mp4 -frames:v 12 patch-%02d.png`): words arriving one after another are fine, the same place going light and dark three times is not. The check comes with the Bloodshot engine; without it the answer is `"checked": false`, and you say in the report that the film was not checked.

The picture is drawn on the graphics card, so two renders can differ by a hair.

## The same film in Bloodshot

Needs the **bloodshot** skill and its engine, as [bloodshot.md](bloodshot.md) says. Finish the film in three.js first, then:

```bash
B=<skill>/../bloodshot/scripts
node $T bake <project>/hyperframes/type-3d --film <project>/bloodshot/type-3d
export BLOODSHOT_SPP=16 BLOODSHOT_DENOISE=oidn
node $B/film.mjs still <project>/bloodshot/type-3d --at 0,2.9,4.4
node $B/film.mjs render <project>/bloodshot/type-3d -o <project>/out/type-3d-bloodshot.mp4 -- --crf 14
node $B/film.mjs check <project>/bloodshot/type-3d <project>/out/type-3d-bloodshot.mp4
node $B/film.mjs clean <project>/bloodshot/type-3d
```

`bake` starts the film folder, writes every pose, the letters and the sound, and is run again after each change to `film.mjs`. Do not run `bloodshot-media.mjs` for this style. Expect about 1.6 frames a second at 1920x1080 on an M5 Pro, 18 minutes for a minute of film: say so before you start. Those two settings, 16 rays and the denoiser, are what make it that fast.

Bloodshot's colours come out grayer than the numbers, so the palette gives it purer ones. Pure red trips the red flash check: keep orange at `#ff5410` or yellower.

## Another font

```bash
node $T letters --font <static .ttf> --to <project>/hyperframes/type-3d/assets/letters.json
node $T new --dir <project>/hyperframes/type-3d --narration <project>/narration
```

Use a heavy, wide face. The font must be a static `.ttf` (a variable font gives its default weight). Needs the bloodshot skill beside this one for the outlines, and `hb-shape` (HarfBuzz) for kerning: without it letters keep their plain spacing. The letters that come with the kit are Bricolage Grotesque, under the [SIL Open Font License](../type-3d/OFL.txt).
