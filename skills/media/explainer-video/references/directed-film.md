# A directed film

The default for a new video. In place of a look from the catalogue, the film gets one idea of its own, found in this story and carried by the movement. Two skills beside this one do the directing. This file adds what they leave out for a narrated film: the voice, captions, a renderer, the mix and the flash check.

## Contents

- [Which skill](#which-skill)
- [Brief and voice](#brief-and-voice)
- [Direct it](#direct-it)
- [Draw and render](#draw-and-render)
- [Sound](#sound)
- [Checks](#checks)
- [With motionmaxxing](#with-motionmaxxing)

## Which skill

- **`cinetic-studio`** (default): stories, explainers, launch films, anything with no style named.
- **`motionmaxxing`**: when the user names it, for a promo, brand sting or social ad, and as the second film in a comparison.

Call the Skill tool with the skill's name and follow it for idea, words, motion and review. Both are vendored: never edit their files, and keep notes and verdicts in the film's own folder. If the skill is not installed, say so and offer a named style.

## Brief and voice

Write and fact-check the script and narrate it first (`SKILL.md` steps 4 and 5). Then write the brief to `<project>/BRIEF.md` (`new-scene.mjs` needs `directed/<name>/` to be new or empty): the story in two sentences, who watches and where, aspect ratio, length from `narration.json`, the checked facts with their sources, and the voice's word times. The voice is fixed; the picture is cut to it.

A narrated story is Cinetic Studio's "visual article" route. Its text assumes 60 frames a second, wide, with music and no voice. Use the user's aspect ratio, and compose for it from the first shot.

## Direct it

- Find one idea that only this story could own, and be able to say it in a sentence. In the test film the company had eight servers, so the frame is a rack of eight plates: seven turn and carry the pictures, and the one that never moves turns out to be the server that was missed.
- Write what each plate, colour and object means, and what returns at the end with a new meaning.
- Words on screen take part in the picture. If the film also needs captions (muted feeds), keep them apart from those words, or let the picture's own words carry the lines and add none.
- Try the riskiest passage first as stills, then a small draft, before you build the rest.

## Draw and render

Draw on the scene kit: it has GPU three.js, canvas, SVG, shaders, the word times and the voice, and it renders by frame. Cinetic Studio's own `canvas_movie.py` runs Chrome with the graphics card off, which is too slow for 3D.

```bash
node <skill>/scripts/new-scene.mjs --dir <project>/directed/<name> --narration <project>/narration --aspect 9:16 --fonts "Schibsted Grotesk:500:700" --title "<title>"
```

- Read [kit.md](kit.md) and the "Build" rules in [hyperframes.md](hyperframes.md#build). Leave `captions()` out of `show()` when the film has none.
- Set all type in the browser. Cinetic Studio's `lettering.py` spaced letters wrongly after every space with skia-python 144.1.
- The kit runs at 30 frames a second; `--fps 60` changes it. Fast moves in 3D need motion blur: `three3D(setup, { blur: 16 })` ([kit.md](kit.md#motion-blur)).
- Stills and render use `./hf`, as [hyperframes.md](hyperframes.md#check-and-render) shows.

Cinetic Studio's review tools (`study.py`, `rhythm.py`, `tempo.py`, `review.py`) read a finished or draft MP4, so they work on this one. They need Python 3.12 and a few packages. Make one environment and reuse it for every film:

```bash
V=~/.cache/cinetic-studio/venv
[ -x $V/bin/python ] || { python3.12 -m venv $V && $V/bin/python -m pip install numpy scipy pillow opencv-python-headless; }
$V/bin/python <skill>/../cinetic-studio/scripts/review.py <film> --out <new folder>    # --help lists each tool's options
```

## Sound

Cinetic Studio finds licensed music; [audio.md](audio.md) synthesises it. Its `stage.finish` has no voice track, so mix the music and effects into one file and let the page play it beside the voice:

1. Music about 20 dB under the voice, and 4 to 7 dB lower while a word is spoken. Effects about 6 dB under the voice, each on the frame where the thing lands.
2. Write it as `directed/<name>/assets/bed.wav`, at its final level, and run the `new-scene.mjs` command again so the page plays it. With a synthesised score, `synth.mjs --out` writes that file for you.
3. Render to `out/<name>-raw.mp4` and measure it. The target is -14 LUFS (`I`), with the true peak under -1 dBFS. The gain is -14 minus the measured `I`; at -16.4 LUFS it is 2.4 dB. Do this again after every render:

   ```bash
   ffmpeg -hide_banner -i <project>/out/<name>-raw.mp4 -af ebur128=peak=true -f null - 2>&1 | tail -12
   ffmpeg -i <project>/out/<name>-raw.mp4 -c:v copy -af "volume=2.4dB,aresample=192000,alimiter=limit=0.8:level=false,aresample=48000" -c:a aac -b:a 192k <project>/out/<name>.mp4
   ```

   Measure the result once more, and delete the raw file when the film is approved.
4. Record every outside track and sound in `directed/<name>/CREDITS.md`: artist, licence, URL, the edits made, and the credit line the post must carry.

## Checks

1. The skill's own review of the draft and of the final file.
2. Every on-screen number and name against the brief's facts.
3. The flash check in `SKILL.md` step 8. This is not optional: Cinetic Studio likes fast turns and has no such check, and the first render of the test film flashed across 90% of the frame. To fix a failure, use darker grounds in the fast passage, turn fewer things at once, or slow them.
4. Watch it with the sound off: can you still say the idea?

## With motionmaxxing

The same steps, with these differences:

- It builds with its own runtime and `render.mjs`, so do not use the scene kit. Keep its film in `directed/<name>/`.
- Its voice step expects an ElevenLabs key. Give it `narration.wav` and `words.json` instead, and mix with its `mix.py` or as above.
- Its scripts do not check for flashing, and its final file is very large (192 MB for 44 seconds in the test). Run the flash check, and make a smaller copy for sharing.
- It asks the agent to write the user's verdicts into `taste/`. Write them in the film's folder.
