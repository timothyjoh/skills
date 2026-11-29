---
name: inworld-tts
description: Paid cloud text-to-speech through the Inworld AI API (Realtime TTS-2 by default) with 400+ voices across 30+ language locales, searchable by tags, gender, age and accent, plus inline steering such as [whisper] or [say with quiet relief] and non-verbal sounds such as [laugh]. Use when the user asks for Inworld, a premium or cloud voice, a specific accent or character voice from a large catalog, voices in another language, steered or emotional delivery, or many distinct voices in one project. For free offline speech or a cloned voice from a reference WAV, use tts-voice; for a voiceover with word timings, use narrate.
metadata:
  hermes:
    tags: [tts, audio, voice, multi-voice, premium, cloud]
    related_skills: [tts-voice, narrate, storytime]
---

# Inworld TTS

Text in, MP3 or WAV out, through Inworld's cloud API. Every call costs money; previews and voice lookups are free.

## Setup

| What | Notes |
|---|---|
| `INWORLD_API_KEY` | The Base64 credentials from the API Keys page of the [Inworld Portal](https://platform.inworld.ai/), used as is. Never write the key into a file in this skill or a project. |
| `python3` | Standard library only. |
| `ffmpeg` | Optional. Joins MP3 chunks for text over about 1,800 characters; without it the script joins the bytes and warns. `ffprobe` checks durations. |

Resolve `scripts/inworld-tts.sh` from this skill folder, not the caller's working directory. If the key is missing, the script stops with `INWORLD_API_KEY is not set`; a 401 means the key was deleted or disabled. Report either to the user and stop, since only they can make a key.

## Quick start

```bash
scripts/inworld-tts.sh "Hello world"                              # Olivia, inworld-tts-2, mp3
scripts/inworld-tts.sh "I say, how dreadful!" --voice Craig
scripts/inworld-tts.sh "Hello" --voice Ronald -o /tmp/narration.mp3
echo "Long text..." | scripts/inworld-tts.sh --voice Rosalind     # stdin; long text is chunked
scripts/inworld-tts.sh "Hi" --format wav --delivery stable --speed 0.9
scripts/inworld-tts.sh "Quick reply" --model inworld-tts-2-flash  # cheaper, faster, no steering
scripts/inworld-tts.sh --preview Ambrose -o /tmp/ambrose.mp3      # free sample clip
```

The script prints the output path on stdout and the billed character count on stderr.

## Choosing a voice

The catalog lives in `references/inworld-voices.json`: every Inworld system voice with `voiceId`, `langCode`, `gender`, `ageGroup`, `tags`, `categories` and a `description`, plus the `fetchedAt` date. Search it rather than guessing:

```bash
scripts/inworld-tts.sh --list-voices --lang EN_GB --gender male --tag narrative
scripts/inworld-tts.sh --list-voices --search "audiobook" --long
scripts/inworld-tts.sh --list-voices --lang ES_MX --age young --json
scripts/inworld-tts.sh --list-voices --lang EN_US --category healthcare --tag calm --long
scripts/inworld-tts.sh --list-voices --live      # ask the API; includes the workspace's own voices
```

`--lang` matches a prefix (`EN` covers US, GB, AU, IN and more). `--tag` repeats and requires every tag. `--category` repeats and requires every use-case category, from Inworld's fixed set: `companions`, `developer_assistants`, `education_training`, `enterprise`, `healthcare`, `interactive_media`. `--search` requires every word somewhere in the ID, tags, categories or description. `--long` adds each voice's description and categories.

Tags describe the sound (`gravelly`, `breathy`, `posh`) and the accent; categories describe the use; the description usually names the best uses ("audiobooks, documentaries"). For a casting brief, filter by locale, gender and age first, then narrow with tags, a category, or `--search` on description words.

Run `--refresh-voices` when the cache is more than about two months old, when a voice from the cache returns `Unknown voice`, or when the user says Inworld added voices. It rewrites the cache, prints the voices added and removed, and keeps system voices only: the cache ships in a public repo, so workspace clones stay out of it.

When the voice matters (a lead character, a long narration), offer `--preview` clips of two or three candidates before paying for the full text.

### Key voices (English, from the 2026-11-29 catalog)

Inworld removed Elizabeth (professional, calm narrator) and Julia (quirky, high-pitched) in 2026. Olivia and Zoe stand in for them; when a user or an old cast file asks for either, use the stand-in and say so. Rosalind and Cordelia are the other narrator options, and Brick and Piper the other comic-relief options. Do not pick Imogen (en-GB, refined, articulate) even when her tags fit; Tim prefers not to use her. Use her only when the user asks for her by name.

| Voice | Locale | Tags | Good for |
|---|---|---|---|
| Olivia | en-GB, f | helpful, assured, cute | Default; narrator (stands in for Elizabeth) |
| Wendy | en-GB, f | posh, peaceful, pleasant | Posh British lead |
| Rosalind | en-GB, f | mature, warm, measured | Narrator (option; warmer and slower than Olivia) |
| Cordelia | en-GB, f, elderly | refined, composed, literary | Narrator (option), audiobooks |
| Beatrice | en-GB, f, elderly | rich, authoritative, graceful | Documentary narrator |
| Ronald | en-GB, m, elderly | confident, gravelly, narrative | Dramatic narrator |
| Ambrose | en-GB, m, elderly | distinguished, gentle, velvety | Audiobooks, grandfatherly stories |
| Craig | en-GB, m, elderly | posh, refined, articulate | Gentleman characters |
| Clive | en-GB, m | calm, amiable, polite | Butler, cordial |
| Deborah | en-US, f | warm, calm, peaceful | Professional, friendly |
| Evelyn | en-US, f | gentle, intimate, soothing | Soft, close delivery |
| Luna | en-US, f | calm, relaxing, soft-spoken | Sleep stories |
| Blake | en-US, m | rich, intimate, romantic | Audiobooks, romance |
| Carter | en-US, m | intense, motivational, announcer-style | Dramatic intros |
| Edward | en-US, m | emphatic, confident, streetwise | Street characters |
| Hades | en-US, m | commanding, gruff, narrative | Villains |
| Victor | en-US, m | ominous, sinister, enigmatic | Villains |
| Morgana | en-US, f | cold, calculated, icy | Villains |
| Zoe | en-US, f, young | upbeat, emotive, amiable | Comic relief (stands in for Julia) |
| Brick | en-US, m | playful, bombastic, booming | Comic relief (option; loud, male) |
| Piper | en-US, f | bright, playful, conversational | Comic relief (option), young characters |
| Pixie | en-US, f | cartoonish, high-pitched, squeaky | Cartoon characters |

Tim's shortlist: voices he likes. Reach for these when a cast needs an Irish, Scottish or Australian voice, a wistful or anime-style character, or simply variety beyond the table above:

| Voice | Locale | Tags | Good for |
|---|---|---|---|
| Aoife | en-IE, f, young | melodic, raspy, sunny | Warm Irish lead, explainers |
| Niamh | en-IE, f, young | breathy, lilting, gentle | Soft Irish narrator, audiobooks, meditation |
| Rebecca | en-Scottish, f | breathy, light, measured | Scottish narrator, tutorials |
| Sienna | en-AU, f, young | breathy, playful, airy | Romantic or sensual female lead, intimate scenes |
| Yuki | en-US, f, young | soft, melancholic, anime-style | Anime and game characters, wistful storytelling |

## Steering and sounds (TTS-2 only)

Put instructions in square brackets before the words they apply to, in English even when the text is not. An instruction stays in force until the next instruction or `[reset]`, across sentences and paragraphs:

```text
[say slowly with a trembling voice] I don't think we're alone in here. [reset] Anyway, the report is on your desk.
[whisper] Don't make a sound. [shouting] Run!
```

Recognized sounds play once where they are written and do not change the instruction: `[laugh]`, `[sigh]`, `[breathe]`, `[clear throat]`, `[cough]`, `[yawn]`, `[gasp]`, `[chuckle]` and others. `[shout]`, `[sing]` and `[mumble]` are instructions, not sounds. Tags are not spoken, but they are billed as characters.

`--reasoning` lets TTS-2 write its own instruction for each request (printed on stderr); `--reasoning-context "Narrator of a psychological thriller"` tells it the scene. An inline tag overrides it. `inworld-tts-2-flash` ignores instructions but still plays sounds.

`--delivery stable|balanced|creative` sets how varied TTS-2 is (default balanced). Use `stable` when the words must come out exactly as written.

## Long text

The API takes 2,000 characters per request. The script packs paragraphs, then sentences, into chunks of about 1,800, sends the previous chunk as context, repeats the instruction in force at the start of each new chunk, and joins the audio. A chunk counter goes to stderr.

## Cost

Inworld's On-Demand rates (checked 2026-11-29 on [inworld.ai/pricing](https://inworld.ai/pricing)): `inworld-tts-2` $25 and `inworld-tts-2-flash` $15 per million characters, about $1.50 and $0.90 per hour of audio. Paid plans lower the rate. The 1.5 models still answer but are deprecated.

Before a run over 20,000 characters, tell the user the estimate (characters × $25 / 1,000,000 on TTS-2). Ask before a run estimated over $2.

## Check the result

1. The script exits 0 and prints a path; the file is not empty.
2. `ffprobe` gives a positive duration, roughly one minute per 1,000 characters (slower voices and soft instructions run longer).
3. For chunked or steered output when playback or `whisper.cpp` is available, check that the last sentence is present and no tag was read aloud.

On `Unknown voice`, search the cache or run `--refresh-voices`, then retry once with a voice that exists. On 429 or 5xx the script retries twice by itself; after that, report the error with the voice, model and character count. Keep the input text so the run can be repeated.
