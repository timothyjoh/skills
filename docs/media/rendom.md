## What it does

`rendom` makes painted 3D films with [RENDOM](https://github.com/domios-dev/rendom), the engine Domios wrote for the dark sunset shorts where one small figure stands in front of something huge. The skill builds the engine on a Windows machine, starts a film from a scene that already works, writes a person who walks, looks and reaches, and renders and checks the clip.

The defining constraint: it runs on Windows with a ray tracing graphics card and nowhere else. The look itself is also a style of `explainer-video`, which runs on a Mac.

## When to reach for it

The agent reaches for it when you name RENDOM or Domios, or ask for a film in that engine on the Windows machine. For the same look on a Mac, or for a narrated film from a script, ask for the Dusk Poster style of [explainer-video](./explainer-video.md): it also has captions, music and stairs.

## Prerequisites

Windows 10 or 11, a graphics card with Vulkan 1.3 ray queries, Node 20 or newer, `git`, Python (`py`) and `ffmpeg`. Setup brings about 5 GB: the engine with its build, Rust, a shader compiler, and Microsoft's C++ compiler in a private folder. No administrator is needed, but you have to agree to Microsoft's Build Tools licence, and the agent asks you first.

The engine looks for a separate graphics card. The skill carries a small patch that also lets it use graphics built into the processor, which is what it was tested on (a Radeon 8060S).

## A person who walks

The engine moves any skeleton you give it but leaves the walking to you, and stiff legs or sliding feet are the first thing a viewer sees. The skill writes the person from a short list: walk nine steps, look up, raise the right hand. Feet are placed first and the body follows, so a foot on the ground stays there to the millimetre. The coat swings with the legs.

## The picture

The starter draws with its own shader, a travel poster in flat inks: four tones for each surface, four bands of sky, a sun with rings, and shadows in plum. The engine's gouache is still there, but its full-quality version averages light over a wide brush, which loses a small figure's shadow.

## Speed

| Quality | A second of film at 1080x1920 on a Radeon 8060S |
|---|---|
| Fast preview | under 1 second |
| Draft, half size | about 15 seconds |
| Final | 65 to 72 seconds |

## Common questions

**Can I use the man with the red scarf, or the stone head?** No. The engine is under the MIT licence; Domios's films and what is in them are not. The skill comes with its own figure and its own ring of stone, and you should draw your own for each film.

**Why does it need a compiler?** The engine is published as source code only, so it has to be built once.

## It's working if

- `doctor` says ready and names your graphics card.
- The agent shows you stills before it renders the final film.
- Feet stay where they land, and the person stops with both feet together.
- You get the MP4's path, its render time and a check with no flashes and no black.
