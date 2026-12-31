# The scene kit

Most styles that render in HyperFrames draw on this kit, and so does a directed film. It is plain JavaScript in the browser: canvas, SVG, HTML, shaders and three.js layers, stacked into one picture and keyed to the narration. There is no React and no build step. Read this before writing the first scene in a project.

## Contents

- [Start](#start)
- [A whole scene](#a-whole-scene)
- [Timeline](#timeline)
- [Motion](#motion)
- [Layers](#layers)
- [Captions](#captions)
- [Canvas, SVG and HTML](#canvas-svg-and-html)
- [Shaders](#shaders)
- [3D and the film pass](#3d-and-the-film-pass)
- [Motion blur](#motion-blur)
- [Fonts](#fonts)
- [Rules every scene follows](#rules-every-scene-follows)
- [Speed](#speed)
- [Known problems](#known-problems)
- [Moving an older scene](#moving-an-older-scene)

## Start

```bash
node <skill>/scripts/new-scene.mjs --dir <project>/hyperframes/<id> --narration <project>/narration --aspect 9:16 --fonts "Lora:700,Courier Prime:700" --title "<title>"
```

| Option | Meaning |
|---|---|
| `--aspect`, `--short` | Any W:H, and the length of the short side in pixels (1080 by default). |
| `--fps` | 24, 25, 30 (default), 50 or 60. Set it on the first run. |
| `--fonts` | Google Fonts families with their weights; `700i` is italic. Poppins 700 is always there. |
| `--look` | `dusk-poster` starts from that style's own files and a working scene in place of the stub. First run only. |

You write `assets/scene.js`, and put any helpers beside it. The kit is in `assets/kit/`; `assets/story.js` holds the size, words, beats and caption pages. Run the command again, with the same options, when the narration, the fonts or `assets/bed.wav` change: it replaces everything except `scene.js` and your own files. It prints `middles`, the middle of every beat in seconds, ready for `./hf snapshot --at`.

[hyperframes.md](hyperframes.md) has the sound, checks and render.

## A whole scene

```js
import { at, beatAt, beatRange, canvas2D, captions, fade, pop, show, svg, width, height } from "./kit/kit.js";

const COUNT = at("twelve", { beat: 1 });            // the frame where "twelve" is spoken

const ground = canvas2D((ctx, frame) => { /* draw the background */ });
const counter = svg((frame) => `
  <text x="${width / 2}" y="${height * 0.4}" font-family="Poppins" font-weight="700" font-size="220"
    fill="#fff" text-anchor="middle" transform-origin="50% 40%" transform="scale(${pop(frame, COUNT, 9)})">12</text>`);
const inBeat = (i) => (frame) => (beatAt(frame).index === i ? 1 : 0);

show(ground, fade(counter, inBeat(1)), captions());
```

`show(...)` is called once, at the end, with the layers from back to front. The page plays the voice and the music, so a scene never adds sound.

## Timeline

Every event is keyed to the narration. The story's times are seconds; every helper returns frames.

| Export | Use |
|---|---|
| `at(word, { beat, nth })` | Frame where a spoken word starts. A missing word throws, so a typo stops the film. Use `beat` when the word comes back in another line, `nth` (from 0) when it repeats in one. |
| `atEnd(word, opts)` | Frame where that word ends. |
| `beatRange(i)` | `{ from, to, dur }` frames of script line i, from 0. One shot per beat is the default structure. |
| `beatAt(frame)` | `{ index, local, progress }` of the beat playing now. |
| `sec(s)` | Seconds to frames. |
| `pageAt(t)` | The caption page at `t` seconds and its active word, for captions drawn inside the picture. |
| `width`, `height`, `fps`, `seconds`, `words`, `beats` | The story itself. |

A silent film has no words; key its events to `beatRange(i)`.

## Motion

| Export | What it does |
|---|---|
| `prog(frame, from, dur)` | 0..1 progress, clamped. |
| `smoothstep`, `smootherstep`, `easeOutCubic`, `easeInOutCubic`, `backOut` | Easing curves on 0..1. |
| `pop(frame, from, dur)` | Back-eased 0 to 1 scale for an element popping in. |
| `onN(frame, n)` | Hold drawings: `onN(frame, 2)` animates on twos, `onN(frame, 3)` on threes. |
| `kick(frame, at, len, amp)` | Decaying shake offset for a camera kick on a hit. |
| `rng(seed)` | Seeded random sequence. |
| `hash(...ints)` | Stable 0..1 value per element and per drawing, for jitter and boil. |
| `lerp`, `remap`, `clamp` | Arithmetic. |

Hand-drawn boil: re-seed shape jitter with `hash(elementId, onN(frame, 3))`, so lines wobble once per drawing and not every frame.

## Layers

| Layer | Draws |
|---|---|
| `canvas2D(draw)` | `draw(ctx, frame, { width, height })` on a cleared full-frame canvas |
| `svg(markup)`, `html(markup)` | the text that `markup(frame)` returns |
| `shader({ fragment, layers, paint, uniforms })` | one full-screen fragment shader over canvases |
| `three3D(setup, options)` | a three.js scene |
| `captions(options)` | the word-synced captions |

`fade(layer, opacity)` gives any layer an opacity for each frame. At 0 it is not drawn at all, so use it to cut between sets and to dissolve: two shots that overlap for 0.4 seconds, the upper one with `fade(shotB, (f) => prog(f, CUT - sec(0.2), sec(0.4)))`.

`makeLayer(w, h)` returns `{ canvas, ctx }`, an offscreen canvas for a printing plate, a paper piece, a cel, a sprite sheet or a mask. Make each one once, at the top of the file, and draw into it when its drawing changes.

Canvases stay off the graphics card, so two renders give the same pixels. `{ gpu: true }` is faster for very large or blurred canvases and can differ slightly between renders.

## Captions

`captions()` shows two or three words a page, digits as written in `show`: Poppins Bold, white with a black outline, the spoken word in yellow `#E3E302`, low in the frame. Put it last in `show()`.

```js
captions({ font: "Lora", weight: 700, size: 92, color: "#fff", highlight: "#FFD27A", outline: "#000", outlineWidth: 8, bottom: 0.17 })
```

`bottom` is a fraction of the height. For another drawing (cut-paper letters, a speech box), give `page(page, active, t)`, which returns HTML for the whole frame. `page.words` is `[{ text, start, end }]`, `active` is the index of the word being spoken (-1 before the first), `t` is in seconds. `page` replaces every other option, so set the place and size in the HTML:

```js
captions({ page: (page, active) => `<div style="position:absolute;left:8%;right:8%;bottom:17%;text-align:center">${page.words
  .map((w, i) => `<span class="label ${i === active ? "on" : ""}">${w.text}</span>`).join(" ")}</div>` })
```

Classes go in a `<style>` in `index.html`, or write the styles inline.

## Canvas, SVG and HTML

- SVG is often the quickest route for flat motion graphics: paths, gradients, clip paths and filters (`feTurbulence` with `feDisplacementMap` for brushed edges). The markup is built again for every frame, so keep the id of each gradient and filter unique across all layers.
- Write each prop or character as a function that returns markup: ``const house = (x, y, lit) => `<g transform="translate(${x} ${y})">...</g>` ``.
- On canvas, author complex shapes as SVG path data and draw them with `new Path2D(d)`.

## Shaders

```js
const ink = makeLayer(), wash = makeLayer();
const print = shader({
  fragment: FRAG,
  layers: [ink, wash],
  paint: (frame) => { /* draw into ink.ctx and wash.ctx */ },
  uniforms: (frame) => ({ uPaper: [0.96, 0.93, 0.86], uPrint: onN(frame, 3) }),
});
```

The fragment shader gets `vUv` (0..1, origin bottom-left), `uTime` (seconds), `uFrame`, `uResolution` (pixels), `uTex0` to `uTex7` (the layers, in order) and your uniforms: numbers or arrays of 2 to 4, as an object or a function of the frame. Declare the ones you use. `texture2D(uTex0, vUv)` shows a canvas the way it was drawn. Colours are the screen's own: what you write to `gl_FragColor` is what appears.

Use it to print flat layers with a medium (misregistration, halftone, paper tooth, grain), or to draw a whole world with one raymarcher.

## 3D and the film pass

```js
const world = three3D(({ scene, camera, renderer }) => {
  // build the world once
  const box = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ color: "#c33" }));
  const sun = new THREE.DirectionalLight("#fff", 3);
  sun.position.set(3, 5, 6);
  scene.add(box, sun, new THREE.HemisphereLight("#cdf", "#432", 0.6));
  return (frame) => {                                // place everything for this frame, the camera too
    box.rotation.y = frame * 0.02;
    camera.position.set(0, 2, 8);
    camera.lookAt(0, 0, 0);
    return { focus: 8 };                             // film settings that change
  };
}, { fov: 35, shadows: THREE.VSMShadowMap, film: { bloom: 0.5, aperture: 12, vignette: 0.4, grain: 0.25 } });
```

- **The film pass** makes the render look photographed. Settings: `bloom`, `bloomThreshold`, `focus` (world units from the camera), `aperture` (blur in pixels, 0 is off), `aberration`, `vignette`, `grain`, `shadowTint` and `highlightTint` (RGB 0..1), `saturation`, `exposure`, `letterbox` (for example 2.39). `film: false` turns it off.
- **Your own pass** (ink edges from depth, streaks, god rays, lens rain): copy `kit/film-pass.js` beside the scene under another name, add to its shader, and pass `render: (renderer) => myPass(renderer, width, height)`. The function it returns is called as `(scene, camera, frame, settings, out)` and must draw finished colours to `out` (null is the screen).
- Many copies of one object: `THREE.InstancedMesh`, matrices set every frame, `frustumCulled = false` on anything that moves.
- Toon shading: `MeshToonMaterial` with a 2- or 3-step gradient map (`DataTexture`, `NearestFilter`). Ink outlines: an inverted-hull copy (`BackSide`, slightly larger, flat ink colour) or an edge pass on depth.
- Reflections for plastic, chrome and glass: `import { RoomEnvironment } from "three/RoomEnvironment"`, then `scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment()).texture`.
- Text in 3D: draw it in a `makeLayer` canvas and show it with a `CanvasTexture`, or keep it in an SVG layer above.
- For any three.js add-on that `new-scene.mjs` does not fetch, save its file for version 0.187.0 in `assets/` and import it from there.

## Motion blur

`three3D(setup, { blur: 16 })` averages 16 moments of a half-open shutter for every frame. `update(frame)` is then called with fractions of a frame, such as 41.25, so do not use the frame as an array index or in `hash()` without `Math.floor`. It costs one whole render per moment. Use it for fast flights, turns and whips; stop motion and drawings on twos want none.

For a canvas or SVG layer there is no such switch. Draw a fast object as a few faint copies along its path, or stretch it along its motion.

## Fonts

Name the family and its weights in `--fonts`; the files are saved in `assets/fonts/` and every one of them is loaded before the first frame. Use the plain family name in canvas, SVG and HTML: `ctx.font = "700 90px Lora"`. A weight that was not listed is faked by the browser.

## Rules every scene follows

- Every frame is a pure function of the frame number. No `Math.random`, `Date.now`, timers, clock deltas or state carried from frame to frame: frames can be drawn in any order. Use `rng(seed)` and `hash(...)`.
- No image files, textures from disk, models or video. Everything is drawn: SVG, canvas, shaders, geometry.
- No real logos, brands or trademarked characters; original designs only.
- Keep anything that matters inside the frame for the whole move, and out of the bottom quarter on a tall frame, which belongs to the captions.
- When the aspect ratio is not the one a style describes, recompose: wide frames stage subjects side by side, tall frames stack them. Never just crop.

## Speed

Three test scenes of 13 seconds at 1080x1920 (a watercolour shader, an SVG cartoon and a toy-brick set in three.js) rendered in 5 to 11 seconds on an M5 Pro on 2026-12-31. A second render of the toy-brick film was identical, pixel for pixel.

## Known problems

- `./hf check` warns "Only the audio advanced under seek" for a scene that is all canvas or WebGL. It cannot see inside them. Look at the stills.
- An empty or black picture means that `scene.js` threw. `./hf check --json` lists the console errors.
- Every `shader` and `three3D` layer has its own graphics context, and Chrome keeps about 16. For many short 3D shots, build the sets in one `three3D` scene and move the camera between them.
- three.js 0.187 removed `PCFSoftShadowMap`. Use `PCFShadowMap` or `VSMShadowMap`.

## Moving an older scene

Scenes from earlier versions of this skill are React components. The drawing code carries over; the wrapping changes:

| Older project | Scene kit |
|---|---|
| `useCurrentFrame()` | the `frame` that every draw function gets |
| `useVideoConfig()` | `width`, `height`, `fps` from the kit |
| `<Canvas2D draw>` | `canvas2D(draw)` |
| `<ShaderPass fragment layers paint uniforms />` | `shader({ fragment, layers, paint, uniforms })` |
| `<ThreeCanvas>` with JSX meshes | `three3D(setup)` with plain three.js objects |
| `<FilmPass ... />` | the `film` option, or what `update` returns |
| `<Captions fontFamily renderPage />` | `captions({ font, page })` |
| JSX `<svg>` | `svg((frame) => markup)`, with attributes in their SVG spelling (`stroke-width`) |
| `<Sequence>` | `fade(layer, opacity)`, or a choice by `beatAt(frame).index` |
| `useMemo(...)` | a constant at the top of the file |
| `src/lib/timeline.ts`, `motion.ts` | the same names, imported from `./kit/kit.js` |

Copy its narration folder (`.cache/narration`) to `<project>/narration` and its score to `scores/<id>.json`.
