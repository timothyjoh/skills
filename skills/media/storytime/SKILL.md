---
name: storytime
description: Multi-voice audio story renderer. Converts a story into a script with character tags, casts a local cloned voice per character, and stitches the lines into a single MP3. Also voices a screenplay story folder (story.json from the screenplay skill plus voices/ from voice-kit) line by line with emotion and intensity, into chapter MP3s and a timeline.json of line timings. Triggers on "storytime", "read this story", "make an audio drama", "voice the screenplay", "render the story audio". Use for bedtime stories, audio dramas, multi-character narration, digests with voice variety, or the audio stage of a graphic novel. Free and offline via the tts-voice skill.
metadata:
  hermes:
    tags: [tts, audio, storytelling, multi-voice, drama]
    related_skills: [tts-voice]
---

# Storytime

Render multi-voice audio stories with the `tts-voice` skill and ffmpeg.

Two ways in. A **story folder** made by the `screenplay` skill (with `story.json`, `chapters.json` and a `voices/` folder from `voice-kit`) is voiced line by line with each line's emotion and intensity: go to [Story folders](#story-folders). Anything else (prose, a pasted story) goes through the tagged-script pipeline below.

## Pipeline

```
Story input (URL / paste / generate)
    v
Script conversion (prose to tagged script)
    v
Voice casting (one tts-voice voice per character)
    v
Render (storytime.sh generates and stitches audio)
    v
Deliver (hand the MP3 to the user)
```

## Prerequisites

- The `tts-voice` skill installed beside this one, set up per its `SKILL.md`. The render script looks for `../tts-voice/scripts/tts-voice.sh`; override with `STORYTIME_TTS=<path>`.
- For story folders, the `inworld-tts` skill beside this one (`../inworld-tts/scripts/inworld-tts.sh`, or `STORYTIME_INWORLD=<path>`) and `INWORLD_API_KEY`, used only for short lines that Chatterbox cannot say cleanly or `--short inworld`.
- `ffmpeg` (including `ffprobe`) and `python3` on `PATH`. Check `ffmpeg -version`, `ffprobe -version`, and `python3 --version`; on macOS, install missing tools with `brew install ffmpeg python`.
- Synthesis is local and slow on CPU: budget a few seconds per line, or pass `--mps` on Apple Silicon.

Call the Skill tool with `tts-voice` for its setup instructions, or read its installed `SKILL.md` if that tool is absent. Resolve every `scripts/` command below from this skill folder, not the caller's working directory. Use `STORYTIME_TTS` for voice discovery too when it is set.

## Step 1: Convert story to script

Convert prose into tagged script format. Stay faithful to the original text.

```
[NARRATOR] Deep beneath the streets of London, the sewers hummed with life.
[RITA] Oi! Watch where you're stepping, fancy pants.
[RODDY] I beg your pardon, I was just...
[RITA] You were just falling into my river. Classic topside move.
[NARRATOR] Rita grabbed the wheel and spun the boat hard to starboard.
```

Rules:
- One `[TAG]` per line, followed by the text
- All narration, descriptions, and stage directions go to `[NARRATOR]`
- Dialogue goes to the character name tag
- Lines without tags are treated as NARRATOR
- Keep the original wording: tag, do not rewrite
- Empty lines and `#` comments are skipped

Save as a `.script` file (plain text).

## Step 2: Create the cast file

JSON mapping character names to voices. A value is a `tts-voice` voice name (any WAV in its voices directory), `default` for the model's built-in voice, or a path to a reference WAV:

```json
{
  "NARRATOR": "default",
  "RITA": "glados",
  "RODDY": "wheatley",
  "TOAD": "/path/to/toad.wav"
}
```

Save as a `.cast.json` file. Run `../tts-voice/scripts/tts-voice.sh --list-voices` to see what is available; an unlisted character falls back to the NARRATOR voice.

Before synthesis, check that every speaker tag maps to a listed voice or a readable WAV, or explicitly uses the narrator fallback. Keep casting and pacing flexible; preserve the source wording and tagged-script format.

## Step 3: Render

```bash
scripts/storytime.sh story.script cast.json -o story.mp3
scripts/storytime.sh story.script cast.json --pause 500   # longer pauses
scripts/storytime.sh story.script cast.json --mps         # Apple Silicon GPU
```

