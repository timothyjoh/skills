# The fframes engine

Use this route for the styles whose catalogue row says fframes, and for any style when the user names fframes or Rust. [fframes](https://github.com/dmtrKovalenko/fframes) renders video from Rust: every frame is an SVG tree, with a live preview window, frame and contact-sheet checks from the command line, and an audio mixer. The script, shot list, styles and narration are the same as on the Remotion route; only the build, the stills and the render change.

The **fframes-video** skill beside this one is the guide for the build. Call the Skill tool with `fframes-video` before step 6 and follow its rules (plan the motion first, no slop, keep every creative edit inside the crate, no FFmpeg or custom scripts to compose the video). Where it and this file disagree about the build, follow fframes-video.

## What changes, step by step

| Step | Remotion route | fframes route |
|---|---|---|
| 1. Pick styles | as written | as written; each style is its own crate |
| 2. Check tools | Node, npm, ffmpeg | add Rust (`rustup`) and the system libraries in fframes-video's "Install" section; Node is still needed for narrate |
| 3. Scaffold | `new-project.mjs` | `cargo fframes new` per style (below); no Remotion project |
| 4. Script | as written | as written |
| 5. Narrate | `tools/narrate.mjs` | narrate directly, then `fframes-media.mjs` (below) |
| 6. Build | `Scene.tsx` per style | the crate's Rust, per fframes-video |
| 7. Stills | `tools/render.mjs --stills` | `F strip` and `F frame` at beat times |
| 8. Render | `tools/render.mjs` | `F render -o <project>/out/<id>.mp4` |
| 10. Free the space | delete `node_modules` | delete each crate's `target/` |

## Layout

The project layout is the shared one in `SKILL.md` step 3. The parts this route uses:

```
<project>/
  script.json  shots.md  sources (as step 4 writes them)
  narration/              narrate's output: narration.wav, words.json, beats.json, captions.json
                          (.cache/narration/ instead when the project also has a Remotion style)
  fframes/<id>/           one fframes crate per style (its media/ holds the voice and captions)
  out/<id>.mp4
```

## Scaffold

```bash
cargo install --locked cargo-fframes
cargo fframes new <id> --dir <project>/fframes/<id> --format portrait --fps 30 --title "<title>" --yes
```

The crate name is the style id (lowercase letters, digits, `-` and `_`); `--dir` puts the crate inside the project.

`cargo-fframes` 1.5.0 does not compile on Rust 1.97 (`map_or_default` is unstable there); it builds on 1.100. If `cargo install` fails with E0658, run `rustup update stable` and install again.

Then, before the first build:

- Add `"captions"` to the `fframes` features in the crate's `Cargo.toml`; the `Captions` component is behind it.
- Put the style's fonts in `media/` (the template ships only DM Sans). Google Fonts files come from `https://raw.githubusercontent.com/google/fonts/main/ofl/<family>/<File>.ttf`, for example `ofl/poppins/Poppins-ExtraBold.ttf`. Refer to them by family name and numeric weight (`font-family="Poppins" font-weight="800"`).

Map the aspect ratio to `--format`: 9:16 is `portrait`, 16:9 is `landscape`, 1:1 is `square`. Other ratios (4:5, 21:9): scaffold the nearest format, then set `WIDTH` and `HEIGHT` on the `Video` impl (keep the short side 1080 px). The `multi-scene` template accepts only `landscape` and `uhd`; on other formats, start from `single-scene` and add scenes in code. Start `cargo build --release` in each crate straight away: with the crates already downloaded, a clean release build took 25 to 31 seconds on an M5 Pro, and the first build on a machine also downloads the crates. Each `target/` grows to about 2 GB.

## Narrate

```bash
node <skill>/../narrate/scripts/narrate.mjs --script <project>/script.json --out <project>/narration
node <skill>/scripts/fframes-media.mjs --narration <project>/narration --media <project>/fframes/<id>/media
```

Add `--silent` to the narrate call for a film with no voice. `EXPLAINER_NARRATE` overrides the path to `narrate.mjs`, as on the Remotion route. Run `fframes-media.mjs` once per crate.

`fframes-media.mjs` copies the voice and writes `narration.captions.json` in fframes's caption format. Do not copy narrate's `captions.json` into `media/` yourself: fframes reads any file named `captions.json` as a caption track and refuses it, because narrate's pages use `tokens` and have no `cues`.

## Build

- Read `styles/<id>.md` for the look, palette, motion, sound and its "Check the stills" list. Its links into [techniques.md](techniques.md) describe Remotion and React code: keep the idea and rebuild it with fframes's parts (`svgr!` SVG, `timeline!` and springs, `fframes::Shader` for SkSL or Shadertoy GLSL on the Skia backend, `fframes::three_d` for 3D). For a 3D style, add `"3d"` and `"wgpu"` to the `fframes` features and draw repeated parts as instances, one set per part type. For stop motion, round the time down to the exposure clock (12 a second) before anything reads it. A raymarched scene works as one full-screen SkSL shader, with the animated values (camera, moving parts, glow) computed in Rust from the word times and passed in as uniforms; it was the slowest of four films to render (18 seconds for 20 seconds of film, against 1 to 3 seconds). If fframes cannot draw part of the look, say so to the user before you build, as fframes-video requires.
- Read `<project>/narration/beats.json` and `words.json`, and write the beat starts and the times of the key words from `shots.md` as named Rust constants (`const DOUBLED: f64 = 4.82; // "doubled", beat 3`). Write them by hand: fframes-video does not allow generated data tables.
- Captions: one `Captions` component on the video, reading `narration.captions.json` ([captions.md](../../fframes-video/references/captions.md) in fframes-video). On a tall frame they live in the bottom quarter, and nothing that matters goes under them.
- Voice: `AudioTrack::new("narration.wav", Second(0.)..Eof).voice()`.
- Music and effects: write the score as [audio.md](audio.md) describes and make one finished track:

  ```bash
  node <skill>/template/tools/synth.mjs --narration <project>/narration --score <project>/scores/<id>.json --out <project>/fframes/<id>/media/bed.wav
  ```

  Play it beside the voice with `AudioTrack::new("bed.wav", Second(0.)..Eof).gain_db(-3.)` and no `duck_under_voice()`: it is already at its level and quieter while a word is spoken. The 3 dB is measured: fframes 1.5.0 plays a stereo file from the embedded `media/` folder that much louder than the file. For music the user supplies, use the audio map with `duck_under_voice()`.

## Check and render

Use the fframes CLI in each crate (`F() { cargo run --release -- "$@"; }`):

```bash
F inspect
F strip all -n 12
F frame <beat times>
F render -o <project>/out/<id>.mp4
```

Check the stills against the same list as step 7: the style file's "Check the stills", the event of each beat, and legibility. Offer `F preview --json` for the first cut, as fframes-video says, when the user is at the machine. Verify the render with `ffprobe`: its duration matches the narration's `seconds` and it has an audio stream.

With several styles, make the side-by-side comparison with `compare.mjs`, as `SKILL.md` step 8 shows.

## Free the space

Delete each crate's `target/` as soon as its film is rendered and checked, without asking: run `cargo clean` inside the crate. It holds only build output, grows to about 2 GB, and comes back with the next build (25 to 31 seconds on an M5 Pro). With several styles, clean each crate when its film is done, before you start the next. Keep `src/`, `media/`, `Cargo.toml`, `Cargo.lock` and `out/`. Say in the report how much space came back.
