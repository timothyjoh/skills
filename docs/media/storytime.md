## What it does

`storytime` turns a story into a multi-voice MP3. Prose is tagged line by line with a speaker (and a mood where a line calls for one), each character is cast to a voice from the shared voice library that [voice-kit](./voice-kit.md) fills, and [tts-voice](./tts-voice.md) renders every line locally, with Drama 3 on a Mac that has it set up and Chatterbox elsewhere, from that voice's recording for the line's mood. A script stitches the lines with ffmpeg, with a pause between speakers. The text is tagged, never rewritten.

## When to reach for it

Say "storytime", "read this story", or "make an audio drama", or the agent reaches for it when a story with more than one voice needs rendering. For a single narrator, call [tts-voice](./tts-voice.md) directly.

## Prerequisites

The [tts-voice](./tts-voice.md) skill installed beside this one and set up, plus `ffmpeg` and `python3`. The voice library in `~/.config/voice-kit` supplies the voices; [voice-kit](./voice-kit.md) adds a voice or mood it lacks. Synthesis is local and free, and slow on CPU: a few seconds per line on a GPU, which it uses when tts-voice has one set up, and several times slower on a CPU, which it falls back to.

## Story folders

For a screenplay made with [screenplay](../writing/screenplay.md), storytime first makes sure every speaking character has voice references from [voice-kit](./voice-kit.md), which takes them from the library when it can. It then voices each line with its emotion (which reference is cloned) and intensity (how much energy Chatterbox adds; Drama 3 does not use it). It writes one MP3 per chapter and `timeline.json`, which says when every line starts and ends and when each panel should appear; the player and video steps are built on it. Clips are reused until a line changes, so fixing one line re-renders one clip.

## Script, cast, render

Three files: a `.script` with one `[TAG] line` per line (`[TAG:sad]` for a mood), a `.cast.json` mapping tags to library voices such as `inworld/Luna` (or a WAV path, or `default`), and the MP3 the render script writes. Pacing is a single flag: `--pause 600` for bedtime, `--pause 250` for fast dialogue.

## Who says what

Turning prose into a script sometimes gives a line to the wrong character, and you hear it at once. Before rendering, a check compares every spoken line with the text around it: has anybody named this speaker lately, does the narration beside it say somebody else spoke, is it "he said" next to a woman's line. The agent fixes what is wrong, and where the script is right it writes the reason above the line. Rendering waits until every serious flag has one or the other. It catches nearly every line given to somebody who is not there, but only about a third of swaps between two people in the same scene, so the agent also reads those scenes against the source. Tell it the spot when you still hear one.

## Fixing a finished story

Every clip is kept. Fix a speaker, a line or a voice and run it again, and only those clips are made; a render that was stopped goes on where it was. For a line that is right but sounds bad, ask for a new take of it.

## Check the audio

Before synthesis, the agent checks every cast entry against the available voices or reference WAVs. After rendering, it checks for a positive audio duration and, when playback is available, listens to the opening and final line. A truncated line is split and rendered again. The result states when listening could not be verified.

## Common questions

**Where do the voices come from?**
From the voice library: every voice someone already made or paid for, each with one recording per mood. Casting picks from it first, so most stories cost nothing. Only a character nothing fits gets a new voice, made at Inworld for a few cents and kept for later stories.

**Two characters have swapped voices for a few lines.**
Say where you heard it. The agent corrects the tags in the script and renders it again, which makes only those lines.

**A line is tagged `:whisper` but came out in a normal voice.**
That voice has no whisper recording, so storytime used its neutral one and printed a note. Ask for the mood to be added with voice-kit, or cast a voice that already has it.

**A line came out garbled or cut short. What now?**
For a script, ask for a new take of that line (`--redo` with its line number). For a story folder, run with `--verify`: whisper transcribes every clip and lists lines whose words were not all heard, or that have extra words in front. `--redo L0030` renders that line again with a new take. If it fails twice, reword the line in `story.json`.

**Will my older stories change now that Drama 3 is the first choice?**
No. Clips already made are kept, and a character voiced by Chatterbox so far stays on Chatterbox. `--engine drama3` renders the whole story again with Drama 3 when you want that.

**It warns that two engines voice one character. What does that mean?**
Drama 3 could not render some of that character's lines, so Chatterbox did, and the two can sound like different people. The warning names the lines. `--redo` tries them again; `--engine chatterbox` puts everything on one engine.

**What happens to one-word lines like "Theo!"?**
Drama 3 says them as they are. Chatterbox says them badly alone, so each line of four words or fewer is said inside a longer sentence and cut out. If that fails three times, the line is said by the character's Inworld voice instead, in the same mood, for a few cents' worth of characters at most. `--short inworld` sends every short line to Inworld from the start.

**Why is the same line identical every time?**
Each line's seed comes from its ID, so a rerun is repeatable. `--redo` moves to the next take.

## It's working if

- The script reads as the original story with tags in front of lines, nothing reworded.
- Each character sounds like one person for the whole story, and nobody speaks who is not in the scene.
- The MP3 arrives as one file with a natural beat between speakers.
