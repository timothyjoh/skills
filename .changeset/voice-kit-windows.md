---
"timothyjoh-skills": patch
---

`voice-kit`, `casting` and `storytime`'s story folders now run on Windows from PowerShell, cmd or Git Bash. They start the Inworld script with Python directly and `tts-voice` with Git's own bash, where before they could start WSL's, which has none of the tools. `inworld-tts` no longer needs a command called `python3`, and `storytime --verify` finds whisper.cpp on Windows. The pages `casting` and `story-player` write now use `/` in their links on Windows.
