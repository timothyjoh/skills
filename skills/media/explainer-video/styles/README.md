# Style catalogue

29 looks, every one drawn entirely in code. Each file has the look, how to build it, motion, how it draws the explainer devices, captions, a starting score and what to check in the stills.

"Drawn with" is how the picture is made. "Renders in" is the one engine that builds that style, unless the user names another:

| Engine | How to build with it |
|---|---|
| HyperFrames (HTML in Chrome) | [../references/hyperframes.md](../references/hyperframes.md). "Scene kit" in a row means its layers and helpers: [../references/kit.md](../references/kit.md) |
| Bloodshot (path-traced; Apple silicon Mac only) | [../references/bloodshot.md](../references/bloodshot.md) |
| fframes (Rust) | [../references/fframes.md](../references/fframes.md) |

When no style was named, do not start here: the default is a film directed for the story ([../references/directed-film.md](../references/directed-film.md)).

A style can move to another engine when there is a reason: a missing tool, or what the user knows. Keep its look and rebuild it with that engine's parts.

ink-toon, painted, tabletop-miniature and mono-motion-graphics have ready-made looks in Bloodshot. On a machine that is not an Apple silicon Mac, ink-toon, painted and mono-motion-graphics are built on the scene kit, as their files say, and tabletop-miniature is not available: offer toy-brick.

Two styles are kinetic typography in 3D. flat-type-3d (flat letters that move through space, in three colours) is the one to use when the user asks for kinetic or 3D type and says no more. type-3d is for solid letters standing on a floor.

type-3d has a kit that draws one film file in either engine: three.js in HyperFrames by default (about 45 seconds for a minute of film), and Bloodshot when the user wants the richer picture (about 18 minutes).

## Paper and print

| Id | Look | Drawn with | Renders in | Best for |
|---|---|---|---|---|
| [cut-paper-collage](cut-paper-collage.md) | Stop-motion collage of real-looking paper stocks, torn and cut, taped to a board | Canvas + shader | HyperFrames, scene kit | Cities, nature, cosy stories, processes |
| [paper-shadowbox](paper-shadowbox.md) | Layered cut-paper diorama with real shadows between layers, a jointed paper puppet | three.js | HyperFrames, scene kit | Science "inside the thing" explainers |
| [construction-paper](construction-paper.md) | Crude construction-paper cutout cartoon, big round heads, rough stop motion | Canvas + shader | HyperFrames, scene kit | Comic history, absurd true stories |
| [editorial-collage](editorial-collage.md) | Torn paper, halftone cutouts, risograph grain, cream, black and red | Canvas + shader | HyperFrames, scene kit | Documentary, politics, economics |
| [woodblock-print](woodblock-print.md) | Animated woodblock print: three plates, misregistration, wood grain | SVG + shader | fframes | History, nature, weather, the sea |
| [watercolour](watercolour.md) | Loose wet-on-wet watercolour with blooms and paper texture | Canvas + shader | HyperFrames, scene kit | Gentle history, travel, nature |
| [retro-futurism](retro-futurism.md) | Atomic-age poster: gouache and airbrush, chrome curves, teal, cream, orange | SVG + shader | HyperFrames, scene kit | Space, inventions, "the future that was" |

## Illustration and cartoon

| Id | Look | Drawn with | Renders in | Best for |
|---|---|---|---|---|
| [painted-anime](painted-anime.md) | Painted feature-anime look: lush skies, cel characters, warm light | Canvas + shader | HyperFrames, scene kit | Nostalgic, human, nature stories |
| [tv-cartoon](tv-cartoon.md) | Bold-outline flat-colour prime-time TV cartoon | SVG | HyperFrames, scene kit | Comic explainers, everyday science |
| [quirky-absurd](quirky-absurd.md) | Wobbly lines, googly eyes on everything, pastel candy colours | SVG | HyperFrames, scene kit | Weird facts, comedy |
| [flat-vector-science](flat-vector-science.md) | Flat vector shapes, vivid gradients on deep navy, cute mouthless creatures | Canvas | HyperFrames | Science, space, biology, big numbers |
| [ink-scroll](ink-scroll.md) | Sumi-e handscroll on rice paper, red seals, sideways scroll | SVG | HyperFrames, scene kit | Calm history, philosophy, timelines |
| [cartoon-3d](cartoon-3d.md) | 2D hand-drawn characters on billboards in a toon-shaded 3D world | three.js | HyperFrames, scene kit | Comic history, mysteries, "what went wrong" |
| [ink-toon](ink-toon.md) | Printed comic from chunky 3D sets: brush contours, halftone dots, hatching, sunburst skies, ruled paper panel | Path-traced 3D | Bloodshot (scene kit elsewhere) | True stories with a bite, money and machines, plans that went wrong |
| [painted](painted.md) | Thick oil dabs on linen that follow a real 3D set, warm light, cool shadow, ragged edge | Path-traced 3D | Bloodshot (scene kit elsewhere) | Dramatic true stories, disasters, places, great machines |
| [spot-colour](spot-colour.md) | Flat night storybook in black, charcoal and white with one spot colour (orange by default), a small mascot, quote cards and chat screens | SVG | HyperFrames, scene kit | Personal true stories, AI and tech anecdotes, stories told through quotes |

