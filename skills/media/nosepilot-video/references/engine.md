# Engine reference

`engine.js` puts everything in `N`. Take what you need at the top of `film.js`: `const { put, keys, ease, camera } = N;`

## Contents

- [The film](#the-film)
- [Time](#time)
- [Drawings](#drawings)
- [Bending](#bending)
- [Camera, shapes, colour](#camera-shapes-colour)
- [Morph and planet](#morph-and-planet)
- [Renderer](#renderer)

## The film

`FILM({ size: [1920, 1080], fps: 30, duration: 38, scenes: [{ from, to, draw(t, k, T) }] })`

`t` is seconds since the scene began, `k` is 0 to 1 through the scene, `T` is seconds since the film began. Later scenes draw on top, and scenes may overlap. The frame starts white.

Keep no state between frames and never use `Math.random()` or the clock. Four browsers render different parts of the film at once, so a frame must depend on time only.

## Time

| Call | Gives |
|---|---|
| `seg(t, a, b)` | 0 to 1 while `t` goes from `a` to `b` |
| `ease.line in out io soft back` | Curves for a 0 to 1 value. `back` overshoots |
| `keys(t, [[time, value, ease], ...])` | The value at `t`. The ease belongs to the move that ends at that key |
| `zoomKeys(t, ...)` | The same for scale, in even ratios |
| `on(t, 12)` | Time held to 12 steps a second |
| `cycle(names, t, fps)` | The drawing of a loop at time `t` |
| `rnd(a, b, ...)` | A fixed "random" number 0 to 1 for those seeds |

## Drawings

`put(name, options)` draws a drawing from `art.js`.

| Option | Meaning |
|---|---|
| `x`, `y` | Where the anchor lands |
| `ax`, `ay` | The anchor as a share of the drawing's box. Default 0.5, 1: middle of the feet |
| `h`, `w` or `s` | Height, width or plain scale. Use `s` for poses from one sheet, so they stay the same size |
| `rot`, `sx`, `sy`, `flip`, `alpha` | Turn (radians), stretch, mirror, fade (the whole drawing as one) |
| `pal` | Colours dark to light. Any count: it is spread over the drawing's tones |
| `bend` | Joints, see below |
| `part` | `(ctx) => {...}` that sets a clip in the drawing's own pixels, to break a drawing into pieces |

`poses(t, [swap times], at)` draws a figure that changes between key poses. `at(t)` returns `[name, options]` for any time. After each swap the old pose fades off the new one for 0.13 s, at the place where the figure is now.

`spot(name, options, px, py)` gives the place on screen of one point of a drawing (its own pixels, from its top left corner). Use it to put a ball in a hand or a cable on a crane. Read `px, py` from the grid on the `--preview` sheet. To go from a place in the source PNG, subtract the `at` that `trace_art.py` prints.

## Bending

`bend: [{ x, y, to: [x2, y2], r, a, soft }]` turns a limb without cutting it off.

- `x, y`: the joint, in the drawing's own pixels. `to`: the far end of the limb.
- `r`: half the limb's width. Points further out stay.
- `a`: angle in radians. Keep it under about 0.4; swap to another pose for more.
- `soft`: share of the limb over which the turn grows (default 0.5; 0.15 is a stiff joint, 0.8 is a ribbon).
- Without `to`: everything within `r` of the joint turns, less towards the edge. Good for hair.
- `dx, dy`: move as well as turn.

## Camera, shapes, colour

- `camera(x, y, zoom, draw, rot)`: puts world point `x, y` in the middle of the frame and draws in world units.
- `fill(colour, [[x, y], ...])`, `disc(colour, x, y, r)`, `paint(colour)` (whole frame), `clip((c) => path, draw)`.
- `mix(a, b, k)`, `mixAll(palA, palB, k)`, `ramp(pal, n)`: colours as `#rrggbb`.
- `group(alpha, draw)`: draws several things and fades them as one. Setting `globalAlpha` yourself fades each shape alone, so what is under them shows through.
- `N.c` is the canvas context, for anything else. Read it again inside a `group` or `relay` callback: it is a separate layer there.

## Morph and planet

- `relay(t, start, step, stages, fade)`: `stages` is a list of functions that draw. Stage 0 shows before `start`.
- `globe(cx, cy, r, lon, lat)` gives `at(lon, lat, up)` (a point `{ x, y, z }`; `z > 0` faces you; `up` 1.1 is above the surface) and `land(colour, [[lon, lat], ...])`. Draw a `disc` for the sea first, clip to it, then the land. Boats on the rim go behind the disc and stand up along the rim.

## Renderer

`node render.mjs film.html` with one of:

- `--stills 1,2.5,4` or `--every 0.5 [--from S --to S]`, and `--out sheet.jpg --cols 4 --width 480`
- `--out film.mp4 [--from S --to S] [--scale 0.5] [--workers 4]`

A mistake in the page stops the run and prints the line. A 38-second film at 1920x1080 takes about 13 seconds on an Apple silicon Mac.
