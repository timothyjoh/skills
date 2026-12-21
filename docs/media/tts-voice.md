## What it does

`tts-voice` turns text into speech on your own machine, free and offline, and can clone a voice from a short reference recording. Under the hood it runs ResembleAI's Chatterbox model from a local install. A voice is nothing more than a WAV file in a folder: add `alice.wav` and `--voice alice` exists.

It also keeps a **voice library**: one folder of reference recordings from any source (Inworld voices, other TTS engines, your own recordings), one WAV per voice per emotion, each voice with a small card saying its language, gender, tags and where it came from. `voice_library.py list` searches it, `add` imports a recording, and `--voice Luna --emotion sad` clones from the right file. A voice you found or paid for once is there for every later project.

## When to reach for it

Type `/tts-voice`, or the agent reaches for it when you want narration audio, a character voice, or text read aloud. [storytime](./storytime.md) and [browser-tour](./browser-tour.md) both use it, and the baseline build in [video-lineup](./video-lineup.md) narrates with it.

## Prerequisites

A Python 3.11 venv holding `chatterbox-tts`, found at `$CHATTERBOX_REPO/.venv` (or named directly with `CHATTERBOX_PYTHON`), and the voice library at `~/.config/voice-kit` (`VOICE_LIBRARY` moves it; `CHATTERBOX_VOICES_DIR` still names a flat folder of WAVs, by default `~/wrk/tts-voice-samples/_supercuts`). The skill brings its own runner script, so no separate adapter is needed. Reference voices are not shipped; `--voice default` works with none present, and `--ref` takes an ad-hoc WAV. `ffmpeg` for mp3 output. The first uncached run downloads a few gigabytes of model weights. The skill checks the Python environment before synthesis and includes setup commands.

## Common questions

**It errors with `'NoneType' object is not callable` on the watermarker.**
The watermarking dependency needs `pkg_resources`, which setuptools 81 and later dropped. Run `pip install "setuptools<81"` inside the venv.

**Why is it slow?**
It uses the GPU when the machine has one set up: Apple Silicon by itself, an NVIDIA GPU or an AMD GPU under ROCm once a second venv, `.venv-cuda`, holds Chatterbox on a GPU build of PyTorch (the skill has the setup commands). With no GPU, or one that fails, it runs on the CPU, which is several times slower. Keep each call to a few sentences, and render many lines in one batch so the model loads once. On a Radeon 8060S it rendered nearly 3 times faster than the same machine's CPU.

**How do I make a line sound more excited or sadder?**
Mostly with the reference: a reference recorded in an excited mood makes every line excited. `--exaggeration` (0.25 to 2.0, default 0.5) then adds energy on top; pair 0.7 or more with `--cfg 0.3`. `--seed` makes a take repeatable.

**How do I add a voice I recorded, or one from another TTS engine?**
`python3 scripts/voice_library.py add take.wav --source recorded --voice Grandpa --origin "..."`. It converts the file to mono 24 kHz and writes the card. Add a recording made in a mood with `--emotion sad` and so on. Say in `--origin` where the voice came from, and for a real person that they agreed.

**How do I hear what is in the library?**
`python3 scripts/voice_library.py page` writes `voices.html` at the library root. Open it as a file: every voice and language has a row and every mood a player, grouped by the projects that use the voice, with a filter box.

**Where do a voice's recordings in another language go?**
In a subfolder named by the language, such as `inworld/Hina/ja/`. `list` shows it as its own row, and `voice_library.py path Hina --lang ja` finds it. Chatterbox speaks English only, so these are kept for other tools and retakes.

**Why does `--voice Luna` say it is ambiguous?**
Two sources have a voice with that name. Name the source: `--voice inworld/Luna`.

**Short lines like "Wait." or "Get down!" came out as nonsense. Why?**
Chatterbox garbles a line of a few words said on its own; in a test, one-word lines were heard right only about a third of the time. So a line of four words or fewer is said at the end of a carrier sentence ("There was only one thing left to say. Wait.") and cut out at the pause, which came back clean in 173 of 176 tries. It is on by default; `--short raw` turns it off. Such a line takes about twice as long to render.

**How do I voice a whole script quickly?**
Use `--batch` with a file of lines. The model loads once instead of once per line, finished lines are skipped on a rerun, and each line can have its own reference and settings.

## It's working if

- `--list-voices` lists `default`, then every library voice as `source/voice` with its emotions.
- `--voice NAME --emotion E` clones from that voice's file for that mood, or fails naming the emotions it has.
- `voice_library.py add` writes a mono 24 kHz WAV and a `voice.json` that `list --long` shows.
- `voice_library.py page` writes `voices.html`, and every reference in `list` has a player on it.

## Check the result

The agent checks the output file and audio duration. When playback is available, it checks that the final requested sentence is present. Truncated text is split into shorter calls; a missing dependency is corrected before retrying. Unverified playback is stated in the result.

## It's working if

- `--list-voices` shows `default` plus one entry per WAV in your voices folder.
- A `--voice default` run produces audio with no reference WAV present.
- A missing venv or WAV fails with the path it looked for, not a stack trace.