## 3D and cinematic

| Id | Look | Drawn with | Renders in | Best for |
|---|---|---|---|---|
| [dusk-poster](dusk-poster.md) | A dark travel poster in flat inks: a huge ringed sun, something enormous in shadow, one tiny figure in a bright coat, a palette that flips on the turn | three.js | HyperFrames, scene kit and its own files | One person against something huge, loss and return, short true stories with one turn |
| [toy-brick](toy-brick.md) | Glossy toy bricks in tabletop stop motion, macro lens | three.js | HyperFrames, scene kit | How things are built, playful processes |
| [tabletop-miniature](tabletop-miniature.md) | Photographed model set: plaster, enamel letters, polished gold, long lens, soft focus. Slowest to render: 9 to 18 minutes for 20 seconds | Path-traced 3D | Bloodshot | Money, products, objects that land and stack |
| [pixel-diorama](pixel-diorama.md) | Pixel-art sprites stood up in a lit 3D miniature, tilt-shift | three.js | HyperFrames, scene kit | Games, journeys, retro tech |
| [neon-megacity](neon-megacity.md) | Rain-soaked neon city at night, reflections, teal and magenta | three.js | HyperFrames, scene kit | Tech, cities, the future, cyber topics |
| [raymarched-sci-fi](raymarched-sci-fi.md) | One-shader sci-fi world built around the subject: teal shadow, orange light, glowing seams, one take | Shader (SDF) | fframes | A hero object or machine, how-to steps, space and speed |
| [holo-3d](holo-3d.md) | Holographic interfaces, glass and chrome, cyan and magenta light | three.js | HyperFrames, scene kit | AI, tech, data, futures |
| [map-desk](map-desk.md) | Documentary map table: pins, red string, taped photos, desk lamp | three.js | HyperFrames, scene kit | Geography, investigations, history |

## Motion graphics and data

| Id | Look | Drawn with | Renders in | Best for |
|---|---|---|---|---|
| [mono-motion-graphics](mono-motion-graphics.md) | Black, white and one yellow: glowing counters, block figures, app panels | Flat vector layers | Bloodshot (scene kit elsewhere) | Tech claims, numbers, phone-first shorts |
| [flat-type-3d](flat-type-3d.md) | The spoken words as flat poster lettering in black, white and yellow that swings, folds and flies through 3D space and faces you while you read; no captions | three.js | HyperFrames | Lessons, arguments, rules, hooks, watching with the sound off |
| [type-3d](type-3d.md) | The spoken words as solid 3D letters that land on a bright floor and act out what they say; no captions | three.js | HyperFrames (Bloodshot for a richer final) | Lessons, arguments, rules, strong verbs, watching with the sound off |
| [newsroom-chart](newsroom-chart.md) | Print newspaper page that builds itself: serif headline, spare charts, engraved pictures, red pen marks | Canvas | HyperFrames | Numbers with a source, before and after, costs |
| [data-3d](data-3d.md) | 3D data journalism: instanced figures, column maps, bars, node graphs | three.js | HyperFrames, scene kit | Statistics, studies, "the numbers say" |

## Choosing

A style file fixes the look: materials, light, palette, motion and type. The places and characters it names are examples. Set every film in the world of its own topic, and leave out any prop from a style file that the topic does not explain.

- The words are the story (a lesson, a rule, an argument): flat-type-3d, type-3d, mono-motion-graphics.
- Numbers and claims: mono-motion-graphics, newsroom-chart, data-3d, flat-vector-science.
- History and place: woodblock-print, ink-scroll, map-desk, watercolour, cartoon-3d, painted.
- How something works or is made: toy-brick, paper-shadowbox, flat-vector-science, holo-3d.
- Comedy and absurd true stories: ink-toon, cartoon-3d, construction-paper, quirky-absurd, tv-cartoon.
- Mood and spectacle: dusk-poster, neon-megacity, raymarched-sci-fi, painted, painted-anime, pixel-diorama.
- One object or idea made solid: tabletop-miniature, toy-brick.
- Cosy and crafted: cut-paper-collage, paper-shadowbox, watercolour.
- One character, told through quotes or chats: spot-colour, cartoon-3d.

Several styles from different rows make the most useful comparison.

Except spot-colour, dusk-poster, newsroom-chart, ink-toon, painted, tabletop-miniature, flat-type-3d and type-3d, these looks are adapted from the films in AI Samson's Claude Video Prompt Library. spot-colour is drawn from the look of a YouTube Short by the Unprompted channel, and dusk-poster from one by [Domios](https://www.youtube.com/@Domioss) (code, figure and places are our own). ink-toon, painted, tabletop-miniature, flat-type-3d and type-3d are our own. Styles that used an image model there are rebuilt here to be drawn in code.
