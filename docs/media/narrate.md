## What it does

`narrate` turns a script into a voiceover WAV and tells you when every word is spoken. A local Kokoro voice reads each line and reports how long it made each sound, and those lengths give the time of every word. Out come `narration.wav`, `words.json`, `beats.json` (one per line) and `captions.json` (caption pages). Free and offline after the first run.

The defining constraint: the word times come from the voice itself, so an animation can start on the exact word that names it. Older versions listened to the recording with whisper, which could place a word up to 0.7 seconds off.

## When to reach for it

The agent reaches for it when a video, demo or animation needs narration timed to the words, and [explainer-video](./explainer-video.md) and [product-demo](./product-demo.md) use it for their voiceovers. You can also type `/narrate`. For a cloned or character voice use [tts-voice](./tts-voice.md); to hear a document read aloud with highlighting, [narrate-doc](./narrate-doc.md).

## Prerequisites

Node 20 or newer, `npm` and `ffmpeg`. The first run puts about 500 MB in `~/.cache/narrate` (packages and the voice model) and takes a few minutes; later runs take seconds.

Skills that check recorded speech, such as [storytime](./storytime.md) and [cut-review](./cut-review.md), use a copy of whisper.cpp in the same folder. Ask the agent to run `narrate.mjs setup --whisper` to put it there (about 220 MB, needs a C compiler).

## Two forms of each line

Each line has `say`, what the voice reads ("twelve features"), and `show`, what the captions print ("12 features"). Numbers and symbols are written out for the voice and kept as digits on screen.

## More than one speaker

Give a line its own `voice` (and `speed`) and somebody else says it: a quoted reader, a character, a second presenter. The word times and captions work the same way.

## It's working if

- The summary says `"timing": "voice model"`.
- `words.json` holds exactly the script's words, each inside its own line's time.
- Captions show the `show` text and change as the words are spoken.
- The voice sits at a steady level; music goes about 20 dB under it.
