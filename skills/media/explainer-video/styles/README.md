# Style catalogue

22 looks, every one drawn entirely in code. Use the id with `new-project.mjs --styles`. Each file has the look, how to build it, motion, how it draws the explainer devices, captions, a starting score and what to check in the stills.

"Drawn with" is how the picture is made. "Renders in" is the engine that turns it into a video: every style renders in Remotion, the default. With fframes (Rust, see [../references/fframes.md](../references/fframes.md)), SVG styles port directly; the others need their shaders rewritten as SkSL or Shadertoy GLSL, or their three.js scenes rebuilt in `fframes::three_d`. "Tested" means a film in that style has been rendered with that engine. No style renders in HyperFrames; that engine belongs to `product-demo`.

## Paper and print

| Id | Look | Drawn with | Renders in | Best for |
|---|---|---|---|---|
| [cut-paper-collage](cut-paper-collage.md) | Stop-motion collage of real-looking paper stocks, torn and cut, taped to a board | Canvas + shader | Remotion; fframes with SkSL shaders (untested) | Cities, nature, cosy stories, processes |
| [paper-shadowbox](paper-shadowbox.md) | Layered cut-paper diorama with real shadows between layers, a jointed paper puppet | three.js | Remotion; fframes with `fframes::three_d` (untested) | Science "inside the thing" explainers |
| [construction-paper](construction-paper.md) | Crude construction-paper cutout cartoon, big round heads, rough stop motion | Canvas + shader | Remotion; fframes with SkSL shaders (untested) | Comic history, absurd true stories |
| [editorial-collage](editorial-collage.md) | Torn paper, halftone cutouts, risograph grain, cream, black and red | Canvas + shader | Remotion; fframes with SkSL shaders (untested) | Documentary, politics, economics |
| [woodblock-print](woodblock-print.md) | Animated woodblock print: three plates, misregistration, wood grain | Canvas + shader | Remotion; fframes with SkSL shaders (untested) | History, nature, weather, the sea |
| [watercolour](watercolour.md) | Loose wet-on-wet watercolour with blooms and paper texture | Canvas + shader | Remotion; fframes with SkSL shaders (untested) | Gentle history, travel, nature |
| [retro-futurism](retro-futurism.md) | Atomic-age poster: gouache and airbrush, chrome curves, teal, cream, orange | SVG + shader | Remotion; fframes with SkSL shaders (untested) | Space, inventions, "the future that was" |

## Illustration and cartoon

| Id | Look | Drawn with | Renders in | Best for |
|---|---|---|---|---|
| [painted-anime](painted-anime.md) | Painted feature-anime look: lush skies, cel characters, warm light | Canvas + shader | Remotion; fframes with SkSL shaders (untested) | Nostalgic, human, nature stories |
| [tv-cartoon](tv-cartoon.md) | Bold-outline flat-colour prime-time TV cartoon | SVG | Remotion; fframes (tested) | Comic explainers, everyday science |
| [quirky-absurd](quirky-absurd.md) | Wobbly lines, googly eyes on everything, pastel candy colours | SVG | Remotion; fframes (untested) | Weird facts, comedy |
| [flat-vector-science](flat-vector-science.md) | Flat vector shapes, vivid gradients on deep navy, cute mouthless creatures | SVG | Remotion; fframes (untested) | Science, space, biology, big numbers |
| [ink-scroll](ink-scroll.md) | Sumi-e handscroll on rice paper, red seals, sideways scroll | SVG | Remotion; fframes (untested) | Calm history, philosophy, timelines |
| [cartoon-3d](cartoon-3d.md) | 2D hand-drawn characters on billboards in a toon-shaded 3D world | three.js | Remotion; fframes with `fframes::three_d` (untested) | Comic history, mysteries, "what went wrong" |
| [spot-colour](spot-colour.md) | Flat night storybook in black, charcoal and white with one spot colour (orange by default), a small mascot, quote cards and chat screens | SVG | Remotion; fframes (untested) | Personal true stories, AI and tech anecdotes, stories told through quotes |

## 3D and cinematic

| Id | Look | Drawn with | Renders in | Best for |
|---|---|---|---|---|
| [toy-brick](toy-brick.md) | Glossy toy bricks in tabletop stop motion, macro lens | three.js | Remotion; fframes (tested) | How things are built, playful processes |
| [pixel-diorama](pixel-diorama.md) | Pixel-art sprites stood up in a lit 3D miniature, tilt-shift | three.js | Remotion; fframes with `fframes::three_d` (untested) | Games, journeys, retro tech |
| [neon-megacity](neon-megacity.md) | Rain-soaked neon city at night, reflections, teal and magenta | three.js | Remotion; fframes with `fframes::three_d` (untested) | Tech, cities, the future, cyber topics |
| [raymarched-sci-fi](raymarched-sci-fi.md) | One-shader sci-fi world built around the subject: teal shadow, orange light, glowing seams, one take | Shader (SDF) | Remotion; fframes (tested) | A hero object or machine, how-to steps, space and speed |
| [holo-3d](holo-3d.md) | Holographic interfaces, glass and chrome, cyan and magenta light | three.js | Remotion; fframes with `fframes::three_d` (untested) | AI, tech, data, futures |
| [map-desk](map-desk.md) | Documentary map table: pins, red string, taped photos, desk lamp | three.js | Remotion; fframes with `fframes::three_d` (untested) | Geography, investigations, history |

## Motion graphics and data

| Id | Look | Drawn with | Renders in | Best for |
|---|---|---|---|---|
| [mono-motion-graphics](mono-motion-graphics.md) | Black, white and one yellow: glowing counters, block figures, app panels | SVG | Remotion; fframes (tested) | Tech claims, numbers, phone-first shorts |
| [data-3d](data-3d.md) | 3D data journalism: instanced figures, column maps, bars, node graphs | three.js | Remotion; fframes with `fframes::three_d` (untested) | Statistics, studies, "the numbers say" |

## Choosing

A style file fixes the look: materials, light, palette, motion and type. The places and characters it names are examples. Set every film in the world of its own topic, and leave out any prop from a style file that the topic does not explain.

- Numbers and claims: mono-motion-graphics, data-3d, flat-vector-science.
- History and place: woodblock-print, ink-scroll, map-desk, watercolour, cartoon-3d.
- How something works or is made: toy-brick, paper-shadowbox, flat-vector-science, holo-3d.
- Comedy and absurd true stories: cartoon-3d, construction-paper, quirky-absurd, tv-cartoon.
- Mood and spectacle: neon-megacity, raymarched-sci-fi, painted-anime, pixel-diorama.
- Cosy and crafted: cut-paper-collage, paper-shadowbox, watercolour.
- One character, told through quotes or chats: spot-colour, cartoon-3d.

Several styles from different rows make the most useful comparison.

Except spot-colour, these looks are adapted from the films in AI Samson's Claude Video Prompt Library. spot-colour is drawn from the look of a YouTube Short by the Unprompted channel. Styles that used an image model there are rebuilt here to be drawn in code.
