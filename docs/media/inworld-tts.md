## What it does

`inworld-tts` turns text into an MP3 or WAV through Inworld's cloud API. It uses Realtime TTS-2 by default, and you can pick from more than 400 built-in voices in 37 locales. A local catalog lists every voice with its tags (`gravelly`, `posh`, `announcer-style`), gender, age group, locale and a short description, so the agent can find "an elderly British narrator" or "a young Mexican Spanish voice" without guessing names.

The defining constraint: every synthesis call is billed (about $25 per million characters on TTS-2, roughly $1.50 per hour of audio), while voice lookups and preview clips are free. The agent searches and previews first and gives you an estimate before long runs.

## When to reach for it

The agent reaches for it when you ask for Inworld, a premium or cloud voice, a voice in another language, a specific accent or character from a large catalog, or delivery steered with tags such as `[whisper]`. You can also type `/inworld-tts`. For free offline speech or a voice cloned from your own reference WAV, use [tts-voice](./tts-voice.md). For a voiceover with word timings for a video, use [narrate](./narrate.md).

## Prerequisites

An Inworld account and an API key from the API Keys page of the [Inworld Portal](https://platform.inworld.ai/), exported as `INWORLD_API_KEY` (the Base64 credentials, as copied). `python3`. `ffmpeg` is optional and joins MP3 chunks for long text.

## The voice catalog

`references/inworld-voices.json` holds Inworld's system voices and the date they were fetched. Each voice keeps its tags (how it sounds), its use-case categories (such as `healthcare` or `interactive_media`) and a description of its best uses. `--list-voices` filters by locale, gender, age, tags, category or free words in the description, and `--long` prints the description and categories; `--preview VOICE` saves Inworld's free sample clip. When Inworld adds or removes voices, `--refresh-voices` rewrites the file and prints what changed. Your own cloned or designed voices are never written to the file, because it ships in a public repo; `--list-voices --live` shows them.

## Inworld references, Chatterbox renders

The cheaper way to voice a lot of English lines. Inworld speaks a short, neutral reference script once per voice and mood (neutral, warm, happy, excited, sad, angry, afraid, whisper), and the local [tts-voice](./tts-voice.md) skill (Drama 3 or Chatterbox) clones the voice and its mood for every line, for free. A reference costs well under a cent; a full 10,000-word story on Inworld costs about $1.40 per pass, and every retake is paid again.

The references go into the shared voice library kept by [tts-voice](./tts-voice.md), at `~/.config/voice-kit/inworld/<Voice>/<emotion>.wav`, next to voices from other sources (set `VOICE_LIBRARY` to move it). Nothing is made ahead of time: the first time a story or a one-off job asks for a voice in a mood, Inworld makes it; after that, every story reuses the file. `--reference Luna --emotion sad` prints a file's path (making it first if needed), `--dry-run` says what would be billed, and the library's `list` shows what is there. [voice-kit](./voice-kit.md) uses this library for screenplay stories.

## Steering

On TTS-2, an instruction in square brackets, such as `[say slowly with a trembling voice]`, changes how the words after it are spoken and stays in force until the next instruction or `[reset]`. Sounds such as `[laugh]` or `[sigh]` play once. Text longer than one request (2,000 characters) is split into chunks, and the instruction in force carries into each new chunk.

## Common questions

**It says `INWORLD_API_KEY is not set`, or Inworld rejects the key with 401.**
Make a key on the Inworld Portal and export it in your shell. A 401 means the key was deleted or disabled.

**A voice I used before returns `Unknown voice`.**
Inworld removed it. On 2026-11-29 the refresh found 305 new voices and 7 removed, Elizabeth and Julia among them; Olivia and Zoe now stand in for those two. For any other missing voice, run `--refresh-voices` and search for a close match.

**Why didn't it make a new reference when I asked again?**
The library already had it, which is the point. A reference is remade only when its recipe changes (another model, or new steering for that emotion) or when you pass `--force`, for example after you disliked a take.

**Does it work for other languages?**
Inworld does, but the local Chatterbox model is English only, so the reference route is for English voices. Synthesize other languages directly. Any voice, a Japanese one included, can still read the English reference script for cloning. `--reference Hina --language ja` keeps the same references in Japanese, in the voice's `ja/` folder, for when a project needs them; English, Japanese and Russian have built-in scripts, and another language needs a `--script` once.

**Is there a list of every voice I can browse while casting?**
`--catalog` writes `~/.config/voice-kit/inworld-voices.yaml`: every English voice, then Spanish, Italian, Japanese, Chinese, Korean, Portuguese, French, German, Norwegian, Swedish and Russian, each with tags, description, your shortlist and notes, and the moods already in your voice library. `--lang` picks other languages. Rewrite it after refreshing the voices or making references.

**Can it use the 1.5 models?**
Yes, with `--model inworld-tts-1.5-max` or `inworld-tts-1.5-mini`, but Inworld has deprecated them. `--model inworld-tts-2-flash` is the cheaper, faster option; it ignores instructions and still plays sounds.

## It's working if

- `--list-voices --lang EN_GB --tag narrative` lists voices such as Ronald and Winston, with the cache date on stderr.
- A short line produces an MP3 and prints the billed character count.
- Long text prints a chunk counter and comes back as one file, with the last sentence present and no tags read aloud.
- With no key set, it stops with the variable's name instead of a stack trace.
- `--catalog` writes `inworld-voices.yaml` beside the voice library and says how many voices and locales it holds.
- `--reference Luna --emotion neutral` prints a path under the library and says `made` the first time and `in library` after that, with nothing billed the second time.
