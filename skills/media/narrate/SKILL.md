---
name: narrate
description: Turn a script into a voiceover WAV with exact word timings, beats and caption pages, using a free local Kokoro voice and whisper.cpp alignment. Use when a video, product demo, explainer, animation or slideshow needs narration that on-screen events can be timed to word by word, when another skill says to call narrate, or when the user asks for a voiceover with timestamps or word-synced captions.
---

# Narrate

Script in, voiceover out, with the time of every word. Animations then key to the word that names them ("the chart rises on *doubled*"), and captions show exactly what is being said. Free and local: Kokoro (82M) speaks, whisper.cpp listens back, and the script's own words are aligned to what whisper heard.

For a cloned or character voice, use the `tts-voice` skill instead (no word timings). To have a document read aloud with paragraph highlighting, use `narrate-doc`.

## Prerequisites

- Node 20 or newer, `npm`, and `ffmpeg`.
- Disk: about 700 MB on first run, in `~/.cache/narrate` (`NARRATE_HOME` overrides): the npm packages (`runtime/`), the Kokoro voice (`models/`, about 90 MB) and whisper.cpp built with the `base.en` model (`whisper/`, about 220 MB). Later runs reuse it and take seconds.
- A C compiler to build whisper.cpp (Xcode Command Line Tools on macOS). Without one, narration still works and word times are estimated from word length; the summary then says `"timing": "estimate"`.

`<skill>` below is the folder holding this file.

## 1. Write the script

`script.json`:

```json
{
  "voice": "af_heart",
  "speed": 1.0,
  "gap": 0.25,
  "lines": [
    { "say": "Most demos show twelve features. Good ones show three.",
      "show": "Most demos show 12 features. Good ones show 3." },
    { "say": "Here is the first.", "show": "Here is the first.", "pause": 0.6 }
  ]
}
```

- `say` is what the voice reads: numbers, symbols and abbreviations written as words.
- `show` is what captions print (digits, symbols). Leave it out when it is the same as `say`.
- One line is one beat: a sentence or a short pair of sentences that one picture holds.
- Optional: `speed` (0.8 to 1.2), `gap` (seconds between lines), `pause` on a line (overrides `gap` after it), `tail` (silence at the end, default 1.2), `captionWords` (words per caption page, default 3).
- Voices: `node <skill>/scripts/narrate.mjs --list-voices` (American `af_*`, `am_*`; British `bf_*`, `bm_*`).

## 2. Run it

```bash
node <skill>/scripts/narrate.mjs --script script.json --out audio/
```

The first run installs the packages and models (a few minutes); `node <skill>/scripts/narrate.mjs setup` does that step alone.

Flags: `--estimate` skips whisper and estimates word times; `--silent` makes no audio and lays beats end to end from a `seconds` value on every line (for a film with music only).

## 3. Use the output

In the `--out` folder:

| File | Holds |
|---|---|
| `narration.wav` | Mono voice, levelled to -18 dBFS RMS with peaks under -1 dBFS; put music about 20 dB under it |
| `words.json` | `[{ text, start, end, beat }]`, one entry per word of `say`, in seconds |
| `beats.json` | `[{ index, say, show, start, end }]`, one per line; beats meet end to start and cover the whole file |
| `captions.json` | `[{ start, end, tokens: [{ text, start, end }] }]`, caption pages built from `show` |
| `narration.json` | Summary: `seconds`, `lines`, `words`, `timing`, `voice` |

Check `timing` in the summary. `whisper base.en` means measured word times. `estimate` means guessed ones: check the moments that matter by eye or ear. A note that some words were interpolated is normal (whisper writes "3" for "three"); those words get times from their neighbours.

Changing the script changes every time after the change: run narrate again, then rebuild anything keyed to words.

## Notes

- `NARRATE_WHISPER_MODEL` picks another whisper model (for example `small.en` for difficult words; larger and slower). `NARRATE_MODEL_DIR` and `NARRATE_WHISPER_DIR` move those caches.
- The explainer-video skill's `tools/narrate.mjs` calls this script and copies the results into its Remotion project.
