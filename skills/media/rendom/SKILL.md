---
name: rendom
description: >-
  Make a painted 3D film on Windows with RENDOM, the Vulkan engine by Domios behind the dark
  sunset shorts with one small figure in front of something huge. Builds the engine at a pinned
  commit (with a patch for integrated Radeon graphics), starts a film from a working scene, writes
  a jointed person whose planted feet do not slide from a short list of acts, renders fast, draft
  and final clips, and checks them for flashes and black. Use when the user names RENDOM, rendom
  or Domios, asks to build in the engine behind that look, wants a gouache or ink 3D film rendered
  on the Windows machine, or wants an existing rendom film changed. Windows with a ray tracing
  graphics card only. For the same look on a Mac, or for a narrated film from a script, use
  explainer-video with its dusk-poster style.
metadata:
  origin:
    author: Domios (the RENDOM engine, MIT). This skill, its person and its starter are our own.
    url: https://github.com/domios-dev/rendom
---

# RENDOM

[RENDOM](https://github.com/domios-dev/rendom) turns a text file, `scene.json`, into a film: real
3D models and light, painted over as gouache or ink. The engine brings its own manual. This skill
gets it running, starts a film that already works, and supplies the part the engine leaves to you:
a person who walks well.

Everything goes through one tool, written `F` below. In PowerShell:

```powershell
function F { node "<this skill's folder>\scripts\rendom.mjs" @args }
```

## Prerequisites

- Windows 10 or 11, a graphics card with Vulkan 1.3 ray queries, Node 20+, `git`, `py` (Python), `ffmpeg`. Tested on a Ryzen AI Max+ 395 with its built-in Radeon 8060S. On a Mac, stop and use the `dusk-poster` style of `explainer-video`.
- Run `F doctor` first. `"ready": true` means go on to step 1.
- If the engine is missing, tell the user what setup brings before you run it: the engine, Rust, the Slang shader compiler, and Microsoft's C++ compiler and Windows SDK in a private folder, no administrator needed. Measured on disk: about 5 GB (engine with its build 1.8, Microsoft's part 1.3 and its downloads 0.5, Rust 1.3, Slang 0.2). The engine folder grows by several hundred MB with later builds. **Microsoft's part has a licence that the user must agree to** (<https://visualstudio.microsoft.com/license-terms/>). When they agree: `F setup --accept-microsoft-licence`. It takes about ten minutes, five of them the build. It skips what is there, so run it again if it stops.
- The clone is `$RENDOM_HOME` or `~\wrk\rendom`, the tools are beside it in `rendom-tools`. A clone that already exists is never moved to another commit. `"same_commit": false` means it differs from the one tested here: suspect that first when something fails.

## 1. Start the film

```powershell
F new <folder> --seconds 6 --size 1080x1920
F stills <folder> --at 0,1.5,3,4.5,5.9        # out/sheet.png and full frames
F render <folder>                              # fast: seconds
```

Keep `<folder>` outside any repository that must not hold media. The starter works as it is: a
person in a bright coat walks toward a broken ring of stone at sunset, stops and looks up. Render
it before you change it, so you know the machine works, then turn it into your story: another
giant, another place, another reason to walk.

| File | What it is |
|---|---|
| `scene.json` | Everything: objects in metres, materials, light, the painted look, cameras |
| `acts.json` | What the person does, and when |
| `meshes/*.glb` | The models. The scene names each by its contents: a file that changes needs its new digest |
| `time.json` | Frames a second and the end, in ticks: 48,000 to a second |
| `poster.slang` | The picture: how light becomes flat ink. `film.picture` names it, `film.picture_values` sets it |

## 2. Plan before you build

1. Fix the length, the shape of the frame and the one thing to remember. If there is a voice, make it first: its word times set the cuts.
2. For each shot write the one visible event, the second it lands on, and the camera's one slow move.
3. Draw your own person and your own giant. The engine is free to use. Domios's films, their red-scarf man, lantern and stone head are not part of its licence.

## 3. The person

Edit `acts.json`, then `F figure <folder>`: it writes the model again and updates its digest.

```json
{ "seconds": 8, "wind": 0.12, "acts": [
  { "do": "walk",  "from": -0.8, "steps": 9, "rate": 1.8, "step": 0.7 },
  { "do": "look",  "from": 4.6, "pitch": -18, "turn": 20 },
  { "do": "raise", "from": 5.4, "to": 7.5, "hand": "right", "at": [-0.3, 1.6, 0.32] } ] }
```

- `walk` takes whole steps and ends with the feet together, `(steps + 1) / rate` seconds after `from`. Start before 0 to be walking in frame 0. The walk across the ground is inside the model, along the person's own front: do not also move the object. `yaw` in the scene turns the whole path; 180 walks away from the camera.
- `look` turns the head, degrees, up is negative. `raise` brings a hand to a point in the person's own space: x to its left, y up, z ahead. Leave out `to` to hold it.
- `seconds` must be the length of the film. rendom repeats a clip after its last key.
- Do not take the walking person from `rendom guide walk`: its clip is one step long and jumps back every 0.7 seconds. The hooded traveller in the engine's `examples/desert` walks on the spot and may be used, but it is theirs.

