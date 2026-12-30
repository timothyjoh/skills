# Voice library format

The shared folder of reference recordings `tts-voice` clones from, from any source. `scripts/voice_library.py` reads it; makers (the `inworld-tts` skill, `voice_library.py add`, or any future engine) write to it. A maker that follows this page shows up in `list` and resolves with `path` and `tts-voice.sh --voice` without changes here.

## Layout

Root: `$VOICE_LIBRARY`, default `~/.config/voice-kit` under the user's home on every machine (`C:\Users\<name>\.config\voice-kit` on Windows).

```text
<root>/
  <source>/<voice>/<emotion>.wav    one reference per mood
  <source>/<voice>/voice.json       the voice's card
  <source>/<voice>/<lang>/          the same voice in another language: <emotion>.wav and its own voice.json
  <dir>/<name>.wav                  flat legacy folder (such as _supercuts): neutral only, no card
  voices.html                       listening page, written by `voice_library.py page`
  inworld-voices.yaml               Inworld casting catalog, written by `inworld-tts --catalog`
```

Files at the root are not voices; the scanner reads folders only.

- `<source>` names where the voice came from, in lower case: `inworld`, `recorded`, `elevenlabs`, `qwen`, `kokoro`. One folder per source keeps two voices with the same name apart (`inworld/Luna`, `recorded/Luna`).
- `<voice>` is the source's own name or ID for the voice, as its engine spells it.
- `<emotion>` is one of `neutral`, `warm`, `happy`, `excited`, `sad`, `angry`, `afraid`, `whisper`, or another lower-case word a story uses. Every voice should have `neutral`.
- WAVs are mono, 24 kHz, about 8 to 16 seconds of one speaker with no music or other voices. Chatterbox reads only about the first 10 seconds.
- `<lang>` is a lower-case primary language subtag (`ja`, `es`, `yue`): the voice speaking a language other than the one its own folder's references speak. Its card has the same fields; fields it leaves out (gender, tags) come from the voice's card. Other subfolders, such as a maker's `script-<hash>/` for a custom script, are not cataloged.
- Write a WAV to `<emotion>.wav.part.wav` first and rename it, so a half-written file is never read. The scanner skips `.part.wav`.

## voice.json

```json
{
  "version": 1,
  "source": "inworld",
  "voice": "Luna",
  "language": "en-us",
  "gender": "female",
  "age": "middle_aged",
  "accent": "American",
  "tags": ["calm", "soft-spoken"],
  "description": "A calm, relaxing American voice ... sleep stories.",
  "origin": "Inworld TTS system voice, synthesized by the inworld-tts skill",
  "license": "Inworld terms of service",
  "script": "Please bring the yellow folder, ...",
  "references": {
    "neutral": {"file": "neutral.wav", "seconds": 10.0, "made": "2026-12-14",
                "model": "inworld-tts-2", "steering": null, "delivery": "stable", "chars": 172},
    "sad": {"file": "sad.wav", "seconds": 15.7, "made": "2026-12-14",
            "model": "inworld-tts-2", "steering": "[say sadly, ...]", "delivery": "balanced", "chars": 224}
  }
}
```

| Field | Required | Meaning |
|---|---|---|
| `version`, `source`, `voice` | yes | `source` and `voice` match the folder names. |
| `language`, `gender`, `age`, `accent`, `tags`, `description` | no | What `list` filters and searches. `language` is what the references speak, a BCP-47 tag in lower case; `gender` is `male`, `female` or `neutral`. |
| `native_language` | no | The voice's own language when its references speak another (a Japanese voice reading the English script). |
| `origin` | strongly advised | Where the voice came from and, for a real person, that they agreed to be cloned. |
| `license` | no | Terms that limit use, when known. |
| `script` | strongly advised | The exact words the references read, when they all read the same script. Drama 3 clones from a recording and its words. |
| `references.<emotion>.script` | no | The words of one reference that reads something else, or `null` when they are unknown. It wins over `script`; unknown words are transcribed when Drama 3 first needs them. |
| `used_in` | no | Projects that use the voice: a list of `{"project", "role", "clips"}`. The listening page groups rows by `project`. |
| `references.<emotion>.file`, `.seconds` | yes per WAV | Other keys are the maker's recipe (model, steering, seed, source file) and are kept as written. |

A WAV without a card, or without an entry in `references`, still lists and resolves; its length is read from the file. Makers may add fields; readers ignore what they do not know.

## Makers

- `inworld-tts` writes `inworld/<VoiceId>/` (English script) and, with `--language`, `inworld/<VoiceId>/<lang>/`, filling the card from its voice catalog and remaking a reference only when its recipe (model, steering, delivery) changed.
- `voice_library.py add FILE --source S --voice V [--emotion E] [--lang L] [--trim N] [--origin ...]` imports any recording or another engine's output: it converts to mono 24 kHz, keeps the first N seconds if asked, and merges the card.
