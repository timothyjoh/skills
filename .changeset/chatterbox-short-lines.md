---
"timothyjoh-skills": minor
---

Short lines in Chatterbox. Said alone, lines of four words or fewer came out garbled in a test ("Hey!" as "Go on holiday!"; one-word lines heard right in 35 of 96 takes). tts-voice now says each one at the end of a carrier sentence and cuts it out at the longest pause (173 of 176 clean), with `--short auto|carrier|raw` and a per-job `short` key. storytime sends a short line with no clean cut to the character's cast Inworld voice, with the kit's steering for that emotion and Inworld's padding trimmed; `--short inworld` sends every short line there. `--verify` pads clips with silence before whisper and also flags lines with two or more extra words. voice-kit and inworld-tts say how their kits and voices serve short lines.
