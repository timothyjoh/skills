## What it does

`cinetic-studio` directs and builds short films from a brief: launch films, product ads, kinetic type and narrated visual stories. It comes with local tools for lettering, effects, music cutting, sound and review. It was written by [Leon Lin](https://github.com/Leonxlnx/cinetic) and is vendored here unchanged.

The defining constraint: one idea carries the whole film, and it lives in the movement. The film has to make its point with the sound off, and the music is chosen before the cut is locked.

## When to reach for it

It is the default for a new video. Ask for "a video about X" without naming a style and [explainer-video](./explainer-video.md) writes the script, records the voice and then directs the film with this skill.

The agent also reaches for it directly when you ask for a launch film, a motion graphic, kinetic type or a visual story and want a design made for that subject. For a style you can pick from a list, name one and use [explainer-video](./explainer-video.md). For a second opinion on whether a film looks machine-made, use [motionmaxxing](./motionmaxxing.md).

## Prerequisites

Python 3.12 with NumPy, SciPy, skia-python, uharfbuzz, OpenCV, Pillow and Playwright, plus `ffmpeg` and Chrome. The skill's files do not use Blender.

## What our demo showed

We gave it the opening of the Knight Capital story. It built a rack of eight plates: seven turn and carry the pictures, and one orange plate never turns, carries the words and is finally shown to be the server nobody updated. It was the most original idea of the set.

- **It was slow with its own renderer.** At 60 frames a second in three.js, 44 seconds of vertical film took about 20 minutes. Through `explainer-video` it now draws on a kit that uses the graphics card.
- **Check for flashing yourself.** The skill likes fast turns and has no flash check. Our first render flashed across 90% of the frame, and the version we kept still fails the strict check in several places. `explainer-video` runs that check on every film.
- **Mix narration outside it.** Its finishing step has no voice track, so the voice, music and effects go in as one mixed file.
- **Set type in Chrome.** With skia-python 144.1, `lettering.py` spaces letters wrongly after every space.

## Common questions

**Can I publish a film that uses the music it finds?** Read the licence it records. Our demo used a Creative Commons track that needs a credit line wherever the film is posted.

**Why is the older `cinetic` skill not here?** The author recommends Cinetic Studio for new films, and the older one is built on Remotion, which needs a paid licence at larger companies.

## It's working if

- You can say the film's one idea in a sentence after watching it on mute.
- Something from early in the film returns later with a new meaning.
- You get the MP4, its source, and a list of outside music and sounds with their licences.
