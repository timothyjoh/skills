---
name: inworld-tts
description: Paid cloud text-to-speech through the Inworld AI API (Realtime TTS-2 by default) with 400+ voices across 30+ language locales, searchable by tags, gender, age and accent, plus inline steering such as [whisper] or [say with quiet relief] and non-verbal sounds such as [laugh]. Also keeps a shared local library of reference recordings for local cloning, one per Inworld voice per emotion, made the first time something needs them and reused after that, so a long English voiceover, audio drama or graphic-novel or film dialogue pays Inworld a few cents and renders free with tts-voice. Use when the user asks for Inworld, a premium or cloud voice, a specific accent or character voice from a large catalog, voices in another language, steered or emotional delivery, many distinct voices in one project, an Inworld voice as a reference WAV to clone, or a cheaper way to voice a lot of lines. For free offline speech from a WAV the user already has, use tts-voice; for a voiceover with word timings, use narrate.
metadata:
  hermes:
    tags: [tts, audio, voice, multi-voice, premium, cloud, voice-cloning]
    related_skills: [tts-voice, voice-kit, narrate, storytime]
---

# Inworld TTS

Text in, MP3 or WAV out, through Inworld's cloud API. Every call costs money; previews, voice lookups and references already in the voice library are free.

For more than a few lines of English, the cheaper route is usually [Inworld references, Chatterbox renders](#inworld-references-chatterbox-renders): Inworld speaks a ten-second reference once per voice and mood, and `tts-voice` voices every line from it locally, with Drama 3 on a Mac that has it set up and Chatterbox elsewhere. What this section says of Chatterbox holds for both, except where `tts-voice` says otherwise.

## Setup

| What | Notes |
|---|---|
| `INWORLD_API_KEY` | The Base64 credentials from the API Keys page of the [Inworld Portal](https://platform.inworld.ai/), used as is. Never write the key into a file in this skill or a project. |
| `python3` | Standard library only. On Windows the `py` launcher also works. |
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

## Inworld references, Chatterbox renders

Chatterbox (the `tts-voice` skill) clones any voice from a short WAV and copies the reference's mood into every line it speaks: a sad reference makes every line sad. So Inworld only has to speak one fixed, neutral ten-second script per voice, once per mood, steered into that mood. Chatterbox then renders every line locally for free, picking the reference by the line's emotion. Rerenders and retakes stay free.

What it saves, on TTS-2 at $25 per million characters: a reference is about 170 to 230 characters (well under a cent). A 10,000-word story is about 55,000 characters, so about $1.40 per full pass on Inworld, paid again for every retake. A cast of five with four moods each is about 4,000 characters, about $0.10, paid once and reused by every later story with the same voices.

Use this route when the text is English (the local Chatterbox model is English only), runs to more than a few lines or will be revised, and the user does not need Inworld's own per-line steering or sounds such as `[laugh]` (Chatterbox ignores tags). For a single short line, or when the user wants Inworld's exact delivery, synthesize directly. Chatterbox garbles lines of a few words said alone, so `tts-voice` cuts them from a carrier sentence and `storytime` sends any it still cannot say to the cast Inworld voice (see the `tts-voice` "Short lines" section).

### The library

References go into the shared voice library that the `tts-voice` skill catalogs, alongside voices from other sources (recordings, other engines). Inworld's share is `~/.config/voice-kit/inworld/` (set `VOICE_LIBRARY` to move the whole library):

```text
~/.config/voice-kit/inworld/
  Luna/
    neutral.wav  sad.wav  excited.wav     # mono 24 kHz, about 9 to 16 s
    voice.json                            # card: catalog fields, plus model, steering, seconds, chars, date per file
    ja/neutral.wav  ja/happy.wav          # --language ja: the same script in Japanese, with its own card
    script-1a2b3c4d/neutral.wav           # only when a custom --script was asked for
```

Never pre-make references for the whole catalog or a whole cast "just in case". Ask the library for the voice and emotions the job needs; it makes only those it lacks, and it makes each one only once:

```bash
python3 <tts-voice-folder>/scripts/voice_library.py list --source inworld   # what exists already (free)
scripts/inworld-tts.sh --reference Luna --emotion neutral,sad --dry-run   # what it would make and bill
scripts/inworld-tts.sh --reference Luna --emotion neutral,sad     # prints one path per emotion
scripts/inworld-tts.sh --reference Luna --emotion sad --json      # one JSON line each: path, status, steering, seconds, chars
```

`status` is `library` (free, already there), `made`, or `remade`. A reference is remade only when its recipe changed: another `--model`, or new steering or delivery for that emotion in `STEERING` (`scripts/inworld_tts.py`). `--force` remakes it anyway, for example after the user disliked a take. A WAV dropped into a voice's folder by hand is trusted as is. The card takes language, gender, age, tags and description from `references/inworld-voices.json`, so Inworld voices are searchable in the library like any other; the format is in the `tts-voice` skill's `references/voice-library.md`. References outlive the catalog: a voice Inworld removes still clones from its library file.

### References in other languages

Without `--language`, every voice reads the English script, Japanese and Spanish voices included: those are the references Chatterbox can clone, since the local model is English only. `--language ja` makes the same references in that language instead. The voice reads `REFERENCE_SCRIPTS["ja"]` (the same script, translated), Inworld is told the language, and the files go to `<Voice>/ja/` with their own card:

```bash
scripts/inworld-tts.sh --reference Hina --language ja --emotion neutral,happy
python3 <tts-voice-folder>/scripts/voice_library.py path inworld/Hina/ja --emotion happy
```

Built-in scripts: English, Japanese and Russian. For another language, add a script to `REFERENCE_SCRIPTS` (about ten seconds read aloud, numbers written as words), or pass `--script` once with such a text: it becomes that language folder's script. Make other-language references when a project needs that language: for retakes that must match a voice, or a cloner that speaks it. The card's `language` is what the references speak; a voice reading another language keeps its own as `native_language`, so a Japanese voice's English references list as `en` with `native_language` `ja-jp`.

Then render with `tts-voice`, which finds library voices by name and emotion:

```bash
scripts/inworld-tts.sh --reference Luna --emotion sad      # once, if the library lacks it
<tts-voice-folder>/scripts/tts-voice.sh "I counted the coins three times." --voice inworld/Luna --emotion sad
```

For a screenplay story folder, run the `voice-kit` skill (call the Skill tool with `voice-kit`) instead: it asks this library for each character's cast voice and emotions, copies the files into the story's `voices/`, and `storytime` renders from there.

Emotions and their steering (TTS-2 tags ahead of the script; `neutral` uses the stable delivery and no tag): `neutral`, `warm`, `happy`, `excited`, `sad`, `angry`, `afraid`, `whisper`. To add one, add it to `STEERING` and check the result by ear after cloning, since a mild cue can survive Inworld and still clone as neutral.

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

For casting by eye, `--catalog` writes the cache as a YAML file at the voice library root (`~/.config/voice-kit/inworld-voices.yaml`, or the path given): voices grouped by locale, every English locale first, then common languages, each with gender, age, tags, categories, description, the notes below (shortlist, stand-ins, Imogen), and the moods it already has in the library. `--catalog --lang ES,PT` limits it to those language prefixes. Rewrite it after `--refresh-voices` or after making references, so its `library` moods stay current. The notes come from `CATALOG_NOTES` and `CATALOG_SHORTLIST` in `scripts/inworld_tts.py`; change them there when the tables below change.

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

Before a run over 20,000 characters, tell the user the estimate (characters × $25 / 1,000,000 on TTS-2). Ask before a run estimated over $2. For English text that long, offer the reference route above first, with both estimates.

## Check the result

1. The script exits 0 and prints a path; the file is not empty.
2. `ffprobe` gives a positive duration, roughly one minute per 1,000 characters (slower voices and soft instructions run longer).
3. For chunked or steered output when playback or `whisper.cpp` is available, check that the last sentence is present and no tag was read aloud.

For a reference, also check that it lasts about 9 to 16 seconds (the script warns under 5) and, when whisper.cpp is available, that it reads the script and no steering words. Only the user can judge whether the mood came through, so offer the file to listen to.

On `Unknown voice`, search the cache or run `--refresh-voices`, then retry once with a voice that exists. On 429 or 5xx the script retries twice by itself; after that, report the error with the voice, model and character count. Keep the input text so the run can be repeated.
