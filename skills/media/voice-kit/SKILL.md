---
name: voice-kit
description: Make the reference recordings Chatterbox clones from, one per character per emotion, using each character's cast Inworld voice. Reads a screenplay's story.json for the emotions each character speaks with and casting-options.json for the chosen voice, then writes voices/<slug>/<emotion>.wav, a voice-kit.json per character and a listening page. Use when a story needs its voice references made or remade, when the user asks for emotional voice references, a voice kit, or reference WAVs for Chatterbox from Inworld voices, or when storytime or graphic-novel needs voices/ before rendering dialogue.
---

# Voice kit

Chatterbox copies the mood of its reference recording into every line it renders: an excited reference makes every line excited, a sad one slows every line. So each character gets one reference per emotion they speak with, all made from the same Inworld voice reading the same neutral script, steered into each mood. Chatterbox then renders the whole story locally from these files, picking the reference by each line's emotion.

## Prerequisites

- Node 20 or newer and `ffmpeg` (with `ffprobe`).
- The `inworld-tts` skill installed beside this one; `scripts/voice-kit.mjs` calls `../inworld-tts/scripts/inworld-tts.sh`. Set `VOICE_KIT_INWORLD` to use a copy elsewhere.
- An Inworld API key in `INWORLD_API_KEY`. The script fails with that name when it is missing; never write the key to a file.

Resolve `scripts/voice-kit.mjs` from this skill folder.

## 1. Find the voices

The story folder holds `story.json` (from the `screenplay` skill). Each character's voice comes from `casting/casting-options.json`: the voice label in its `chosen` entry, looked up in that round (format in the screenplay skill's `references/story-format.md`). Before casting exists, or to override it, pass `--voice <slug>=<InworldVoiceId>` per character. Only characters with spoken lines need a voice.

Without a story, pass `--voice` for each voice and `--emotions neutral,sad,...`; the folder then only holds the output.

## 2. Check the plan

```bash
node <skill-folder>/scripts/voice-kit.mjs stories/<slug> --dry-run
```

It lists every reference it will make (each speaker gets `neutral` plus every emotion their lines use), the voice and steering for each, and the characters of Inworld text it will send. About 180 characters per reference; Inworld TTS-2 costs about $25 per million characters, so a whole cast costs cents. References already on disk are skipped.

## 3. Make the references

```bash
node <skill-folder>/scripts/voice-kit.mjs stories/<slug>
```

It writes `voices/<slug>/<emotion>.wav` (mono, 24 kHz), `voices/<slug>/voice-kit.json` and `voices/index.html`. Rerun after a failure to retry only the missing files; `--force` remakes all of them, `--only <slug>` limits it to one character, `--emotions a,b` replaces the story's list, `--script "..."` replaces the reference script.

Steering per emotion (Inworld TTS-2 tags in front of the script; `neutral` uses the stable delivery and no tag):

| Emotion | Steering |
|---|---|
| warm | `[say with deep warmth and kindness, as if comforting a dear old friend]` |
| happy | `[say happily, smiling as you speak]` |
| excited | `[say excitedly, bursting with joy and energy]` |
| sad | `[say sadly, voice heavy with grief, close to tears]` |
| angry | `[say angrily, voice tight with fury]` |
| afraid | `[say fearfully, voice shaking]` |
| whisper | `[whisper]` |

## 4. Check the references

- Each file runs about 9 to 16 seconds. The script warns under 5 seconds; Chatterbox clones best from 8 to 12.
- Transcribe each file when whisper.cpp is available (the `narrate` skill keeps one in `~/.cache/narrate/whisper`; convert to 16 kHz first). Each should read the script and nothing else; a steering tag read aloud means the tag was not recognised, so change its wording and rerun that file with `--force --only <slug> --emotions <emotion>`.
- Mood: compared with `neutral`, `excited` should be higher (about 40 Hz in a measured case), `sad` slower (about a third) and `warm` a little slower (15 to 25%). A milder warm cue ("say warmly, with gentle affection") came out sounding neutral after cloning, so keep the strong one. Offer the user `voices/index.html` (open it as a file, no server) to listen to the rest; only they can judge whether `whisper` whispers and `angry` sounds angry.

## voice-kit.json

```json
{
  "version": 1, "character": "ROSA", "slug": "rosa-vance",
  "engine": "inworld", "voice": "Luna", "model": "inworld-tts-2",
  "script": "Please bring the yellow folder, ...",
  "references": {
    "neutral": {"file": "neutral.wav", "steering": null, "delivery": "stable", "seconds": 10.0},
    "sad": {"file": "sad.wav", "steering": "[say sadly, ...]", "delivery": "balanced", "seconds": 15.7}
  }
}
```

A renderer picks `references[line.emotion]`, falling back to `neutral`.

## Report

Give the folder, each character's voice and emotions with file lengths, the Inworld characters used, anything that failed or read a tag aloud, and the path of `voices/index.html`. Offer the next step: rendering the dialogue with storytime.
