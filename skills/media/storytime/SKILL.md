---
name: storytime
description: Multi-voice audio story renderer. Converts a story into a script with character tags (and an optional emotion per line), casts each character to a voice already in the shared voice-kit library, renders every line locally (Drama 3 where the Mac has it, else Chatterbox) from that voice's reference for the line's mood, and stitches the lines into a single MP3. Also voices a screenplay story folder (story.json from the screenplay skill plus voices/ from voice-kit) line by line with emotion and intensity, into chapter MP3s and a timeline.json of line timings. Triggers on "storytime", "read this story", "make an audio drama", "voice the screenplay", "render the story audio". Use for bedtime stories, audio dramas, multi-character narration, digests with voice variety, or the audio stage of a graphic novel. Free and offline via the tts-voice skill.
metadata:
  hermes:
    tags: [tts, audio, storytelling, multi-voice, drama]
    related_skills: [tts-voice, voice-kit]
---

# Storytime

Render multi-voice audio stories with the `tts-voice` skill and ffmpeg. `tts-voice` clones the voices with Drama 3 on an Apple Silicon Mac that has it set up, and with Chatterbox everywhere else; its SKILL.md has the licence terms of each. Drama 3 is not free for commercial work at larger organisations, so pass `--engine chatterbox` for a story made for one.

Voices come from the shared voice library by default (`~/.config/voice-kit`, filled by the `voice-kit` and `inworld-tts` skills): each voice there has a reference recording per mood, and the engine clones the line from the one that matches. Rendering from the library is free and offline. Make a new voice only when nothing in the library fits, and the model's built-in `default` voice only when the user asks for it.

Two ways in. A **story folder** made by the `screenplay` skill (with `story.json`, `chapters.json` and a `voices/` folder from `voice-kit`) is voiced line by line with each line's emotion and intensity: go to [Story folders](#story-folders). Anything else (prose, a pasted story) goes through the tagged-script pipeline below.

## Pipeline

```
Story input (URL / paste / generate)
    v
Script conversion (prose to tagged script)
    v
Voice casting (one voice library voice per character)
    v
Render (storytime.sh generates and stitches audio)
    v
Deliver (hand the MP3 to the user)
```

## Prerequisites

