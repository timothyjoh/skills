## What it does

`storytime` turns a story into a multi-voice MP3. Prose is tagged line by line with a speaker, each character is cast to a local cloned voice, and a script renders every line and stitches them with ffmpeg, with a pause between speakers. The text is tagged, never rewritten.

## When to reach for it

Say "storytime", "read this story", or "make an audio drama", or the agent reaches for it when a story with more than one voice needs rendering. For a single narrator, call [tts-voice](./tts-voice.md) directly.

## Prerequisites

The [tts-voice](./tts-voice.md) skill installed beside this one and set up, plus `ffmpeg` and `python3`. Synthesis is local and free, and slow on CPU: a few seconds per line, less with `--mps` on Apple Silicon.

## Story folders

For a screenplay made with [screenplay](../writing/screenplay.md) and voice references from [voice-kit](./voice-kit.md), storytime voices each line with its emotion (which reference Chatterbox clones) and intensity (how much energy it adds). It writes one MP3 per chapter and `timeline.json`, which says when every line starts and ends and when each panel should appear; the player and video steps are built on it. Clips are reused until a line changes, so fixing one line re-renders one clip.

## Script, cast, render

Three files: a `.script` with one `[TAG] line` per line, a `.cast.json` mapping tags to voice names (or `default`, or a WAV path), and the MP3 the render script writes. Pacing is a single flag: `--pause 600` for bedtime, `--pause 250` for fast dialogue.

## Check the audio

Before synthesis, the agent checks every cast entry against the available voices or reference WAVs. After rendering, it checks for a positive audio duration and, when playback is available, listens to the opening and final line. A truncated line is split and rendered again. The result states when listening could not be verified.

## Common questions

**A line came out garbled or cut short. What now?**
Run with `--verify`: whisper transcribes every clip and lists lines whose words were not all heard, or that have extra words in front. `--redo L0030` renders that line again with a new take. If it fails twice, reword the line in `story.json`.

**What happens to one-word lines like "Theo!"?**
Chatterbox says them badly alone, so each line of four words or fewer is said inside a longer sentence and cut out. If that fails three times, the line is said by the character's Inworld voice instead, in the same mood, for a few cents' worth of characters at most. `--short inworld` sends every short line to Inworld from the start.

**Why is the same line identical every time?**
Each line's seed comes from its ID, so a rerun is repeatable. `--redo` moves to the next take.

## It's working if

- The script reads as the original story with tags in front of lines, nothing reworded.
- Each character sounds like one person for the whole story.
- The MP3 arrives as one file with a natural beat between speakers.
