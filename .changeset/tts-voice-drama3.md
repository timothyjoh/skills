---
"timothyjoh-skills": minor
---

tts-voice: Fish Audio Drama 3 is a second local voice-cloning engine, and the first choice for reference voices on an Apple Silicon Mac that has it set up. `--engine auto|drama3|chatterbox` picks one (`TTS_VOICE_ENGINE` sets a machine's default), `--which-engine` says what auto would use and why. Under auto, Chatterbox takes over when Drama 3 cannot run, cannot load or fails a clip twice, always after the Drama 3 process has ended; a named engine never falls back. The reference's exact words come from the voice library card, the voice kit or `--ref-text`, or are transcribed once. Batch results name the engine of every clip. Drama 3's licence is free for non-commercial use and for commercial use under USD 500,000 of annual revenue; SKILL.md says when to choose Chatterbox (MIT) instead.

storytime: new stories render with Drama 3 where it can run. Clips made before this are kept, a character already voiced by Chatterbox stays on it, and `--engine drama3` renders a story again. The manifest records each clip's engine, and a run warns when one character has clips from both. A dry run no longer deletes outdated clips.

voice-kit: `voice-kit.json` keeps the words each reference reads (`transcript`). `voice_library.py add` no longer gives a recording another one's script.

narrate-doc and browser-tour always use Chatterbox.
