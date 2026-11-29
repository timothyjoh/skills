## What it does

`inworld-tts` turns text into an MP3 or WAV through Inworld's cloud API. It uses Realtime TTS-2 by default, and you can pick from more than 400 built-in voices in 37 locales. A local catalog lists every voice with its tags (`gravelly`, `posh`, `announcer-style`), gender, age group, locale and a short description, so the agent can find "an elderly British narrator" or "a young Mexican Spanish voice" without guessing names.

The defining constraint: every synthesis call is billed (about $25 per million characters on TTS-2, roughly $1.50 per hour of audio), while voice lookups and preview clips are free. The agent searches and previews first and gives you an estimate before long runs.

## When to reach for it

The agent reaches for it when you ask for Inworld, a premium or cloud voice, a voice in another language, a specific accent or character from a large catalog, or delivery steered with tags such as `[whisper]`. You can also type `/inworld-tts`. For free offline speech or a voice cloned from your own reference WAV, use [tts-voice](./tts-voice.md). For a voiceover with word timings for a video, use [narrate](./narrate.md).

## Prerequisites

An Inworld account and an API key from the API Keys page of the [Inworld Portal](https://platform.inworld.ai/), exported as `INWORLD_API_KEY` (the Base64 credentials, as copied). `python3`. `ffmpeg` is optional and joins MP3 chunks for long text.

## The voice catalog

`references/inworld-voices.json` holds Inworld's system voices and the date they were fetched. Each voice keeps its tags (how it sounds), its use-case categories (such as `healthcare` or `interactive_media`) and a description of its best uses. `--list-voices` filters by locale, gender, age, tags, category or free words in the description, and `--long` prints the description and categories; `--preview VOICE` saves Inworld's free sample clip. When Inworld adds or removes voices, `--refresh-voices` rewrites the file and prints what changed. Your own cloned or designed voices are never written to the file, because it ships in a public repo; `--list-voices --live` shows them.

## Steering

On TTS-2, an instruction in square brackets, such as `[say slowly with a trembling voice]`, changes how the words after it are spoken and stays in force until the next instruction or `[reset]`. Sounds such as `[laugh]` or `[sigh]` play once. Text longer than one request (2,000 characters) is split into chunks, and the instruction in force carries into each new chunk.

## Common questions

**It says `INWORLD_API_KEY is not set`, or Inworld rejects the key with 401.**
Make a key on the Inworld Portal and export it in your shell. A 401 means the key was deleted or disabled.

**A voice I used before returns `Unknown voice`.**
Inworld removed it. On 2026-11-29 the refresh found 305 new voices and 7 removed, Elizabeth and Julia among them; Olivia and Zoe now stand in for those two. For any other missing voice, run `--refresh-voices` and search for a close match.

**Can it use the 1.5 models?**
Yes, with `--model inworld-tts-1.5-max` or `inworld-tts-1.5-mini`, but Inworld has deprecated them. `--model inworld-tts-2-flash` is the cheaper, faster option; it ignores instructions and still plays sounds.

## It's working if

- `--list-voices --lang EN_GB --tag narrative` lists voices such as Ronald and Winston, with the cache date on stderr.
- A short line produces an MP3 and prints the billed character count.
- Long text prints a chunk counter and comes back as one file, with the last sentence present and no tags read aloud.
- With no key set, it stops with the variable's name instead of a stack trace.
