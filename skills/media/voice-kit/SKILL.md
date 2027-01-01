---
name: voice-kit
description: Fill a story's voices/ folder with the reference recordings tts-voice clones from (with Drama 3 or Chatterbox), one per character per emotion, using each character's cast Inworld voice. Reads a screenplay's story.json for the emotions each character speaks with and casting-options.json for the chosen voice, takes each reference from the shared voice library through the inworld-tts skill (made at Inworld only the first time any story needs it), then writes voices/<slug>/<emotion>.wav, a voice-kit.json per character and a listening page. Use when a story needs its voice references made or remade, when the user asks for emotional voice references, a voice kit, or reference WAVs for Drama 3 or Chatterbox from Inworld voices, or when storytime or graphic-novel needs voices/ before rendering dialogue.
---

# Voice kit

A cloned line takes its mood from the reference recording: an excited reference makes every line excited, a sad one slows every line. So each character gets one reference per emotion they speak with, all made from the same Inworld voice reading the same neutral script, steered into each mood. `tts-voice` then renders the whole story locally from these files, picking the reference by each line's emotion: with Drama 3 on an Apple Silicon Mac that has it set up, else with Chatterbox. The same references serve both.

The references themselves live in the shared voice library (`~/.config/voice-kit/inworld/<Voice>/<emotion>.wav`), which `inworld-tts` fills (see its "Inworld references, Chatterbox renders" section) and `tts-voice` catalogs alongside voices from other sources. This skill asks the library for each character's voice and emotions, so a voice and mood any earlier story already used costs nothing, and copies the files into the story so the story folder stands on its own.

## Prerequisites

- Node 20 or newer and `ffmpeg` (with `ffprobe`).
- The `inworld-tts` skill installed beside this one; `scripts/voice-kit.mjs` calls `../inworld-tts/scripts/inworld-tts.sh`. Set `VOICE_KIT_INWORLD` to use a copy elsewhere.
- An Inworld API key in `INWORLD_API_KEY`, only when the library lacks a reference. The script reports that name when it is missing, and still copies everything the library has; never write the key to a file.
- On Windows it starts from PowerShell, cmd or Git Bash. It runs the Inworld script with Python directly (`python3`, else the `py` launcher), so no bash is needed for this skill.

Resolve `scripts/voice-kit.mjs` from this skill folder.

## 1. Find the voices

The story folder holds `story.json` (from the `screenplay` skill). Each character's voice comes from `casting/casting-options.json`: the voice label in its `chosen` entry, looked up in that round (format in the screenplay skill's `references/story-format.md`). Before casting exists, or to override it, pass `--voice <slug>=<InworldVoiceId>` per character. Only characters with spoken lines need a voice.

Without a story, pass `--voice` for each voice and `--emotions neutral,sad,...`; the folder then only holds the output.

## 2. Check the plan

```bash
node <skill-folder>/scripts/voice-kit.mjs stories/<slug> --dry-run
```

It lists every reference the story needs (each speaker gets `neutral` plus every emotion their lines use) and, for each, whether it comes from the library or must be made at Inworld, with the characters to be billed. About 200 characters per new reference; Inworld TTS-2 costs about $25 per million characters, so even a new cast costs cents. References already in the story are skipped, unless the character was recast to another voice.

## 3. Make the references

```bash
node <skill-folder>/scripts/voice-kit.mjs stories/<slug>
```

It writes `voices/<slug>/<emotion>.wav` (mono, 24 kHz), `voices/<slug>/voice-kit.json` and `voices/index.html`. Rerun after a failure to retry only the missing files. `--only <slug>` limits it to one character, `--emotions a,b` replaces the story's list. `--force` remakes the references at Inworld (billed) and replaces the library copies, so later stories get the new take too; use it when the user disliked a reference. `--script "..."` reads a different script; those references sit in their own library subfolder and never replace the shared ones.

The emotions are `neutral`, `warm`, `happy`, `excited`, `sad`, `angry`, `afraid` and `whisper`. Their steering lives in `STEERING` in the inworld-tts skill's `scripts/inworld_tts.py`; an unknown emotion stops the run before anything is billed.

## 4. Check the references

- Each file runs about 9 to 16 seconds. The library warns under 5 seconds; 8 to 12 clones best.
- Transcribe each file when whisper.cpp is available (the `narrate` skill puts one in `~/.cache/narrate/whisper` with `scripts/narrate.mjs setup --whisper`; convert to 16 kHz first). Each should read the script and nothing else; a steering tag read aloud means the tag was not recognised, so change its wording in `STEERING` and rerun that file with `--only <slug> --emotions <emotion>` (changed steering is remade by itself).
- Mood: compared with `neutral`, `excited` should be higher (about 40 Hz in a measured case), `sad` slower (about a third) and `warm` a little slower (15 to 25%). A milder warm cue ("say warmly, with gentle affection") came out sounding neutral after cloning, so keep the strong one. Offer the user `voices/index.html` (open it as a file, no server) to listen to the rest; only they can judge whether `whisper` whispers and `angry` sounds angry.

## Short lines

Drama 3 says short lines well. Chatterbox renders lines of four words or fewer badly from any reference ("Wait." came back as "Ifwit." in most takes), so the renderer does not rely on the kit alone for them. `tts-voice` says each short line at the end of a carrier sentence and cuts it out, and when that fails `storytime` says the line at Inworld with the kit's `voice`, `model` and the `steering` and `delivery` of the reference for the line's emotion. Keep those fields as this skill writes them: a kit edited by hand or made from a recording (no Inworld `voice`) has no Inworld route, and such a line stops with the error. A longer reference does not help; the reference sets voice and mood, not how well Chatterbox copes with a short text.

## voice-kit.json

```json
{
  "version": 1, "character": "ROSA", "slug": "rosa-vance",
  "engine": "inworld", "voice": "Luna", "model": "inworld-tts-2",
  "script": "default",
  "references": {
    "neutral": {"file": "neutral.wav", "steering": null, "delivery": "stable", "seconds": 10.0,
                "library": "<library>/Luna/neutral.wav", "transcript": "Please bring the yellow folder, ..."},
    "sad": {"file": "sad.wav", "steering": "[say sadly, ...]", "delivery": "balanced", "seconds": 15.7,
            "library": "<library>/Luna/sad.wav", "transcript": "Please bring the yellow folder, ..."}
  }
}
```

A renderer picks `references[line.emotion]`, falling back to `neutral`, and reads the story's own copy (`file`); `library` records where it came from, and `transcript` the exact words it reads, which Drama 3 needs. Kits made before `transcript` existed still work: `tts-voice` finds the words in the voice library, or transcribes the file once. For a short line it sends to Inworld, it uses `voice`, `model`, and that reference's `steering` and `delivery`.

## Report

Give the folder, each character's voice and emotions with file lengths, which came from the library and which were made, the Inworld characters billed, anything that failed or read a tag aloud, and the path of `voices/index.html`. Offer the next step: rendering the dialogue with storytime.
