---
name: bloodshot
description: >-
  Make a video with Bloodshot, Anomaly's path-traced motion graphics engine, where a film is a
  program in the Blood language and every frame is drawn on the GPU with real light, lens and
  motion blur. Installs the engine at a pinned commit, starts a film in one of four ready looks
  (Ink and Toon comic print, Painted oil on linen, Tabletop miniature, Mono motion graphics) or
  plain, sets 3D letters and word-synced captions, mixes sound, renders the MP4 and runs the
  flash, motion and sound checks. Use when the user names Bloodshot, Blood or anomalyco, asks for
  a path-traced or ray-traced video, a miniature or tabletop 3D film, a comic-print or painted 3D
  film made in code, wants an existing Bloodshot film changed, or when explainer-video hands over
  a Bloodshot build. macOS on Apple silicon. For a narrated explainer from a topic or script, start with explainer-video.
metadata:
  origin:
    author: Anomaly (the Bloodshot engine, MIT). This skill, its kit and its looks are our own.
    url: https://github.com/anomalyco/bloodshot
---

# Bloodshot

[Bloodshot](https://github.com/anomalyco/bloodshot) turns a program into a film. The program is a
`draw(t)`: given a time, it says what is on the frame, and nothing carries over from the frame
before. This skill keeps your film in a folder of its own, gives it a kit of tested parts and
four finished looks, and checks the result.

Everything goes through one tool, written `F` below:

```bash
F() { node "<this skill's folder>/scripts/film.mjs" "$@"; }
```

## Prerequisites

- An Apple silicon Mac with macOS 15 or later, Xcode's command line tools, Node 20+, `git`, `ffmpeg` and `ffprobe`. The engine has a Windows and a Linux backend that this skill has not been tried on: say so before you start there.
- The engine. `F doctor` finds it in `$BLOODSHOT_HOME`, `~/wrk/bloodshot` or `~/.local/share/bloodshot`. If it reports `"engine": null`, tell the user that setup downloads the engine and its compiler (about 500 MB), then run `F setup`. A clone that already exists is never moved to another commit.
- `"same_commit": false` means the clone differs from the commit the kit was tested on. Go on, and suspect that first if the kit does not compile.

## 1. Start the film

```bash
F new <folder> --look ink-toon --size 1080x1920 --fps 30
```

Keep `<folder>` outside any repository that must not hold media. The film gets a working
four-second starter: render it once before you change it (`F render <folder>`), so you know the
machine works. The real film writes over it at `out/<name>.mp4`.

| Look | The picture | Good for | Speed |
|---|---|---|---|
| `ink-toon` | A printed comic: brush contours, halftone dots, hatching, a ruled paper panel | Characters, slapstick, true stories with a bite | 7 to 12 frames a second |
| `painted` | Thick oil dabs on linen that travel with the set | Dramatic true stories, places, warm or stormy light | 5 to 13 |
| `tabletop` | Plaster, enamel and gold miniatures under a long lens | Money, products, objects that land and stack | 0.6 to 0.8, or 1.1 at half the rays |
| `mono` | Flat white and one glowing accent on black | Claims with numbers, software, diagrams | 110 to 240 |
| `plain` | The bare engine with one light | A look of your own | about 4 |

Speeds are for 1080x1920 on an M5 Pro. Read the chosen look's section in
[references/looks.md](references/looks.md) before you write a shot: each has rules that the
picture depends on.

## 2. Plan before code

1. Fix the length, the shape of the frame and the one thing to remember. Ask only for what is missing and matters.
2. If there is a voice, make it first. Its word times set every cut and every landing.
3. List the shots: for each, the one visible event, the word or second it lands on, and what the camera does.
4. Something new must happen every two to three seconds. A shot where a thing appears and then rests is a slide.
5. Frame 0 is the thumbnail: full, already moving, no fade up from black.

For an upright phone film keep the action inside x 60-880, y 270-1080 of 1080x1920 and captions at y 1100-1250: the app's buttons and text cover the rest.

## 3. Bring in the media

```bash
F sound <folder> --from voice.wav                          # media/narration.wav, 48 kHz, levelled, faded at the end
F sound <folder> --from music.wav --name music.wav --lufs -20
node <skill>/scripts/captions.mjs --captions captions.json --film <folder> --cuts 3.3,6.1
node <skill>/scripts/letters.mjs --font Anton-Regular.ttf --film <folder> --chars "FAILED TWICE"
```

- `captions.json` is the file `narrate` writes: `[{ start, end, tokens: [{ text, start, end }] }]`. Pass every cut in the film to `--cuts`, so no caption runs over one.
- `letters.mjs` turns a `.ttf` into outlines for solid 3D letters: `lettering("FAILED", 0.9, 0.3, 0.02)`. List every character the film uses; `missing` in its answer must be empty.
- With no `narrate`, write `captions.json` by hand: times in seconds from the start of the film, one page per phrase, one token per word. For a film with no captions, leave this step out.
- No font comes with the skill. Google Fonts allow this use; download one with `curl -L -o media/Anton-Regular.ttf https://github.com/google/fonts/raw/main/ofl/anton/Anton-Regular.ttf`. The looks use `poppins/Poppins-Bold.ttf`, `alfaslabone/AlfaSlabOne-Regular.ttf` and `caveatbrush/CaveatBrush-Regular.ttf` from the same folder. Until you set one, captions are in the engine's own face.
- Paths in a film are relative to its folder: `media/...`.

## 4. Write the shots

Edit `main.blood` only. `kit.blood`, `captions.blood`, `sound.blood` and `look.blood` are shared
parts; `words.blood` and `glyphs.blood` are written by the tools. Read
[references/writing.md](references/writing.md) first: it has the kit's calls, the Blood rules that
trip everybody, and the engine's traps with their fixes.

When the kit is not enough, the engine's own guide is in the clone, at
`<engine>/skills/bloodshot/references/`:

| You need | Read |
|---|---|
| A shape the kit lacks: swept, revolved, cut, displaced | `geometry.md` |
| Skin, cloth, glass, liquid, brushed metal | `materials.md`, `liquid.md` |
| Different light, night, a window, bounce | `lighting.md` |
| A move that reveals, focus pulls, handheld | `camera.md`, `direction.md` |
| A character that acts | `acting.md` |
| Cloth, crowds, falling piles, sparks | `simulation.md` |
| Footage, tracking, titles over a shot | `footage.md` |
| Charts, morphing shapes, type effects | `graphics.md` |
| Built sounds, a composed score | `sound.md` |
| Less grain, faster frames | `rendering.md`, `grade.md` |

## 5. Look, then render

```bash
F still <folder> --at 0,1.2,2.4,3.6     # full-size frames in out/stills, as the film will show them
F lint <folder>                         # captions, layout, motion and sound, in seconds, without rendering
F render <folder>                       # out/<name>.mp4 and its speed; -o file.mp4 puts it elsewhere
F check <folder> [file.mp4]             # lint again, then flashes, sound and length on the finished file
```

Work with stills: one build and six frames take a few seconds. **Open every still and look at
it.** For each, check that the frame's one event is readable at phone size, that nothing important
sits under a caption or outside the safe area, and that no prop floats, sinks or cuts through
another. `lint` cannot see 3D: only your eyes find a prop behind a caption. Then look at the frames
just before and after each landing. A still is named after its frame number, the one on screen at the time you asked for.

One render at a time: two films share one GPU.

`check` passes when `"ok": true`:

- **`flashes`** must be empty. These are the two areas in WCAG 2.3.1 (the whole frame and a tenth of it), and a film that fails is unsafe to publish. Slow the thing in the reported box or lower its contrast. Repeating motion faster than about 1.3 cycles a second is the usual cause.
- **`small_patches`** are the engine's own stricter extra. They do not fail the film unless you pass `--strict`; look at each box and calm it if it flickers.
- **`hiss_or_bell_at`** lists seconds where quiet high sound jumps in level. The engine cannot tell a ringing bell from hiss. If a chime or bell rings there, it is fine; if not, look for a noisy recording that starts or stops. It fails the film only with `--strict`.
- **`lint.findings`** and **`sound_failed`**: [what each rule means](references/writing.md#what-the-checks-mean).

Fix, render and check again until it passes. Never pass `--no-verify` to get a film out.

## 6. Deliver

Report the MP4's absolute path, its length and size, the look, the render speed and the check's
result, including any small patches you left. Then run `F clean <folder>`: it deletes the
binary and the stills, which one command makes again. The film's source and `media/` stay.
