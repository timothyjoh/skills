---
name: tts-voice
description: Local text-to-speech with zero-shot voice cloning from a reference WAV, or the model's default voice. Free, fully offline, no API key. Clones with Fish Audio Drama 3 on Apple Silicon Macs that have it set up, and with ResembleAI Chatterbox everywhere else. Keeps a voice library that catalogs reference recordings from any source (Inworld, other TTS engines, the user's own recordings) per voice and emotion, searchable by language, gender, tags and mood. Use when the user wants speech from text, a character or cloned voice, narration audio, or offline TTS, or wants to add, find, list or catalog voice samples or reference recordings.
metadata:
  hermes:
    tags: [tts, audio, voice, local, voice-cloning]
    related_skills: [storytime, browser-tour]
---

# TTS Voice (local, Drama 3 and Chatterbox)

Text in, MP3 or WAV out, on your own machine. A **voice** is a reference WAV in the [voice library](#the-voice-library): `--voice Luna --emotion sad` clones Luna from her sad reference. A flat `alice.wav` in the voices folder still works as `--voice alice`. `--voice default` uses the model's built-in voice and needs no reference at all.

## Engines

| | Drama 3 | Chatterbox |
|---|---|---|
| Runs on | Apple Silicon Macs with 48 GB of memory or more, 30 GB of it free | Any machine: Apple, NVIDIA or AMD GPU, or CPU |
| Voices | A reference recording and its exact words | A reference recording, or the built-in `default` voice |
| Speed on an M5 Pro | 0.5 s of work per second of speech | 1.15 s |
| Size | 22 GB | a few GB |
| Listening test (one listener, 16 lines, blind) | picked 10 times | picked once (the other five went to a model not used here) |
| Licence | Fish Audio Community License v1.0, see below | MIT |

`--engine auto` (the default) uses Drama 3 for a reference voice when this machine can run it, and Chatterbox for everything else, and says on stderr why Drama 3 was not used. It never downloads the model. If Drama 3 cannot load, or a clip fails twice, Chatterbox renders it after the Drama 3 process has ended, so the two models are never in memory together. `--engine drama3` or `--engine chatterbox` never falls back: a named engine that cannot run is an error. `TTS_VOICE_ENGINE` sets a machine's default, and `--which-engine` prints what auto would use and why.

Two engines cloning the same reference sound like two people. So a character with a reference Drama 3 cannot use (its words are unknown) goes to Chatterbox whole, and when single clips had to fall back the run says which voices are mixed. Tell the user when it does.

### Drama 3's licence

Read the [licence](https://huggingface.co/fishaudio/drama-3/blob/main/LICENSE) before setting Drama 3 up. In short:

- Free for research and non-commercial use, such as personal projects.
- Free for commercial use only while total annual revenue, affiliates included, is under USD 500,000. Commercial use includes an organisation's internal work. At or above that, it needs a written licence from Fish Audio.
- Offering it to others as a hosted speech service always needs a written licence.
- Whoever distributes the model, or offers a product or service that uses it, must display "Built with Fish Audio".
- Cloning an identifiable person needs that person's consent.

**For work at an organisation at or above the threshold, use `--engine chatterbox`** (MIT), or set `TTS_VOICE_ENGINE=chatterbox` on that machine. `narrate-doc` and `browser-tour` always use Chatterbox for this reason. When the user asks for speech for their employer or a client and Drama 3 would be picked, ask which applies.

## Setup

| What | Default | Override |
|---|---|---|
| A folder with a Python 3.11 venv in `.venv` holding the `chatterbox-tts` pip package (the package needs an older Python than a current default) | `~/wrk/opc/resemble-ai-chatterbox` | `CHATTERBOX_REPO`, or `CHATTERBOX_PYTHON` for the venv's Python itself |
| Optional, for `--cuda`: a second venv in `.venv-cuda` holding `chatterbox-tts` on a GPU build of PyTorch (see [GPU setup](#gpu-setup-for---cuda)) | `~/wrk/opc/resemble-ai-chatterbox/.venv-cuda` | `CHATTERBOX_CUDA_PYTHON` for that venv's Python |
| Optional, for Drama 3: a folder with a Python 3.12 venv in `.venv` holding `mlx-audio` 0.6.2 or later (see [Drama 3 setup](#drama-3-setup)) | `~/wrk/opc/fish-drama-3` | `DRAMA3_REPO`, or `DRAMA3_PYTHON` for the venv's Python itself |
| The Drama 3 model, already downloaded | `mlx-community/fish-audio-drama-3-4bit` in the Hugging Face cache | `DRAMA3_MODEL` (a name or a folder) |
| The voice library: `<source>/<voice>/<emotion>.wav` plus a `voice.json` card per voice | `~/.config/voice-kit` | `VOICE_LIBRARY` |
| A flat folder of reference WAVs, one per voice (`NAME.wav`, or `NAME-supercut.wav`), checked first for a plain `--voice NAME` | `~/wrk/tts-voice-samples/_supercuts` | `CHATTERBOX_VOICES_DIR` |

Reference WAVs are not shipped with this skill. A 10 to 30 second clean recording of one speaker is enough. `scripts/voice_library.py` (the catalog) needs `python3` only; its `add` needs `ffmpeg`. `ffmpeg` is needed for mp3 output; `ffprobe` checks duration for either output format. Both are supplied by the ffmpeg package.

Before synthesis, resolve `scripts/tts-voice.sh` from this skill folder. It runs `scripts/engines.py` with `python3` to pick the engine, then `scripts/drama3-run.py` or `scripts/chatterbox-run.py` with that engine's Python. For Chatterbox, check that `$CHATTERBOX_REPO/.venv/bin/python` (or `$CHATTERBOX_PYTHON`) is executable, using the default path when the variable is unset. If it is missing, report the exact path.

For a folder without the environment, create a Python 3.11 venv there (`python3.11 -m venv "$CHATTERBOX_REPO/.venv"`), then install `chatterbox-tts` with that venv's Python (`"$CHATTERBOX_REPO/.venv/bin/python" -m pip install chatterbox-tts`). Set `CHATTERBOX_REPO` to the chosen absolute path first. Check `ffmpeg -version` for MP3 output; on macOS, `brew install ffmpeg python@3.11` supplies the system tools when missing. Reuse a working environment rather than reinstalling it.

### Drama 3 setup

Only on an Apple Silicon Mac with 48 GB of memory or more. Ask before running it: the model is a 22 GB download, and the user must accept [its licence](#drama-3s-licence).

```bash
mkdir -p ~/wrk/opc/fish-drama-3 && cd ~/wrk/opc/fish-drama-3
uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python "mlx-audio>=0.6.2" "numba>=0.61"    # tested with mlx-audio 0.6.13
.venv/bin/hf download mlx-community/fish-audio-drama-3-4bit
```

Then `scripts/tts-voice.sh --which-engine` must print `drama3`. It peaked at 29 GB of memory. With less than 30 GB free, auto uses Chatterbox; `DRAMA3_MIN_FREE_GB` changes that limit, but a Mac that starts to swap gets slow for everything.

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
scripts/tts-voice.sh --which-engine                    # drama3, or chatterbox and why
scripts/tts-voice.sh "Hello" --voice Luna --engine chatterbox   # name the engine
scripts/tts-voice.sh "Hello" --cpu                     # Chatterbox on the CPU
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

A voice's references in another language sit in a subfolder named by the language (`inworld/Hina/ja/`), with their own card, and list as their own row (`inworld/Hina/ja`). A name without a language resolves to the voice folder itself, as always; `path Hina --lang ja` or `path inworld/Hina/ja` picks the subfolder, and `add --lang ja` files a recording there. The local Chatterbox model is English only, so other-language references are for other tools and retakes, not for `tts-voice.sh`. Drama 3 speaks many languages, but that was not tested here.

How voices get in:

- **Inworld voices**: the `inworld-tts` skill makes them on first use (`inworld-tts.sh --reference Luna --emotion sad`), steered into each mood, and fills the card from its catalog. Never pre-make a whole catalog.
- **Anything else** (another TTS engine's output, a recording, a clip from a supercut): `add` converts it to mono 24 kHz, trims if asked, and writes the card. Pick a lower-case `--source` that says where it came from (`recorded`, `elevenlabs`, `qwen`). For a mood, add a recording made in that mood as that `--emotion`; the same speaker reading the same neutral script in each mood clones best.
- **The flat folder** (`CHATTERBOX_VOICES_DIR`, by default `~/wrk/tts-voice-samples/_supercuts`): `--list-voices` lists it and a plain `--voice NAME` finds it, as neutral-only voices with no card. `add` one into the library to give it a card, make it searchable and add moods. A flat folder of WAVs placed inside the library is cataloged the same way.

The library sits in `~/.config/voice-kit/` on every machine, so each machine builds its own from first use; copy the folder between machines to share what was already made or paid for.

Give `add` the recording's exact words with `--script` when they are known: Drama 3 clones from the recording and its words together. Without them, whisper.cpp (`~/.cache/narrate/whisper`, from the `narrate` skill's `scripts/narrate.mjs setup --whisper`, or `TTS_VOICE_WHISPER`) transcribes the recording the first time Drama 3 needs it, cut to its first 20 seconds, and the transcript is kept in `~/.cache/tts-voice/references/`; the note printed then names the file to correct. `--ref-text "..."` gives the words for a one-off `--ref`. With no words and no whisper.cpp, auto uses Chatterbox.

Set `--origin` on every voice: where it came from and, for a real person, that they agreed to be cloned. Ask the user before adding a real person's voice when that is unclear.

## Delivery settings

**Drama 3** takes its mood from the reference and from cues in square brackets. Give the mood with `--emotion` (or a batch job's `emotion`) and it picks between them:

| Mood | What Drama 3 gets | Why, over 4 Inworld voices and 2 lines a mood |
|---|---|---|
| `sad`, `afraid`, `warm`, `happy` | The mood's own reference, no cue | Pitch and level followed the recording closely. A cue on the neutral reference left `warm` unchanged. `happy` was not measured. |
| `angry`, `excited`, `whisper` | The `neutral` reference and a cue, `[angry]` | The mood reference alone raised the pitch 10 to 16 semitones, well past the recording, and drifted from the speaker's voice; it said `whisper` quietly but not whispered. |
| Any mood the voice has no reference for | The `neutral` reference and a cue | Weaker for quiet moods. |

A mood reference and its cue together overshot every time. These are measurements of pitch, level, voicing and voice match; whether a line sounds like the feeling is for the user to judge by ear. `--cue bitter` (or `cue`) sends another cue with the reference as given, `--cue ""` sends none, and text that starts with its own cue is left alone. Cues such as `[sighs]` or `[laughs]` also work inside the text; they are taken out if Chatterbox has to say the line instead.

**Chatterbox** takes these settings, which Drama 3 ignores (a single call says so when one was given):

| Flag | Default | What it does |
|---|---|---|
| `--exaggeration` | 0.5 | Energy, 0.25 to 2.0. Higher is livelier and faster; it adds energy, not a particular feeling, so the reference sets the mood. |
| `--cfg` | 0.5 | How closely pacing follows the reference. Use 0.3 with exaggeration 0.7 or more, so the faster delivery stays natural. |
| `--temperature` | 0.8 | Variation between takes. |
| `--seed` | none | For both engines. Set one to make a take repeatable; change it to get a different take of the same line. |

The reference recording sets the mood more than any setting: an excited reference makes every line excited, a sad one slows every line. For one voice with several moods, record one reference per mood (the same voice reading the same neutral script in each mood) and pick the reference per line. The voice library keeps such references per voice and emotion; `--voice NAME --emotion E` picks one.

## Short lines

Drama 3 says short lines as they are. In a test with two voices and twelve lines of one to four words ("Wait.", "Theo!", "Get down!"), whisper large-v3-turbo heard all 216 takes right and whisper base.en 214. The rest of this section is about Chatterbox.

Chatterbox garbles a line of a few words said on its own. In a test with two voices, said alone, one-word lines were heard right in about a third of takes ("Hey!" came back as "Go on holiday!"), two-word lines in about half, and three- or four-word lines in three of four, often with a stray syllable in front. So a line of four words or fewer is said at the end of a carrier sentence, "There was only one thing left to say. Hey!", and cut out at the longest pause; 173 of 176 such cuts came back clean, commas and angry beats included. `scripts/short_lines.py` holds the rule and the numbers.

This is on by default (`--short auto`). `--short carrier` uses the carrier for any line, `--short raw` turns it off. A carried line takes about twice as long to render. When three takes give no pause to cut at, the job fails with an error starting `short line:`, so the caller can render it another way: `storytime` sends it to the character's Inworld voice. Lines of five or six words said alone still lose a word now and then (21 of 24 heard right), so check them with a transcript.

## Batch

`--batch FILE` renders many lines with the model loaded once (a load takes 10 to 30 seconds; each short line then takes a few seconds on `--mps`). The file is a JSON array or JSON Lines; `-` reads stdin:

```json
{"text": "I counted the coins three times.", "out": "/abs/L0030.wav", "ref": "/abs/rosa-sad.wav", "exaggeration": 0.5, "cfg_weight": 0.5, "temperature": 0.8, "seed": 7, "emotion": "sad", "speaker": "ROSA"}
```

Only `text` and `out` are required; `emotion` is the line's mood and `cue` replaces how Drama 3 is given it; `ref_text` is what the reference says; `speaker` names who must keep one engine (default: the reference's voice); `engine` picks one for that job, unless the whole batch was given `--engine chatterbox`; `short` (`auto`, `carrier` or `raw`) overrides `--short` for one job; `out` ending in `.mp3` is converted with ffmpeg. A job whose `out` already exists is skipped, so rerunning an interrupted batch picks up where it stopped; `--force` renders everything again. It prints one JSON line per job (`out`, `status` of `done`, `skipped` or `error`, `engine` that rendered it, `audio_s`, `render_s`, and `"carrier": true` for a line cut from a carrier), keeps going past a failed job, and exits non-zero if any failed. Bad input (a missing `ref`, no `text`) stops it before the model loads.

WAV output is mono 24 kHz from both engines (Drama 3 speaks at 44.1 kHz and is converted).

The script prints the output path on success. Confirm the file exists, has a positive duration with `ffprobe`, and, when playback is available, contains the final requested sentence. For a truncated clip, split the text into shorter calls and recheck each output. For a setup failure, correct the named dependency before retrying. After two unsuccessful repairs, report the error and preserve the input. State when playback could not be checked.

## Notes

- The first generation downloads model weights from Hugging Face if they are not cached (a few GB), so expect a longer first run.
- The device options are Chatterbox's; Drama 3 always runs on the Apple GPU, so `--cpu` under auto means Chatterbox. The default device is `--auto`: `--cuda` where the [GPU setup](#gpu-setup-for---cuda) exists, `--mps` on Apple Silicon, `--cpu` otherwise. Under `--auto`, a GPU that cannot load the model or fails its first clip hands the whole run to the CPU and says so on stderr, so the run still finishes, only slower. `CHATTERBOX_DEVICE=cpu` (or `mps`, `cuda`) changes the default for a machine.
- A device named outright never falls back: `--cuda` with no GPU in sight is an error. `--mps` is faster than CPU once weights are cached, at the cost of higher memory pressure; `--cpu` always works.
- `--cuda` needs the [GPU setup](#gpu-setup-for---cuda). On a Radeon 8060S a batch rendered nearly 3 times faster than on that machine's CPU: 2.2 seconds of work per second of speech against 6.2. The first clip of a run takes 10 to 15 seconds longer than the rest, so batch lines rather than calling once per line. The decoder runs in half precision there; `CHATTERBOX_FLOW_FP32=1` puts it back to full precision if a clip ever sounds wrong.
- Keep each call to a few sentences. Long inputs are slow and more likely to be cut off; split and stitch instead (see `storytime`).
- A missing Chatterbox venv or reference WAV fails with the path it looked for.
- Only one Drama 3 render runs at a time; a second call waits for the first. Do not start Drama 3 beside another program that holds a large model.
- Chatterbox reads only the first 10 seconds or so of a reference; a longer file is fine, but only its start counts.
- Write numbers, years and abbreviations as words ("nineteen fifty-eight", "Mister") for both engines. Drama 3 read "$12,500" as twelve million five hundred thousand in 2 of 12 clips, and Chatterbox misread "3:45 PM" in 11 of 12.
- **Known gotcha**: the watermarking dependency (`resemble-perth`) needs `pkg_resources`, which recent `setuptools` (81+) no longer ships. If you see `TypeError: 'NoneType' object is not callable` on `PerthImplicitWatermarker()`, run `pip install "setuptools<81"` inside the venv.
