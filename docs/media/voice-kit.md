## What it does

`voice-kit` makes the recordings that `tts-voice` clones voices from: one per character for each emotion the character speaks with. Each character's chosen Inworld voice reads the same short, neutral script, steered into each mood (warm, sad, excited and so on). It takes them from the shared voice library (filled by [inworld-tts](./inworld-tts.md), cataloged by [tts-voice](./tts-voice.md)), so a voice and mood any earlier story used costs nothing, and copies them beside the story with a small JSON index and a page to listen to them.

The reason: a cloned line copies the mood of its reference. A sad reference makes every line sad, an excited one lifts every line. One reference per mood lets a local, free engine (Drama 3 on a Mac that has it set up, else Chatterbox) voice a whole story with the right feeling on each line, while Inworld is paid for only a few seconds per mood.

## When to reach for it

After a story has a screenplay and its characters have voices: the agent reaches for it when a story needs its voice references made, or when you ask for emotional references or a voice kit. You can also type `/voice-kit`. Without a story, give it Inworld voices and a list of emotions.

## Prerequisites

Node 20 or newer, `ffmpeg`, the [inworld-tts](./inworld-tts.md) skill installed beside it, and an Inworld API key in `INWORLD_API_KEY`. The key is needed only for a voice or mood the library does not have yet. It runs on macOS, Linux and Windows; on Windows, Python 3 is also needed (the `py` launcher is enough).

## Common questions

**Can I use voices I already have on another computer?**
Yes. Copy `~/.config/voice-kit` to the same place on the other computer (`C:\Users\<name>\.config\voice-kit` on Windows). Every voice and mood in it then works there with no key and no cost.

**What does it cost?**
Nothing for references the library already has. A new one is about 200 characters of Inworld text; at about $25 per million characters, a new cast of five with four moods each costs about ten cents, once.

**Which emotions does it make?**
`neutral` for every speaker, plus each emotion their lines use in `story.json`. You can replace the list for a run.

**Can I redo one reference?**
Yes. Rerun with `--force --only <character> --emotions <emotion>`; everything else is left alone. The new take also replaces the library copy, so later stories get it too. Stories that already copied the old one keep theirs.

**I recast a character. Do I have to force it?**
No. When a character's voice changed, the story's old references are replaced from the library (made at Inworld only if the new voice lacks them).

**Do short lines need a special reference?**
No. Drama 3 says them well. Chatterbox struggles with lines of a few words whatever the reference, so storytime handles them: it cuts each from a longer sentence, and says any that still fail with the character's Inworld voice, using the voice and mood steering recorded in `voice-kit.json`.

## It's working if

- `voices/<character>/` holds one WAV per emotion, each about 9 to 16 seconds, and a `voice-kit.json`.
- Each WAV reads the script and nothing else (no steering words read aloud).
- In `voices/index.html`, the sad reference sounds sad and the excited one sounds excited.
