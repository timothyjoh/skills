# The looks

Each look is one file, `look.blood`, plus a starter `main.blood`. This page gives the calls, the
rules and the cost of each.

- [Ink and Toon](#ink-and-toon)
- [Painted](#painted)
- [Tabletop](#tabletop)
- [Mono](#mono)
- [Plain, and a look of your own](#plain-and-a-look-of-your-own)

## Ink and Toon

A comic page made from real 3D. The path tracer only measures the light; one shader prints flat
ink, halftone dots, hatching and a brush contour, and a second lays it on paper inside a ruled
panel.

```blood
r.look.begin(mut stage, cam)
r.bank.place(mut stage, at(0.0, 0.0, 0.0))
r.look.print(mut stage, cam, Sky { kind: Behind.Rays, a: Dye.Tomato, b: Dye.Amber, dots: Dye.Brick }, 6.6, 0.0)
```

- Every surface takes a `Dye` from the list at the top of `look.blood`, through `look.dye(Dye.Tomato)`. No other material works: the shader reads the ink from the surface's colour. Each dye has its own shadow colour, so shadows stay clean. To change the print, edit the hex list.
- `Sky` fields: `kind` is `Behind.Flat` (ink `a`), `Behind.Rays` (13 rays of `a` and `b`) or `Behind.Dots` (`a`, lighter to `b` low down); `dots` is the ink of the printed dots; `x`, `y` put the centre of the burst, as fractions of the frame from the top left; `turn` rotates it, in radians. To centre it on a prop: `let (x, y) = on_frame(cam, v(0.0, 1.2, 0.0), 1080.0, 1920.0)`.
- `Blaze` and `Honey` run from dark at the foot to light at the top of a `lettering` mesh. `White`, `Glow` and `Ink` ignore the sun.
- Contours come from depth and folds. A prop that lies flat on another of the same dye has no line between them: change one dye or raise it.
- A floor that is not at y = 0 needs its height in the sky: `Sky { ground: -0.6, .. }`. Without it, the floor near the horizon prints as noise.
- `k.title(mut g, "SOLD", 1.2, Dye.Blaze, Dye.Night)` makes a word on a thick block. Several thin things stacked tightly (coins, sheets) need a little scatter, or the lines between them break up.
- The last two numbers are the contour width in pixels (5 to 8) and a flash of bare paper (keep under 0.3, one frame).
- Shapes want to be simple and fat. Tilt words about 0.1 radian.
- Show a popped prop only when `pop` is over 0.05. Smaller, it prints as a dot of ink.
- Hold poses for two frames and let the camera move on every frame: the starter's `g` does it.
- Captions: cream, with `edge_px: 9.0` of dark ink round them, in Poppins Bold ([set the font](writing.md#captions-and-fonts)).

7 to 12 frames a second, by how much is in the set. The sun comes from the upper left in front, always.

## Painted

A lit matte set, repainted dab by dab. Dabs sit on the surfaces, in world units, so they move
with the set and do not swim. A light rakes over the ridges; the picture ends in a ragged edge on
linen.

```blood
let light = Light { from: v(-5.0, 5.0, 8.0), sky_top: 0x8f7fc4u32, sky_low: 0xffb48cu32, disc: 0xfff2ccu32, disc_x: 0.3, disc_y: 0.31, disc_r: 0.155 }
let (strip, shown) = caption_strip(r.words, t, FPS)
r.look.begin(mut stage, cam, light)
// place the props
r.look.finish(mut stage, cam, light, 17.0, strip, shown)
```

- Materials are `paint(hex)` and `lamp(hex, power)`. Choose saturated colours: light greys look dirty. Things that must read as bright but are not lamps take `paint`.
- Details narrower than a dab survive, because a dab that would cover one gives way to a smaller dab. Even so, letters need capitals at least 60 px high and a slab face such as Alfa Slab One.
- 17 is the width of a broad dab in pixels. 12 is finer, 24 is rough.
- Where no surface is, the look paints a sky with streaks from `sky_top` to `sky_low` and a sun or moon, if `disc_r` is over 0.
- Captions sit on a strip of cream paint that `finish` draws. Set `theme: ui.tokens.Theme.Light` in the film's `spec`, or the contrast check judges dark words against black. Caveat Brush at 31 points fits the look.
- Many small slips, leaves or coins at rest are fine. In the air, let them fall slowly: under about 0.6 units a second they do not flicker.

5 to 13 frames a second, by how full the set is. Rays are set low (8) because each dab averages its colour: more rays cost four times the time and look the same.

## Tabletop

Miniatures on a paper sweep: plaster, enamel, polished gold, a long lens with a shallow focus and
real motion blur. This is the engine as its authors use it, with nothing drawn on top.

```blood
let late = t + stage.shutter_s
r.look.shoot(mut stage, camera_at(shot, t), camera_at(shot, late), day(), stage_at(r, shot, t), stage_at(r, shot, late))
```

- `stage_at` returns a `Table` filled with `s.put(prop, pose)`. It is called twice a frame, for the opening and the closing of the shutter. Put the same props in the same order both times, and hide one by scaling it to 0.001. Work the shot out once per frame and pass it in, or a frame at a cut mixes two shots.
- Finishes: `matte(hex)`, `gloss(hex)`, `gold()`, `steel()`, `lit(hex, power)`, `glass()`. Set pieces: `sweep(g, hex)` for floor and wall in one, `stand(g)`.
- `day()` and `night()` are light set-ups; both are plain values you can change: `Mood { exposure: 0.7, ..day() }`. In front of a wall, set `back_light: false`.
- Weight sells the scale: let things fall with `drop`, land on a word and shake the letters with `shake`.
- `stop: 5.0` in a `Look` gives the shallow focus. Coins scattered at z 3.6 to 8 make a soft foreground.
- Captions: white with a yellow current word on a dark plate, as in the starter.

The slowest look: 0.6 frames a second at the standard 48 rays and 1.1 at 24, so 20 seconds of film take 18 or 9 minutes. Set `Mood { rays: 24u32, ..day() }` while you work; on a phone it is hard to tell from 48, which has cleaner shadows. Start a long render in the background. Glass and many gold pieces cost most.

The same look also makes toy bricks (`gloss` colours, one mesh per brick size placed many times, and `t` rounded down to twelve exposures a second for stop motion) and a pinned-up evidence board (thin `matte` paper on a board that faces the camera, with a warm `key`, a weak `fill` and a dark `sky` in the `Mood`).

## Mono

Flat motion graphics with no path tracing. Every element is a layer with a `life`: it pops in at
`from`, fades at `to`, and can glow.

```blood
k.ground(mut stage)
k.card(t, mut v1, mut stage, Card { key: "claude", x: 235.0, y: 260.0, w: 215.0, h: 85.0, text: "Claude", sub: "one call", tone: Tone.Lit, life: between(1.2, 4.0) })
k.arrow(t, mut v1, mut stage, [bloodshot.pt2(150.0, 320.0), bloodshot.pt2(235.0, 320.0)], from(1.4), false, true, true)
```

- Units are **points**, half of a pixel: a 1080x1920 frame is 540x960.
- Pieces: `text`, `card` (with `window: true` for a program), `arrow`, `figure`, `person`, `sheet`, `count`, `bar`, `stamp`, `mark`, and the shapes `disc` and `stroke` inside a layer.
- Every `key` must be unique on the frame, and a key must not move to another place in a later shot: the check reads that as a jump.
- Only black, white, greys and the one accent. One lit thing at a time: the glow says "look here".
- At most 60 elements at once; the engine allows 64 layers a frame, and the captions use one.
- Keep `shutter_deg: ShutterDeg(0u16)` in the `spec`: see [the triangle limit](writing.md#traps-in-the-engine).

110 to 240 frames a second, so render the whole film as often as you like.

## Plain, and a look of your own

`--look plain` is the kit with one sun and a flat sky, all in `main.blood`. Start here when the
user describes a look that none of the four gives.

A look is made of three things you can mix:

1. **Materials and light** (Tabletop): the picture is the path tracer's.
2. **A shader over the traced picture** (Painted): a `half4` kernel stamped with `stage.full_frame` runs after the 3D scene, with the picture in `buffer(2)` and each pixel's distance in `texture(10)`.
3. **A shader that reads codes** (Ink and Toon): surfaces carry a code instead of a colour, and the kernel draws from it.

A `uchar4` kernel runs last, past the grade, and writes exact screen colours: use it for paper,
frames and print. Read an existing `look.blood` beside `<engine>/skills/bloodshot/references/graphics.md` first.
Test a new look on a moving camera before you call it done: anything pinned to the screen instead
of the world will swim.