The script:
1. Reads each tagged line
2. Looks up the voice from the cast file
3. Calls `tts-voice` for each line
4. Adds silence between speakers (default 400 ms)
5. Stitches everything with ffmpeg

## Step 4: Verify and deliver

After rendering, run `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 <output.mp3>` and require a positive duration. When playback is available, listen to the opening and final line for truncation and the intended voices. Split an overlong line or correct the cast, render again, and repeat the failed check. Stop after two unsuccessful repairs with the error and input paths. If playback is unavailable, report that listening was not verified.

Hand the MP3 to the user by whatever the host supports: `SendUserFile` in Claude Code, a file attachment on a chat platform, or the path on disk.

## Story folders

For a folder holding `story.json` and `chapters.json` (from the `screenplay` skill) and `voices/<slug>/voice-kit.json` per speaking character (from the `voice-kit` skill):

```bash
node scripts/render-story.mjs stories/<slug> --dry-run           # lines, references, what is left to render
node scripts/render-story.mjs stories/<slug> --chapter C01 --verify
node scripts/render-story.mjs stories/<slug> --verify             # every chapter
```

Each spoken line becomes one Chatterbox job: the reference is the speaker's voice-kit file for the line's emotion (`neutral` when the kit lacks it), exaggeration and cfg come from the line's intensity (or its own `exaggeration`), and the seed comes from the line ID, so a rerun gives the same take. All lines render in one `tts-voice --batch` call, so the model loads once. A line's clip is reused until its text, reference or settings change; then it is rendered again.

It writes:

- `audio/lines/<line-id>.wav`, one clip per spoken line, and `audio/manifest.json`.
- `audio/<chapter-id>.mp3`, the clips joined with silence: 0.3 s between one speaker's lines, 0.5 s when the speaker changes, 1.2 s between scenes, or the line's own `pause`.
- `timeline.json`: per chapter, `file`, `seconds`, `lines` (`id`, `speaker`, `scene`, `start`, `end` in seconds) and `visuals` (`id`, `scene`, `start`: a panel starts with the first spoken line after it). The player and video skills read it.

Lines of four words or fewer ("Wait.", "Get down!") come out garbled when Chatterbox says them alone, so `tts-voice` says each at the end of a carrier sentence and cuts it out (its "Short lines" section has the measurements). When no clean cut comes in three takes, the line goes to the character's cast Inworld voice, with the steering and delivery the kit's reference for that emotion was made with, and the clip's padding is trimmed. That needs `INWORLD_API_KEY` and the `inworld-tts` skill beside this one (or `STORYTIME_INWORLD`), and costs a few characters per line. `--short inworld` sends every short line to Inworld from the start (exact delivery, about 30 characters a line); `--short raw` turns the carrier off. The dry run counts short lines and where they go. Short clips made before this change render again once.

`--verify` transcribes every clip with whisper.cpp (`~/.cache/narrate/whisper`, from the `narrate` skill; set `STORYTIME_WHISPER` for another), padded with a second of silence each side, since whisper hears nothing in a bare half-second clip. It lists lines where less than 80% of the words were heard, or two or more extra words were (a stray syllable in front of a line), in `audio/verify.json`. Render those again with a new take: `--redo L0030,L0410`. A line that fails twice usually needs rewording in `story.json` (spell out a name, split a long sentence), then a rebuild of the screenplay.

A character with no voice kit stops the render with its name. Make the kit, or pass `--fallback-voice default` (the model's own voice) or `--fallback-voice <ref.wav>` for every character without one.

Rendering takes about 11 seconds per one- or two-sentence line on `--mps` (the default on Apple Silicon), so a five-minute chapter takes about ten minutes; run it in the background. Whisper mishears names and homophones ("Oyelaran", "their" for "there"), so listen to a flagged line before redoing it more than once. Offer the user the chapter MP3s and the count of lines `--verify` flagged.

## Tips

- Short lines (one or two sentences) per tag produce better pacing and keep each synthesis call fast
- Split long narration into multiple `[NARRATOR]` lines
- Use `--pause 600` for bedtime stories (slower pace)
- Use `--pause 250` for rapid dialogue scenes
