---
name: tts-voice
description: Local text-to-speech with zero-shot voice cloning from a reference WAV, or the model's default voice. Free, fully offline, no API key (ResembleAI Chatterbox under the hood). Keeps a voice library that catalogs reference recordings from any source (Inworld, other TTS engines, the user's own recordings) per voice and emotion, searchable by language, gender, tags and mood. Use when the user wants speech from text, a character or cloned voice, narration audio, or offline TTS, or wants to add, find, list or catalog voice samples or reference recordings.
metadata:
  hermes:
    tags: [tts, audio, voice, local, voice-cloning]
    related_skills: [storytime, browser-tour]
---

# TTS Voice (local, Chatterbox)

Text in, MP3 or WAV out, on your own machine. A **voice** is a reference WAV in the [voice library](#the-voice-library): `--voice Luna --emotion sad` clones Luna from her sad reference. A flat `alice.wav` in the voices folder still works as `--voice alice`. `--voice default` uses the model's built-in voice and needs no reference at all.

## Setup

| What | Default | Override |
|---|---|---|
| A folder with a Python 3.11 venv in `.venv` holding the `chatterbox-tts` pip package (the package needs an older Python than a current default) | `~/wrk/opc/resemble-ai-chatterbox` | `CHATTERBOX_REPO`, or `CHATTERBOX_PYTHON` for the venv's Python itself |
| Optional, for `--cuda`: a second venv in `.venv-cuda` holding `chatterbox-tts` on a GPU build of PyTorch (see [GPU setup](#gpu-setup-for---cuda)) | `~/wrk/opc/resemble-ai-chatterbox/.venv-cuda` | `CHATTERBOX_CUDA_PYTHON` for that venv's Python |
| The voice library: `<source>/<voice>/<emotion>.wav` plus a `voice.json` card per voice | `~/.config/voice-kit` | `VOICE_LIBRARY` |
| A flat folder of reference WAVs, one per voice (`NAME.wav`, or `NAME-supercut.wav`), checked first for a plain `--voice NAME` | `~/wrk/tts-voice-samples/_supercuts` | `CHATTERBOX_VOICES_DIR` |

Reference WAVs are not shipped with this skill. A 10 to 30 second clean recording of one speaker is enough. `scripts/voice_library.py` (the catalog) needs `python3` only; its `add` needs `ffmpeg`. `ffmpeg` is needed for mp3 output; `ffprobe` checks duration for either output format. Both are supplied by the ffmpeg package.

Before synthesis, resolve `scripts/tts-voice.sh` from this skill folder. It runs `scripts/chatterbox-run.py` with the venv's Python, so the venv is all it needs. Check that `$CHATTERBOX_REPO/.venv/bin/python` (or `$CHATTERBOX_PYTHON`) is executable, using the default path when the variable is unset. If it is missing, report the exact path.

For a folder without the environment, create a Python 3.11 venv there (`python3.11 -m venv "$CHATTERBOX_REPO/.venv"`), then install `chatterbox-tts` with that venv's Python (`"$CHATTERBOX_REPO/.venv/bin/python" -m pip install chatterbox-tts). Set `CHATTERBOX_REPO` to the chosen absolute path first. Check `ffmpeg -version` for MP3 output; on macOS, `brew install ffmpeg python@3.11` supplies the system tools when missing. Reuse a working environment rather than reinstalling it.

### GPU setup for `--cuda`

`--cuda` renders on an NVIDIA GPU, or on an AMD GPU through a ROCm build of PyTorch, which reports itself as `cuda`. It runs with `CHATTERBOX_CUDA_PYTHON`, or with `$CHATTERBOX_REPO/.venv-cuda` when that exists, or else with the main venv. Keep the GPU build in its own venv and leave `.venv` alone: AMD's ROCm build ran over 100 times slower than real time on CPU, so `--cpu` must stay on the stock build.

`chatterbox-tts` pins `torch==2.6.0`. Install the GPU build first, then install Chatterbox with an override that keeps it. This example is the one tested, on Windows with a Radeon 8060S (`gfx1151`); pick the `device-` extra for your GPU family, and for NVIDIA use a CUDA index and version instead:

```bash
cd "$CHATTERBOX_REPO"
uv venv --python 3.12 .venv-cuda
PY=.venv-cuda/Scripts/python.exe        # .venv-cuda/bin/python on Linux
uv pip install --python $PY --index-url https://stable.repo.amd.com/rocm/whl-next/ \
  "torch[device-gfx1151]==2.13.0+rocm10.0.0" "torchaudio==2.11.0.2+rocm10.0.0"
printf 'torch==2.13.0+rocm10.0.0\ntorchaudio==2.11.0.2+rocm10.0.0\n' > torch-overrides.txt
uv pip install --python $PY "chatterbox-tts==0.1.7" "setuptools>=77.0.3,<81" --override torch-overrides.txt
$PY -c "import torch; print(torch.__version__, torch.cuda.is_available())"   # must print True
```

Ask before running it: it downloads several GB. Once `.venv-cuda` exists, the default device (`--auto`) uses it.

## Quick start

```bash
scripts/tts-voice.sh --list-voices                     # default + the whole voice library
scripts/tts-voice.sh "Hello"                           # mp3, default voice, GPU where one is set up
scripts/tts-voice.sh "Hello" --voice glados            # clone from glados.wav
scripts/tts-voice.sh "No!" --voice inworld/Luna --emotion sad   # a library voice in a mood
scripts/tts-voice.sh "Hello" --ref /path/ref.wav       # ad-hoc cloning
scripts/tts-voice.sh "Hello" --format wav              # wav only
scripts/tts-voice.sh "Hello" --cpu                     # force the CPU
scripts/tts-voice.sh "Hello" --mps                     # Apple Silicon GPU
scripts/tts-voice.sh "Hello" --cuda                    # NVIDIA GPU, or AMD GPU under ROCm
scripts/tts-voice.sh "Hello" -o /tmp/out.mp3           # explicit output path
scripts/tts-voice.sh "Oh, Theo!" --ref happy.wav --exaggeration 0.7 --cfg 0.3 --seed 7
scripts/tts-voice.sh --batch jobs.jsonl                # many lines, one model load
```

## The voice library

One folder of reference recordings from every source, so a voice found or paid for once is reused everywhere. Each voice lives at `<source>/<voice>/`, with one WAV per emotion and a `voice.json` card (language, gender, tags, description, origin, and how each file was made). Read [references/voice-library.md](references/voice-library.md) before writing a card by hand or teaching another engine to fill the library.

```bash
python3 scripts/voice_library.py list                              # every voice and its emotions
python3 scripts/voice_library.py list --lang en --gender female --tag calm --long
python3 scripts/voice_library.py list --emotion sad                # voices that already have a sad reference
python3 scripts/voice_library.py path Luna --emotion sad           # the WAV to pass as --ref
python3 scripts/voice_library.py add take3.wav --source recorded --voice Grandpa \
  --emotion warm --trim 12 --gender male --tag gravelly --origin "Tim's recording of his dad, with consent"
python3 scripts/voice_library.py page                              # write <library>/voices.html to listen to every mood
```

`page` writes a listening page at the library root: one row per voice and language folder, one player per mood, grouped by the projects in each card's `used_in` list, with a filter box. Open it as a file (no server). Rewrite it after adding or making references, and offer it whenever the user has to judge by ear whether a mood came through.

`--voice NAME` and `path NAME` match the voice name in any source, case-insensitive; name the source (`inworld/Luna`) when two sources have the same name. A missing emotion is an error that lists the emotions the voice has, rather than a silent fall back to another mood.

A voice's references in another language sit in a subfolder named by the language (`inworld/Hina/ja/`), with their own card, and list as their own row (`inworld/Hina/ja`). A name without a language resolves to the voice folder itself, as always; `path Hina --lang ja` or `path inworld/Hina/ja` picks the subfolder, and `add --lang ja` files a recording there. The local Chatterbox model is English only, so other-language references are for other tools and retakes, not for `tts-voice.sh`.

How voices get in:

- **Inworld voices**: the `inworld-tts` skill makes them on first use (`inworld-tts.sh --reference Luna --emotion sad`), steered into each mood, and fills the card from its catalog. Never pre-make a whole catalog.
- **Anything else** (another TTS engine's output, a recording, a clip from a supercut): `add` converts it to mono 24 kHz, trims if asked, and writes the card. Pick a lower-case `--source` that says where it came from (`recorded`, `elevenlabs`, `qwen`). For a mood, add a recording made in that mood as that `--emotion`; the same speaker reading the same neutral script in each mood clones best.
- **The flat folder** (`CHATTERBOX_VOICES_DIR`, by default `~/wrk/tts-voice-samples/_supercuts`): `--list-voices` lists it and a plain `--voice NAME` finds it, as neutral-only voices with no card. `add` one into the library to give it a card, make it searchable and add moods. A flat folder of WAVs placed inside the library is cataloged the same way.

The library sits in `~/.config/voice-kit/` on every machine, so each machine builds its own from first use; copy the folder between machines to share what was already made or paid for.

Set `--origin` on every voice: where it came from and, for a real person, that they agreed to be cloned. Ask the user before adding a real person's voice when that is unclear.

## Delivery settings

| Flag | Default | What it does |
|---|---|---|
| `--exaggeration` | 0.5 | Energy, 0.25 to 2.0. Higher is livelier and faster; it adds energy, not a particular feeling, so the reference sets the mood. |
| `--cfg` | 0.5 | How closely pacing follows the reference. Use 0.3 with exaggeration 0.7 or more, so the faster delivery stays natural. |
| `--temperature` | 0.8 | Variation between takes. |
| `--seed` | none | Set one to make a take repeatable; change it to get a different take of the same line. |

The reference recording sets the mood more than any setting: an excited reference makes every line excited, a sad one slows every line. For one voice with several moods, record one reference per mood (the same voice reading the same neutral script in each mood) and pick the reference per line. The voice library keeps such references per voice and emotion; `--voice NAME --emotion E` picks one.

## Short lines

Chatterbox garbles a line of a few words said on its own. In a test with two voices, said alone, one-word lines were heard right in about a third of takes ("Hey!" came back as "Go on holiday!"), two-word lines in about half, and three- or four-word lines in three of four, often with a stray syllable in front. So a line of four words or fewer is said at the end of a carrier sentence, "There was only one thing left to say. Hey!", and cut out at the longest pause; 173 of 176 such cuts came back clean, commas and angry beats included. `scripts/short_lines.py` holds the rule and the numbers.

This is on by default (`--short auto`). `--short carrier` uses the carrier for any line, `--short raw` turns it off. A carried line takes about twice as long to render. When three takes give no pause to cut at, the job fails with an error starting `short line:`, so the caller can render it another way: `storytime` sends it to the character's Inworld voice. Lines of five or six words said alone still lose a word now and then (21 of 24 heard right), so check them with a transcript.

## Batch

`--batch FILE` renders many lines with the model loaded once (a load takes 10 to 30 seconds; each short line then takes a few seconds on `--mps`). The file is a JSON array or JSON Lines; `-` reads stdin:

```json
{"text": "I counted the coins three times.", "out": "/abs/L0030.wav", "ref": "/abs/rosa-sad.wav", "exaggeration": 0.5, "cfg_weight": 0.5, "temperature": 0.8, "seed": 7}
```

Only `text` and `out` are required; `short` (`auto`, `carrier` or `raw`) overrides `--short` for one job; `out` ending in `.mp3` is converted with ffmpeg. A job whose `out` already exists is skipped, so rerunning an interrupted batch picks up where it stopped; `--force` renders everything again. It prints one JSON line per job (`out`, `status` of `done`, `skipped` or `error`, `audio_s`, `render_s`, and `"carrier": true` for a line cut from a carrier), keeps going past a failed job, and exits non-zero if any failed. Bad input (a missing `ref`, no `text`) stops it before the model loads.

The script prints the output path on success. Confirm the file exists, has a positive duration with `ffprobe`, and, when playback is available, contains the final requested sentence. For a truncated clip, split the text into shorter calls and recheck each output. For a setup failure, correct the named dependency before retrying. After two unsuccessful repairs, report the error and preserve the input. State when playback could not be checked.

## Notes

- The first generation downloads model weights from Hugging Face if they are not cached (a few GB), so expect a longer first run.
- The default device is `--auto`: `--cuda` where the [GPU setup](#gpu-setup-for---cuda) exists, `--mps` on Apple Silicon, `--cpu` otherwise. Under `--auto`, a GPU that cannot load the model or fails its first clip hands the whole run to the CPU and says so on stderr, so the run still finishes, only slower. `CHATTERBOX_DEVICE=cpu` (or `mps`, `cuda`) changes the default for a machine.
- A device named outright never falls back: `--cuda` with no GPU in sight is an error. `--mps` is faster than CPU once weights are cached, at the cost of higher memory pressure; `--cpu` always works.
- `--cuda` needs the [GPU setup](#gpu-setup-for---cuda). On a Radeon 8060S a batch rendered nearly 3 times faster than on that machine's CPU: 2.2 seconds of work per second of speech against 6.2. The first clip of a run takes 10 to 15 seconds longer than the rest, so batch lines rather than calling once per line. The decoder runs in half precision there; `CHATTERBOX_FLOW_FP32=1` puts it back to full precision if a clip ever sounds wrong.
- Keep each call to a few sentences. Long inputs are slow and more likely to be cut off; split and stitch instead (see `storytime`).
- No fallback is wired up: a missing venv or reference WAV fails with the path it looked for, rather than silently degrading.
- Chatterbox reads only the first 10 seconds or so of a reference; a longer file is fine, but only its start counts.
- There is no text normaliser: write numbers, years and abbreviations as words ("nineteen fifty-eight", "Mister").
- **Known gotcha**: the watermarking dependency (`resemble-perth`) needs `pkg_resources`, which recent `setuptools` (81+) no longer ships. If you see `TypeError: 'NoneType' object is not callable` on `PerthImplicitWatermarker()`, run `pip install "setuptools<81"` inside the venv.