The walk is flat ground only. For stairs, use the `dusk-poster` style.

## 4. Build the scene

Work with `F run <folder> <words>`, which runs any `rendom` command inside the film with the right
environment. The engine's manual is in the program: never guess a key or a flag.

| You need | Ask |
|---|---|
| Find a page, a key or an error | `F run <folder> guide find <words>` |
| Anything about one command | `F run <folder> help <command>` |
| Colours of the painted look, ink, flips of palette | `guide pictures`, `guide style` |
| Light from behind, fog, sky, moon | `guide backlight`, `guide fog`, `guide sky` |
| Dunes, mountains, cliffs, water | `guide land` |
| Towers, rocks, arches; models from parts | `guide shapes`, `guide making`, `guide workshop` |
| Cameras that frame a thing by name | `guide camera`, `guide composition` |
| Things that arrive, break or fly | `guide motions`, `guide breaking` |
| Times tied to spoken words | `guide clock` |

Change by name and see what moved, instead of editing numbers by eye:

```powershell
F run <folder> scene set figure.yaw 200 --by claude --dry-run
F run <folder> scene check
F run <folder> probe figure --shot s1
```

What makes the look:

- Most of the frame is dark: black land in front, the giant in shadow with thin lit edges, the sky in few flat bands. Light comes from the side and a little behind.
- One accent, on the person. Nothing else gets that colour.
- The giant fills two thirds, the person a tenth or less. One closer shot, no nearer than the whole body.
- `film.picture_values` are sRGB from 0 to 1, material colours are linear: the same number looks darker in the first than in the second.
- The thin lit edges of the ring are geometry: `ring()` in `models.mjs` gives the cut edges that face its `light` a material of their own (`edge`). Move the key light far and you must make the ring again with the new `light`.
- One slow camera move for each shot, a push of a few percent.

### The picture, `poster.slang`

Each surface shows its own colour in one of four flat tones, by how the key light meets it: `deep`, `shade`, `mid`, or its full colour. A material with `glow` shows that colour exactly and takes no tone: use it for the sun and its rings. `picture_values`:

| Value | Meaning |
|---|---|
| `sky_1` to `sky_4` | The flat bands of the sky, from the horizon up |
| `sky_at` | The three heights where a band ends, degrees above the horizon |
| `deep`, `shade`, `mid` | What each tone multiplies a colour by. Plum values give plum shadows, never gray |
| `haze`, `haze_from` | The colour of far things, and the distance in metres where it starts |
| `grain` | Paper tooth, 0 for none |

Each name needs the same name in capitals after `LOOK_` in the shader. To use one of the engine's own pictures, set `film.picture` to its name and take its values from `guide pictures`. Its `gouache` averages light over about 50 pixels in `draft` and `final`, but not in `fast`: there the small person loses the shadow on the ground, the coat gets blotches, and the ring's edges leave ghost lines beside them. Use it for large soft forms, and look at a `final` still before you trust it.

## 5. Look, then render

```powershell
F stills <folder> --at 1,1.08,1.16,1.24,1.32,1.4     # the walk, frame by frame
F render <folder> --quality draft                    # half size, full light
F render <folder> --quality final --audio mix.wav    # out/<name>.mp4
```

| Quality | At 1080x1920 on the Radeon 8060S | Shows |
|---|---|---|
| `fast` | about 0.03 s a frame | Movement and framing. Softer light, no mirrors, live forms as boxes |
| `draft` | about 0.6 s | Half size, the real light |
| `final` | about 2.7 s, 3 with other work running | The film. About 65 to 70 s for each second of film |

**Open the sheet and look.** The person reads at phone size, feet stay on the ground, nothing
floats or cuts through another thing, the giant is mostly dark. Judge colour on `draft` or `final`,
never on `fast` alone: `F stills <folder> --at 3 --quality final` takes a few seconds. A stopped `draft` or `final` goes on where it was when you run it again, and a changed `--audio` alone costs no new frames.

`render` ends with a check: `ok` is true when there is no black stretch and no large flash. It does
not see small flicker or anything 3D: your eyes do. `F check <file.mp4>` runs it on any film.

## Traps

- In PowerShell, `>` writes a mark at the start of a file that breaks patches and JSON. Write files another way.
- Times are bare: `--at 1.5` or `--at 36f`, never `1.5s`.
- PowerShell mangles JSON in an argument. Put many changes in a text file and use `scene apply`.
- `F run` prints one line of JSON. On a failure read `next` first: it names the command that helps.
- A still shows the first frame at or after its time. Two times that fall on one frame give one picture.
- An object you remove must also leave every other object's `into` list, or the scene does not load.
- `Cannot find a graphics card` on a machine with built-in graphics means the patch is not in the build. Run `F setup` again.
- The engine's check for bad pixels misses one kind on this Radeon: a direction of length zero comes back as 0 and not as an error. Look for black or flat specks in finals.
- `rendom`'s validation layers do not load in an administrator's shell. Use a normal one.

## Deliver

Give the MP4's absolute path, its length, size and render time, and the check's result. Delete
`out/draft` and `out/final`: the final's frames take about 12 MB each, 1.7 GB for 6 seconds, and one command makes them again.
