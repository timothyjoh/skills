## What it does

`narrate` turns a script into a voiceover WAV and tells you when every word is spoken. A local Kokoro voice reads each line; whisper.cpp listens to the result; the script's own words are aligned to what it heard. Out come `narration.wav`, `words.json`, `beats.json` (one per line) and `captions.json` (caption pages). Free and offline after the first run.

The defining constraint: the word times are measured, not guessed, so an animation can start on the exact word that names it. When whisper cannot run (no C compiler), the summary says `estimate` and you know to check key moments by eye.

## When to reach for it

The agent reaches for it when a video, demo or animation needs narration timed to the words, and [explainer-video](./explainer-video.md) and [product-demo](./product-demo.md) use it for their voiceovers. You can also type `/narrate`. For a cloned or character voice use [tts-voice](./tts-voice.md); to hear a document read aloud with highlighting, [narrate-doc](./narrate-doc.md).

## Prerequisites

Node 20 or newer, `npm` and `ffmpeg`. The first run puts about 700 MB in `~/.cache/narrate` (packages, the voice model, whisper.cpp and its model) and takes a few minutes; later runs take seconds. A C compiler (Xcode Command Line Tools on macOS) to build whisper.cpp.

## Two forms of each line

Each line has `say`, what the voice reads ("twelve features"), and `show`, what the captions print ("12 features"). Numbers and symbols are written out for the voice and kept as digits on screen.

## It's working if

- The summary says `"timing": "whisper base.en"`.
- `words.json` holds exactly the script's words, each inside its own line's time.
- Captions show the `show` text and change as the words are spoken.
- The voice sits at a steady level; music goes about 20 dB under it.
