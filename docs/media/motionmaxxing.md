## What it does

`motionmaxxing` makes or repairs a motion graphic so it does not look made by AI. It looks for an idea only this subject could own, builds a world for it, then animates with timing measured from professional films. It was written by [Tejas Makwana](https://github.com/Tejashmakwana/motionmaxxing) and is vendored here unchanged.

The defining constraint: the skill reviews its own render with scripts and a list of things never to ship. A failed check is fixed, not argued with.

## When to reach for it

The agent reaches for it for launch videos, product promos, brand stings, kinetic type and social ads, and when you ask it to fix or criticise a film you already have. It is our second choice for a new video, after [cinetic-studio](./cinetic-studio.md), and ahead of most named styles. Say "with motionmaxxing" to get it. For a named style, use [explainer-video](./explainer-video.md). For a film led by a single directed idea with music cut to it, compare [cinetic-studio](./cinetic-studio.md).

## Prerequisites

Node, `ffmpeg` and Chrome. An ElevenLabs key is optional, for a generated voice. Its image helper uses the Codex command line. The animation library it bundles, GSAP, is free to use but is not open source.

## What our demo showed

For the Knight Capital story it noticed that `NEW CODE` and `OLD CODE` have eight characters each and end in the same letter. Eight printers each print one letter, so the server that was missed still reads correctly and nobody notices. The storyboard names the ideas it rejected and why.

- **It works on mute without captions**, because the printed words are part of the set. Add captions if your platform needs them.
- **Its checks do not cover flashing.** Our film fails the strict flash check in several places, the worst near 12 seconds at 11 flashes a second. `explainer-video` has the check: `scripts/type-3d.mjs flash <film>`.
- **The final file is large:** 192 MB for 44 seconds. Compress a copy for sharing.

## Common questions

**Whose taste is in `taste/verdicts.md`?** The author's, although the skill calls the verdicts yours. It also tells the agent to add your reactions there. Ask it to keep them in the film's folder, because this copy must stay the same as the original.

## It's working if

- The storyboard says why the idea would not fit another subject.
- You see the check results with the film, including any that did not pass.
- No shot looks like a stock template with your words in it.
