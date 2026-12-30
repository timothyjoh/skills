# Story format

The shared files of a story project. `screenplay` writes `story.json`; every later skill (voice, panels, player, video) reads it. Line IDs tie them together: a panel names the lines it shows, the audio timeline gives each line's start and end, and the player and video match the two.

## Contents

- [Story folder](#story-folder)
- [story.json](#storyjson)
- [Lines](#lines)
- [Emotion and intensity](#emotion-and-intensity)
- [Generated files](#generated-files)
- [Changing a story after audio exists](#changing-a-story-after-audio-exists)
- [project.json](#projectjson)
- [casting-options.json](#casting-optionsjson)

## Story folder

One folder per story. Files marked *planned* belong to skills not built yet; their shape may still change. A film made with `film-bible` uses the same folder: the bible comes first and its treatment becomes `source.md`, and the bible, shot and review files sit beside the story files. Their formats are in each skill's references (`bible-format.md`, `shots-format.md`, `review-format.md`).

| Path | Written by | Holds |
|---|---|---|
| `source.md` | screenplay | The source text as read, unchanged |
| `story.json` | screenplay | The screenplay as data: characters, scenes, lines. The source of truth. |
| `screenplay.fountain` | `build-screenplay.mjs` | The screenplay in Fountain, for people to read |
| `story.script` | `build-screenplay.mjs` | Tagged lines in storytime's script format |
| `chapters.json` | `build-screenplay.mjs` | Scenes grouped into chapters of about 5 minutes |
| `project.json` | graphic-novel (*planned*) | Stage status and choices |
| `casting/casting-options.json` | casting (*planned*) | Every actor and voice option explored |
| `voices/<slug>/` | voice-kit | One reference WAV per emotion, `voice-kit.json`; `voices/index.html` to listen |
| `characters/<slug>/` | character-sheet | Character file, sheets, `prompts.json` |
| `audio/lines/<line-id>.wav`, `audio/<chapter-id>.mp3` | storytime | One clip per spoken line; one MP3 per chapter |
| `timeline.json` | storytime | Per chapter: each line's `start` and `end`, each panel's `start`, in seconds |
| `panels/identities.json` | story-panels | Per character a picture-ready description, outfits and seed; per scene a setting |
| `panels/<style>/<line-id>.png` | story-panels | One panel per visual line (`<style>-vertical/` for 9:16), `panels.json` with each call |
| `player/` | story-player | `index.html` and one page per chapter |
| `video/` | story-video (*planned*) | Ken Burns videos |
| `bible.json` | film-bible | The film bible as data: characters, world rules and palette, story spine and beats, production engines |
| `bible.md`, `world.txt`, `constants.txt`, `playbook.txt` | `build-bible.mjs` | The bible to read; the six world rules and each character's constant line, pasted into every generation; the standing rules |
| `treatment.md`, `story-characters.json` | `build-bible.mjs` | The story as prose for screenplay to adapt; the characters in story.json's shape for screenplay, character-sheet and casting |
| `shots/shots.json` | shot-prompts | The shot list: per shot a frame, camera, moments, dialogue, sound and seconds |
| `shots/prompts/<shot-id>.frame.txt`, `.video.txt`, `shots/manifest.json`, `shots/shots.md` | `build-shots.mjs` | A start-frame prompt and a video prompt per shot; per shot its frame, reference sheets and voice clips; the shot table |
| `shots/frames/<shot-id>.png`, `shots/clips/<shot-id>.mp4` | shot-prompts | Start frames and generated clips |
| `review/<version>/` | cut-review | Frames, contact sheets, `cuts.json`, transcript and `lines.json` from `prepare-cut.mjs`; `notes.json`; `notes.md` and `fix-list.txt` from `build-review.mjs` |
| `review/versions.json`, `review/versions.md` | cut-review | Every cut with what changed and the lesson it taught |

Never edit the generated files by hand. Change `story.json` and run the builder again.

## story.json

```json
{
  "version": 1,
  "title": "The Night Bakery",
  "source": {"file": "source.md", "kind": "fiction", "author": "A. Example", "url": "https://example.com/the-night-bakery"},
  "adaptation": "dramatized",
  "wpm": 150,
  "characters": [
    {
      "id": "NARRATOR", "name": "Narrator", "slug": "narrator", "role": "narrator",
      "summary": "Wry, warm storyteller voice."
    },
    {
      "id": "ROSA", "name": "Rosa Vance", "slug": "rosa-vance", "role": "main",
      "summary": "Young baker, saving every coin to buy back her late father's oven.",
      "facts": [
        {"text": "Flour to the elbows", "quote": "floured to the elbow", "where": "para 4"},
        {"text": "About 22", "invented": true}
      ],
      "outfits": [
        {"id": "default", "text": "She wears a white apron over a short-sleeved blue cotton dress."}
      ]
    }
  ],
  "scenes": [
    {
      "id": "S01",
      "heading": "INT. VANCE BAKERY - DAY",
      "summary": "Rosa counts the till after closing.",
      "cast": {"ROSA": "default"},
      "lines": [
        {"id": "L0010", "kind": "visual", "text": "A small bakery after closing. ROSA, at the counter, counts coins into neat stacks."},
        {"id": "L0020", "kind": "narration", "speaker": "NARRATOR", "text": "Two dollars and forty cents. That was all.", "emotion": "neutral", "intensity": "normal"},
        {"id": "L0030", "kind": "dialogue", "speaker": "ROSA", "text": "Two dollars and forty cents.", "direction": "under her breath", "emotion": "sad", "intensity": "heightened", "origin": "adapted"}
      ]
    }
  ]
}
```

Top level:

| Field | Required | Notes |
|---|---|---|
| `version` | yes | `1` |
| `title` | yes | |
| `source` | yes | `file`, `kind` (`fiction`, `news`, `blog`, `essay`, `transcript`, `other`), optional `author`, `url` |
| `adaptation` | yes | `dramatized` (scenes with dialogue) or `documentary` (a narrator carries the facts; people speak only their own quoted words) |
| `wpm` | no | Speaking rate for time estimates, default 150 |
| `characters` | yes | Every speaker, and every person who appears on screen |
| `scenes` | yes | In story order |

Character:

| Field | Required | Notes |
|---|---|---|
| `id` | yes | Capitals, digits and `_` (`ROSA`, `HARBOR_MASTER`). Used in tags and cues. |
| `name` | yes | Display name |
| `slug` | yes | Lower case with hyphens. Folder name under `characters/` and `voices/`. |
| `role` | yes | `narrator`, `main`, `supporting` or `minor`. Exactly one `narrator` when any line has kind `narration`. Someone seen but never heard is `minor` and still needs an outfit. |
| `summary` | yes | One or two sentences: who they are and how they sound |
| `facts` | no | Body and face for `character-sheet` (clothes go in outfits): `text`, then `quote` and `where` from the source, or `"invented": true`. `where` is `para N`, counting the source's body paragraphs from 1 after the title and byline. |
| `outfits` | no | `id` and `text`, where `text` is one sentence naming top, bottom, shoes and accessories with colours, true for every visual line of every scene that uses it and naming every garment those lines show, that `character-sheet` can drop into an identity block. Required for anyone in a scene's `cast`. Add `"changes_head": true` when the outfit also changes the head (a haircut, an injury, age), with the new look in its `text`; `character-sheet` then makes a new master instead of repainting below the chin. |
| `real_person` | no | `true` for a real, living or historical person. Their dialogue must have origin `quote`. |

Scene:

| Field | Required | Notes |
|---|---|---|
| `id` | yes | `S01`, `S02`, ... in order |
| `heading` | yes | A slug line: `INT.`, `EXT.`, `INT./EXT.` or `I/E`, a place, ` - `, a time (`DAY`, `NIGHT`, `CONTINUOUS`, ...) |
| `summary` | yes | One sentence |
| `cast` | yes | Character ID to outfit ID, for every character seen or heard in the scene except the narrator and voices with no body (characters with no outfits, such as a ship's computer), which speak without a cast entry. `{}` when nobody is on screen. One outfit per character per scene: split the scene where someone changes clothes or looks. |
| `lines` | yes | At least one |

## Lines

Every line has a unique `id` that increases through the story. Number in steps of 10 (`L0010`, `L0020`, ...) so lines can be added later between two others. Gaps are allowed.

| `kind` | Spoken? | Fountain | Fields |
|---|---|---|---|
| `narration` | yes, by the narrator | `NARRATOR (V.O.)` dialogue | `speaker` (the narrator's ID), `text`, `emotion`, `intensity` |
| `dialogue` | yes, by a character | Character cue and dialogue | `speaker`, `text`, `emotion`, `intensity`, `origin`, optional `direction` |
| `visual` | no | Action paragraph | `text` |

- `text` of a spoken line is exactly what the voice says: one or two whole sentences, starting with a capital. Write numbers, years, times, symbols and abbreviations as words; the voice has no text normaliser.
- Keep a spoken line to one or two sentences, under 250 characters. Chatterbox truncates or rushes long input. The builder rejects lines over 400 characters.
- `direction` is a short performance note, printed as the Fountain parenthetical (`under her breath`). It is not spoken.
- `origin` says where a dialogue line came from: `quote` (every source word in order; only speech tags, punctuation and number spelling may change), `adapted` (the source's meaning, reworded or shortened) or `invented`.
- `visual` lines describe what a panel should show: one still moment, who, doing what, where. Every scene needs one before its first spoken line, and one wherever the picture changes. A panel is shown while the spoken lines after it play, so each visual line needs at least one spoken line after it before the next visual line.
- Optional on spoken lines: `pause` (seconds of silence after the line) and `exaggeration` (a number that overrides the intensity, 0.25 to 2.0).

## Emotion and intensity

`emotion` picks the voice reference that is cloned for the line. Use only these, so each character's voice kit stays small:

`neutral`, `warm`, `happy`, `excited`, `sad`, `angry`, `afraid`, `whisper`

`intensity` matters when Chatterbox renders the line; Drama 3 does not use it. It sets Chatterbox's exaggeration (how much energy) and cfg weight (pacing). Exaggeration speeds speech up, so the high levels lower cfg to slow it down again.

| Intensity | Exaggeration | cfg weight | Use for |
|---|---|---|---|
| `calm` | 0.35 | 0.5 | Flat, tired, matter-of-fact |
| `normal` | 0.5 | 0.5 | Ordinary speech (default) |
| `heightened` | 0.7 | 0.3 | Clear feeling: pleading, delighted, sharp |
| `intense` | 1.0 | 0.3 | Peaks: shouting, sobbing, terror, triumph |

Emotion and intensity are separate. Sad and intense is sobbing; sad and calm is resigned. Most lines in a scene are `normal`; save `intense` for the moments that turn the scene. An intense sad line still gets more energy, not more sadness, so for quiet grief use `sad` with `calm` or `normal`.

## Generated files

`scripts/build-screenplay.mjs` checks `story.json` and writes three files next to it:

- `screenplay.fountain`: title page, then each scene. Narration is `NARRATOR (V.O.)`, dialogue cues are the character's `name` in capitals, visual lines are action. A note after each spoken line gives its ID, emotion and intensity: `[[L0030 sad heightened]]`.
- `story.script`: one spoken line per row, `[SPEAKER|emotion|exaggeration] text`, with `# S01 INT. ...` comment rows between scenes. `--plain-tags` writes `[SPEAKER] text` for storytime versions that do not read the extra fields.
- `chapters.json`: scenes grouped into chapters near the target length (`--chapter-minutes`, default 5), never splitting a scene. The builder picks the breaks that keep every chapter closest to the target, so a very short chapter is rare; a scene longer than the target forces a long chapter, so split such scenes. Each chapter has `id` (`C01`), `scenes`, `first_line` and `last_line` (the first and last line of any kind, so the range includes the opening visual line) and `seconds` (estimated from `wpm`).

Errors stop the build. Warnings do not, but each names a problem the next stages will hit:

- a spoken line over 250 characters or under 12, with more than two sentences, containing a digit or an abbreviation (`Mrs.`, `Dr.`, `St.`), or starting in lower case
- a `neutral` line at `heightened` or `intense`
- a running time outside 75% to 125% of the source read aloud (word count divided by `wpm`)
- a `quote` line whose words are not in `source.md` in order (speech tags, punctuation and number spelling are ignored)
- a visual line with no spoken line after it, or a scene that starts with a spoken line
- a visual line that names a garment (hat, coat, gloves, apron and the like) that no outfit in the scene's cast names
- a character over the emotion budget (narrator 3, others 4), or an emotion used on only one of a speaker's lines
- a fact with neither a quote nor `"invented": true`, a scene longer than one chapter target, or a chapter over 1.5 or under 0.4 times the target

It prints a summary: each character's spoken lines and the emotions they use (the voice kit needs one reference per emotion), the estimated running time, and the chapters.

## Changing a story after audio exists

Line IDs are references from audio timelines and panels. Once either exists, never reuse or renumber an ID. Give a new line an ID between its neighbours' (`L0025` between `L0020` and `L0030`). Delete a line by removing it; its ID stays unused. Before any audio or panel exists, `--renumber` may renumber the whole story in steps of 10.

## project.json

*Planned, for the graphic-novel skill.* `title`, `created`, `stages` (each `pending`, `running`, `waiting-for-human` or `done`) and `choices` (`art_style`, `aspects`).

## casting-options.json

Written by the `casting` skill. Every option explored for every character, so a character can be re-cast later. Rounds append and are never overwritten. Actor labels are first names unique across the whole story and all rounds; voice letters are unique per character across rounds (a second round continues at D). `chosen.voice` with `chosen.round` names the voice `voice-kit` uses; `chosen.actor` with `chosen.actor_round` names the actor `character-sheet` starts from. `draft` is a hash of the draft that made the round, so rerunning the same draft fills gaps instead of adding a round.

```json
{
  "version": 1,
  "characters": {
    "rosa-vance": {
      "chosen": {"actor": "Darlene", "actor_round": 1, "voice": "B", "round": 1},
      "rounds": [{
        "round": 1, "date": "2026-12-10", "draft": "3f9c0a1b2c4d",
        "line": {"id": "L0030", "text": "Two dollars and forty cents."},
        "actors": [{"label": "Darlene", "summary": "tall, long face, auburn waves", "identity": "<identity block>",
                    "call": {"tool": "generate_image", "args": {"prompt": "<full prompt>", "aspect_ratio": "16:9", "size": "large", "seed": 101}},
                    "image": "casting/rosa-vance/r1-darlene.png", "status": "chosen"}],
        "voices": [{"label": "B", "engine": "inworld", "voice": "Luna", "model": "inworld-tts-2", "why": "warm, young",
                    "text": "Two dollars and forty cents.", "audio": "casting/rosa-vance/r1-b.mp3", "status": "chosen"}]
      }]
    }
  }
}
```
