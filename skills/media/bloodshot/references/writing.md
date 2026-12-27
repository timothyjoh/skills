# Writing a film in Blood

- [How a film is built](#how-a-film-is-built)
- [The kit](#the-kit)
- [Captions and fonts](#captions-and-fonts)
- [Sound](#sound)
- [Blood in ten rules](#blood-in-ten-rules)
- [Traps in the engine](#traps-in-the-engine)
- [What the checks mean](#what-the-checks-mean)

## How a film is built

`film()` runs once: it loads fonts, builds every mesh, lays out the captions, mixes the sound and
returns a `Scene`. `draw(r, sample, stage, v0)` runs for every frame, in any order. So:

- Build meshes in `build`, never in `draw`.
- `draw` gets the time from `sample.t_ns` and must not remember anything. Random scatter comes from `hash(i, lane)`, which gives the same number every time.
- Cuts are plain `if t < CUT`. List them in `cuts:` too, so motion blur does not smear across one. Put a cut on a whole frame, and test `t < CUT - 0.001`.
- Movement is a function of time: `drop(t, 2.3, 6.0)` is the height of a thing that lands at 2.3 s.

`film.mjs` copies the folder's `.blood` files into the engine to compile them, because the engine
only builds films inside its own tree. The copy is removed after each build. The film's name is in
the `namespace` line of every file and must be the same in all of them.

## The kit

Units are arbitrary; the starters use sets about 4 across with the camera 11 to 15 away. y is up
and +z comes toward the camera.

| Call | What it gives |
|---|---|
| `at(x, y, z)`, `.yaw(a)`, `.pitch(a)`, `roll(m, a)`, `size(m, s)`, `.scaled(x, y, z)` | A pose, turned or scaled (radians) |
| `on(parent, x, y, z)` | A pose inside another, so parts move together |
| `span(t, from, long)` | 0 to 1 over a time, straight |
| `soft`, `out` | The same, eased at both ends or only at the end |
| `pop(t, from)` | 0.001 to 1 with an overshoot, over 0.28 s: scale a thing in |
| `drop(t, hit, high)` | Height of a falling thing that lands at `hit` with a small bounce |
| `shake(t, hit, hz)` | A shake that starts at `hit` and dies away |
| `block`, `post`, `drum`, `hoop`, `prism`, `oval`, `bar` | Add a solid to a mesh: box, upright cylinder, coin, ring, any flat outline, ellipse, rod |
| `Prop {}`, `.add(mut g, move mesh, material)`, `.place(mut stage, pose)` | Meshes that move as one, each with its material |
| `lettering(text, high, depth, bevel)` | Solid letters standing on y = 0 (needs `letters.mjs`) |
| `Look { eye, mid, fov, high, side, stop }.camera()` | A camera that puts `mid` a fraction of the frame `high` above and `side` right of the centre |
| `a.to(b, u)` | Blend two framings |
| `on_frame(cam, point, wide, high)` | Where a point of the set shows, as fractions of the frame from the top left |

To plan a shot: at a distance `d`, the frame shows `2 * d * tan(fov / 2)` units from top to bottom, and that times width over height across. With `fov: 34.0` at 11 units that is 6.7 high and, at 9:16, 3.8 wide. `mid` lands `high` of the frame above the centre, so 0.13 on a tall frame is y 710 of 1920, and things below it reach the captions at y 1100 when they are 0.2 of the frame lower.

`prism` outlines run **anticlockwise** seen from the front, or the shape turns inside out. For
other solids use `bloodshot.Mesh3D` directly: `sphere`, `cylinder`, `slab_segs`, `lathe_profile`,
`ring`, `extrude_polygon`.

Hide a prop by not placing it. A prop that swaps (calm face, shocked face) is two props and an `if`.

## Captions and fonts

`captions.mjs` writes the pages; `Captions.lay` measures them once in `film()`, and
`r.words.draw(t, FPS, mut v1, mut stage)` goes last in `draw`. `CaptionStyle` sets the face, size,
place, colours, outline (`edge_px`) and plate. Positions are in points.

For a font from a file, copy it to `media/` and add three things:

```blood
let _ = bloodshot.register_font_file("media/Poppins-Bold.ttf", 16u8)          // in film(), before Captions.lay
CaptionStyle { face: 16u8, .. }
fonts: [bloodshot.FontSpec { slot: 16u8, spec: "media/Poppins-Bold.ttf", weight: 3u8 }]   // in the Scene
```

The last page fades out over its last two frames. End the film 0.3 s or more after it, or the last frame has no words.

Slots 16 to 255 are free. To place other text, copy how `captions.blood` does it: a `place` box and a
`text_box` with a fixed width. The plain text call sizes its box from another font and the check reports an overflow.

## Sound

```blood
let mix = sound_desk(long, "media/narration.wav", "media/music.wav", -6.0)?
mix.foley.stamp_thunk(ms(2.3), 0.0, 0.8)
audio: [master(mut mix)?]
```

Music ducks under the voice, and `master` brings the whole mix to about -16.5 LUFS. For effects alone,
use `sound_desk(long, "", "", 0.0)`; those films come out quieter (about -22 LUFS) and still pass. The engine
makes its own effects, each at a time in nanoseconds (`ms(seconds)`), a pan from -1 to 1 and a gain
from 0 to 1:

| Effect | Call on `mix.foley` |
|---|---|
| Something heavy lands | `stamp_thunk(at, pan, gain)` |
| Something is hit: `Wood`, `Glass`, `Metal`, `Bell`, or `Felt` for a soft landing | `strike(at, audio.sfx.ModalMaterial.Felt, hz, decay_ms, bright, pan, gain)` |
| Success, a soft bell | `chime(at, hz, decay_ms, bright, pan, gain)` |
| Paper | `page_flip(at, pan, gain)` |
| Money | `cha_ching(at, gain)` |
| Clock, counter | `ticker_tick(at, pitch, gain)` |
| A pass or a whoosh | `sweep(at, ms, from_hz, to_hz, width, pan_from, pan_to, gain)` |
| A drop in pitch, failure | `glide_tone(at, ms, from_hz, to_hz, pan_from, pan_to, gain)` |

Put each on the frame where the thing is seen to land. All effects are mono-safe and free.

## Blood in ten rules

1. Numbers do not convert themselves: `i.to_f32()`, `x.to_u64()`, `1.0` for a float, `3u32` for a sized integer.
2. A list of floats in a `for` needs its type: `for x in [-1.0f32, 1.0f32]`.
3. `let` variables can change. Function arguments cannot, unless marked `mut` in the function **and** at the call: `build(mut g)`.
4. A value that is not `Copy` is moved or cloned: `move mesh`, `skin.clone()`. "Moved while borrowed" and "view escapes" mean: add `.clone()`.
5. A struct of plain numbers and ids gets `@derive(Copy)` on the line above it.
6. Calls that can fail need `?`, and the function they are in needs `fails { bloodshot.Error }` after its return type.
7. A function that reads files or measures text says so: `needs { std.sys.Fs, bloodshot.TextHost }`.
8. There are no helper closures: write a `priv fn` and pass it what it needs. The last expression is the result. `if` and `match` give values too.
9. Strings take `$name` and `${expression}`. A plain dollar sign is `$$`.
10. Items in a list or a struct are split by a comma or a new line. Maths is `std.f32.sin(x)`, `std.f32.max(a, b)`.

The compiler names the file and line. Fix the first error, build again: the others are often its echo. To find
a call, search the engine: `grep -rn "pub fn Mesh3D\." <engine>/src/geometry`.

## Traps in the engine

These were met at the pinned commit.

- **`heap_budget_exceeded` while rendering a 2D film.** The motion-blur probe holds 64 triangles, 64 strokes and 128 pieces of text a frame. Set `shutter_deg: bloodshot.ShutterDeg(0u16)` in the `spec`. Films with a 3D scene are not affected. Fixed upstream in later commits.
- **A shadow is pure black.** With `bounces: 1` the surroundings light nothing. Use 2 or more, or a `PointLight3D` whose `ignore` group matches the materials' `shadow_group`; its `softening2` must be over 0.
- **`cast_shadow: false` on a panel** stops the panel from blocking other lights. It does not make its own light shadowless.
- **Grain that crawls.** Give the trace a fixed `sample_key: .Some(7u64)`, or more rays, or `denoise_passes: 3u32`.
- **A tilted plane shows from one side only,** or a face is dark: its outline runs clockwise.
- **Text or a panel is hidden by a shader.** Full-frame `uchar4` shaders cover everything that is not in a layer. Draw inside `stage.layer_begin` and `layer_end`, as the captions do.
- **The engine already has a film with this name:** rename yours in every `namespace` line.

## What the checks mean

| Finding | Cause and fix |
|---|---|
| `pop-in`, `pop-out` | Text appeared or left at full strength. Fade over two frames, first under 0.95 and last under 0.15. |
| `snap`, `jump`, `teleport` | A key was used again in another place. Give each shot's elements their own keys. |
| `text_overflow` | The box is narrower than the words: use a `text_box` with a width you set. |
| `clip_violation`, `outside` | Something crosses the edge of the frame, often a wide box during an overshoot. |
| `contrast_low` | Words are close to the ground behind them, as far as the check can see. It cannot see shader paint: set `theme` to `Light` or `Dark` to match it. |
| `blur_strobe_risk` | Over 48 px a frame without blur. Slow it down or start it larger. |
| `sound:true_peak`, `sound:lufs` | Run the recording through `film.mjs sound` and play the mix through `master`. |
| `sound:eof_chop` | The sound stops dead. End the film a little after the last word. |
| `hiss_or_bell_at` | Quiet high sound jumps in level at these seconds. A ringing bell or chime does it and is harmless; without one, look for a noisy recording that starts or stops. |
| `flashes` | Unsafe flashing: slow or soften what is in the box. |
| `sound_and_picture_differ_by` | Over 0.15 s fails. The sound's length must be the film's length. |
