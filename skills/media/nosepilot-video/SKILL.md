---
name: nosepilot-video
description: Make animated films in the Nosepilot style, flat vector cut-out figures where one scene turns into the next (a ball becomes a planet, a zoom lands on a ship, a pan ends in a harbour). Draws the characters and places with the nosepilot skill's style, traces them into flat vector parts, animates them in code and renders an MP4. Use when the user asks for a Nosepilot video, film, animation, cartoon or motion piece, wants Nosepilot art or characters to move, wants a dreamlike morphing story in this look, or wants an existing Nosepilot film changed. For still images use nosepilot.
---

# Nosepilot film

A film here is one page of code. Every drawing is a set of flat shapes, so it can be repainted for each scene and enlarged a thousand times without blur. Every frame is worked out from the time alone, so any frame can be checked by itself.

`SKILL` below is this skill's folder. Work in a folder of the user's choice, never inside the skill.

## Prerequisites

- The `nosepilot` skill beside this one (its style text and references are used; set `NOSEPILOT_DIR` if it lives elsewhere).
- The `codex` CLI, signed in, for the drawings. Without it, run `draw_art.py --dry-run`, give the user the prompts for ChatGPT, and save each result as `art/<id>.png`.
- Node 22 or later, Google Chrome (or `CHROME_PATH`), `ffmpeg`.
- Python 3.10 or later with three packages, in an environment of its own: `python3 -m venv .venv && .venv/bin/pip install "vtracer>=1.1" opencv-python-headless numpy`

## Steps

1. **Story.** Turn the request into 4 to 8 beats, about 4 to 6 seconds each (under 15 seconds: 3 to 5 beats of 1.5 to 3 seconds; one unbroken shot is fine). For every pair of beats, write down **what the first one becomes**: the shape, colour or object they share. Read [references/motion.md](references/motion.md) first: it holds the ways to join scenes and the rules for movement. Keep the user's story as told; add at most one small running joke. Done when each change of scene has a named method and no two neighbours use the same one.

2. **List the drawings** in `jobs.json`. A full list of 18 is in [references/ball-planet/jobs.json](references/ball-planet/jobs.json).

   ```json
   [
     {"id": "walrus", "kind": "figure", "subject": "a sleepy walrus sitting, side view facing right, ...", "orientation": "portrait"},
     {"id": "walrus-acts", "kind": "poses", "char": ["art/walrus.png"], "subject": "the attached walrus three times: 1) ...; 2) ...; 3) ..."}
   ]
   ```

   Choose a `kind` for each:

   | kind | Use for |
   |---|---|
   | `figure` | The design of one character. Draw these first |
   | `poses` | 2 to 4 key poses or a run cycle, with `"char": ["art/<figure>.png"]` so it stays the same character. A character on one sheet only needs no `figure` first |
   | `set` | Small different things: clouds, boats, birds |
   | `prop` | One object or vehicle |
   | `backdrop` | A full-frame place |
   | `edit` | A finished picture with one change ("her nose is a quarter of its length"). Poses and positions stay, so `film.js` still fits. `"char"` is the picture to change, then, if it helps, one that shows the new look |
   | `parts` | One figure taken apart at the joints. Rarely needed: the engine can bend a whole drawing |

   In each subject: say which way it faces, put the mood in ("delighted"), name every animal and its body parts ("wings, a comb; no clothes, no hands, no fingers", or it turns into a person), and for throwing or carrying say "no ball drawn" so the object can be animated by itself.

   Give the characters of one film different noses: name a size for each in its subject, from "small upturned" to "fairly big and round", never "enormous". Without a size, `nosepilot` mixes them. Add `"nose": "huge"` only if the user asks for the full caricature. Things have no faces: clouds, boats and buildings stay plain, and none is shaped like a character, unless the user asks (`"faces": true`, also for birds and other animals in a `set`).

   Draw planets, waves, stars, curtains and ground in code.

3. **Draw.** About one minute for a batch. Designs first; look at them; then the rest. Finished images are kept.

   ```bash
   python3 SKILL/scripts/draw_art.py jobs.json --out art --only walrus,chicken
   python3 SKILL/scripts/draw_art.py jobs.json --out art --workers 8
   ```

   Look at every image: right count of poses, no two touching, same character, facing the right way, clean green. Redraw one with `--only <id> --force`. To change one detail of a good drawing, use an `edit` job instead: change the `figure` first, then its pose sheets with the new figure as the second `char`.

4. **Trace.** List the images in `traces.json` (format: [references/ball-planet/traces.json](references/ball-planet/traces.json)); `names` go left to right, top to bottom. Then:

   ```bash
   .venv/bin/python SKILL/scripts/trace_art.py traces.json --out art.js --preview trace.png
   ```

   Look at `trace.png`: every name under the right drawing. Every eye still has its pupil: if not, lower `speck` for that image (default 10). Blotches along an edge mean too many tones: set `tones` to 4 (the default), not 5. The grid on the preview is in each drawing's own pixels, which `bend` and `spot` use.

5. **Build.** Copy `SKILL/starter/film.html`, `SKILL/starter/film.js` and `SKILL/scripts/engine.js` beside `art.js`. Write `film.js` with the functions in [references/engine.md](references/engine.md). Set the palettes at the top, one colour family per place. [references/ball-planet/film.js](references/ball-planet/film.js) is a complete 38-second film to borrow from; it needs its own art, so it does not run as it is.

6. **Check stills.** Do this after every round of changes:

   ```bash
   node SKILL/scripts/render.mjs film.html --every 0.5 --cols 4 --out sheet.jpg
   node SKILL/scripts/render.mjs film.html --stills 4.1,4.17,4.2,4.27 --width 960 --cols 2 --out close.jpg
   ```

   Look at the whole film at 0.5 s steps, then at every change of scene and every throw, landing and burst at 0.07 s steps. The stills come from the page, so they show what the next render will hold. Look for: something that pops in or out; a cut-off edge or gap at the frame edge; the main figure hard to pick out; a figure in front of a cloud or wall of the same tone; a boat on land; feet off the ground.

7. **Render and check the file.**

   ```bash
   node SKILL/scripts/render.mjs film.html --out film.mp4
   .venv/bin/python SKILL/scripts/jumps.py film.mp4
   ```

   Every line that `jumps.py` prints must be a cut, pose swap or wipe you planned. Fix any other, and render again. It finds large jumps only, so it does not replace step 6. Done when that holds and you have looked at stills made after the last change to `film.js`.

Give the user the MP4, and `film.html`, which plays in a browser from the disk with a time slider (space plays, arrow keys step one frame).

The film is silent. If the user wants sound, make it after the picture is agreed.