- The `tts-voice` skill installed beside this one, set up per its `SKILL.md`. The render script looks for `../tts-voice/scripts/tts-voice.sh` and its `voice_library.py`; override with `STORYTIME_TTS=<path>`.
- The voice library at `~/.config/voice-kit` (`VOICE_LIBRARY` overrides). Check it with `python3 ../tts-voice/scripts/voice_library.py list`. An empty or missing library is not an error, but every character then needs a new voice from `voice-kit` (billed at Inworld) or the `default` voice.
- The `voice-kit` skill beside this one, only to make a voice or mood the library lacks.
- For story folders, the `inworld-tts` skill beside this one (`../inworld-tts/scripts/inworld-tts.sh`, or `STORYTIME_INWORLD=<path>`) and `INWORLD_API_KEY`, used only for short lines that Chatterbox cannot say cleanly (never for Drama 3's) or `--short inworld`.
- `ffmpeg` (including `ffprobe`) and `python3` on `PATH` (on Windows, the `py` launcher also works). Check `ffmpeg -version`, `ffprobe -version`, and `python3 --version`; on macOS, install missing tools with `brew install ffmpeg python`.
- Synthesis is local. `tts-voice` picks the device: the GPU where it has one set up (Apple Silicon, or its CUDA venv for an NVIDIA GPU or an AMD GPU under ROCm), else the CPU, which is several times slower. Budget a few seconds per line on a GPU.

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
- Add a mood to a line as `[TAG:emotion]` when the line clearly calls for one: `neutral`, `warm`, `happy`, `excited`, `sad`, `angry`, `afraid` or `whisper` (the moods the library keeps). Leave most lines untagged (neutral); a mood on every line sounds forced
- All narration, descriptions, and stage directions go to `[NARRATOR]`
- Dialogue goes to the character name tag
- Lines without tags are treated as NARRATOR
- Keep the original wording: tag, do not rewrite
- Empty lines and `#` comments are skipped

Save as a `.script` file (plain text).

## Step 2: Cast from the voice library

Pick each character's voice from the library first. Search it by language, gender, age, tags and the moods a voice already has:

```bash
python3 ../tts-voice/scripts/voice_library.py list --lang en --gender female --long
python3 ../tts-voice/scripts/voice_library.py list --tag gruff --emotion angry
```

Each row is `SOURCE/VOICE`, its language, gender and age, the moods it has, and its tags. Prefer a voice that already has every mood the character's lines use; a missing mood falls back to the voice's neutral reference with a note. Give each character a different voice, and the narrator a calm one. `voices.html` at the library root lets the user listen to every voice and mood (open it as a file).

The cast file is JSON mapping character names to voices:

```json
{
  "NARRATOR": "inworld/Conrad",
  "RITA": "inworld/Luna",
  "RODDY": "inworld/Carter"
}
```

Save it as a `.cast.json` file. An unlisted character falls back to the NARRATOR voice.

Other values still work: a flat `tts-voice` name from `tts-voice.sh --list-voices`, a path to a reference WAV, or `default` (the model's built-in voice). These have no moods, so `[TAG:emotion]` is ignored for them.

**When nothing in the library fits** a character, or a mood the story needs is missing, call the Skill tool with `voice-kit` to make the references from an Inworld voice (`--voice <slug>=<InworldVoiceId>` and `--emotions`, no story folder needed). It adds them to the library, so later stories reuse them for free. That bills Inworld (about 200 characters per reference, cents for a cast): show the user its `--dry-run` total before the real run.

Before synthesis, check that every speaker tag maps to a library voice (`voice_library.py path <voice>` prints its file), a readable WAV, or `default`, or explicitly uses the narrator fallback. Keep casting and pacing flexible; preserve the source wording and tagged-script format.

## Step 3: Render

```bash
scripts/storytime.sh story.script cast.json -o story.mp3
scripts/storytime.sh story.script cast.json --pause 500   # longer pauses
scripts/storytime.sh story.script cast.json --engine chatterbox   # name the engine (auto, drama3, chatterbox)
scripts/storytime.sh story.script cast.json --cpu         # Chatterbox on the CPU (also --mps, --cuda)
```

The script:
1. Reads each tagged line and its mood
2. Looks up the voice from the cast file, and the voice's reference for that mood (neutral when it has none)
3. Renders every line in one `tts-voice` batch, so the model loads once, and prints how many clips each engine made
4. Adds silence between speakers (default 400 ms)
5. Stitches everything with ffmpeg

A missing reference or unknown voice stops it before anything renders, naming the line. A clip the batch did not make (a batch that stopped partway, or a `STORYTIME_TTS` script with no `--batch`) is rendered alone afterwards; if that fails too, the script stops with the error and writes no MP3.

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

Each spoken line becomes one `tts-voice` job: the reference is the speaker's voice-kit file for the line's emotion (`neutral` when the kit lacks it; Drama 3 then gets the emotion as a cue), exaggeration and cfg (used by Chatterbox only) come from the line's intensity (or its own `exaggeration`), and the seed comes from the line ID, so a rerun gives the same take. All lines render in one `tts-voice --batch` call, so the model loads once. A line's clip is reused until its text, reference or settings change; then it is rendered again.

**Engine.** New stories render with Drama 3 when `tts-voice` can run it, and with Chatterbox otherwise; the dry run says which and why. `audio/manifest.json` records the engine of every clip. A character whose clips so far are mostly Chatterbox's stays on Chatterbox, so a story made before Drama 3 is not rendered again and does not change voice halfway. `--engine drama3` renders every cloned line with Drama 3, replacing the Chatterbox clips, and stops before touching them if Drama 3 cannot run; `--engine chatterbox` does the reverse. When a character ends up with clips from both, the run ends with a warning that names the lines: tell the user, and offer `--redo` for those lines or one engine for all.

It writes:

- `audio/lines/<line-id>.wav`, one clip per spoken line, and `audio/manifest.json`.
- `audio/<chapter-id>.mp3`, the clips joined with silence: 0.3 s between one speaker's lines, 0.5 s when the speaker changes, 1.2 s between scenes, or the line's own `pause`.
- `timeline.json`: per chapter, `file`, `seconds`, `lines` (`id`, `speaker`, `scene`, `start`, `end` in seconds) and `visuals` (`id`, `scene`, `start`: a panel starts with the first spoken line after it). The player and video skills read it.

Lines of four words or fewer ("Wait.", "Get down!") come out garbled when Chatterbox says them alone (Drama 3 says them well and needs none of this), so `tts-voice` says each at the end of a carrier sentence and cuts it out (its "Short lines" section has the measurements). When no clean cut comes in three takes, the line goes to the character's cast Inworld voice, with the steering and delivery the kit's reference for that emotion was made with, and the clip's padding is trimmed. That needs `INWORLD_API_KEY` and the `inworld-tts` skill beside this one (or `STORYTIME_INWORLD`), and costs a few characters per line. `--short inworld` sends every short line to Inworld from the start (exact delivery, about 30 characters a line); `--short raw` turns the carrier off. The dry run counts short lines and where they go. Short clips made before this change render again once.

`--verify` transcribes every clip with whisper.cpp (`~/.cache/narrate/whisper`, which the `narrate` skill's `scripts/narrate.mjs setup --whisper` puts there; set `STORYTIME_WHISPER` for another), padded with a second of silence each side, since whisper hears nothing in a bare half-second clip. It lists lines where less than 80% of the words were heard, or two or more extra words were (a stray syllable in front of a line), in `audio/verify.json`. Render those again with a new take: `--redo L0030,L0410`. A line that fails twice usually needs rewording in `story.json` (spell out a name, split a long sentence), then a rebuild of the screenplay.

Before rendering, make sure every speaking character has `voices/<slug>/voice-kit.json`; the dry run stops and names any that lack one. If any do, call the Skill tool with `voice-kit` for the story folder first. It takes every reference the library already has for free and bills Inworld only for the missing ones, which its `--dry-run` lists. A character with no voice kit stops the render with its name. `--fallback-voice default` (the model's own voice) or `--fallback-voice <ref.wav>` skips the kit for every character without one; use it only when the user asks.

Chatterbox takes about 11 seconds per one- or two-sentence line on `--mps` (what the default `--auto` picks on Apple Silicon), so a five-minute chapter takes about ten minutes; Drama 3 takes about half the length of the audio. Run it in the background. Whisper mishears names and homophones ("Oyelaran", "their" for "there"), so listen to a flagged line before redoing it more than once. Offer the user the chapter MP3s and the count of lines `--verify` flagged.

## Tips

- Short lines (one or two sentences) per tag produce better pacing and keep each synthesis call fast
- Split long narration into multiple `[NARRATOR]` lines
- Use `--pause 600` for bedtime stories (slower pace)
- Use `--pause 250` for rapid dialogue scenes
