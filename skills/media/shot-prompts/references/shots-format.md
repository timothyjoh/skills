# shots.json format

`shots/shots.json` lists every shot of the film in order. It sits in the story folder beside `bible.json` (from `film-bible`) and `story.json` (from `screenplay`, when there is one). [example/](./example/) is a complete story folder for an original film that builds with no warnings.

## Contents

- [Top level](#top-level)
- [Shots](#shots)
- [Moments](#moments)
- [Generated files](#generated-files)
- [What the builder checks](#what-the-builder-checks)

## Top level

| Field | Required | Notes |
|---|---|---|
| `version` | yes | `1` |
| `style` | yes | The picture style that opens every start-frame prompt ("Photorealistic film still, 35mm, natural skin texture") |
| `engine` | yes | `{"max_seconds": 15, "speech": "in-video"}`. `max_seconds` is the longest clip the video engine makes. `speech` is `in-video` (the video model speaks the lines), `dubbed` (voices come from `storytime` and replace the clip's sound) or `none`. |
| `tags` | yes | Character id to a look description of 12 words or fewer ("the man with round wire-rimmed glasses and a short grey beard"), for every character on screen in any shot. Prompts name people by their tag, never by name; actions use the same tag word for word. |
| `shots` | yes | In film order |

## Shots

| Field | Required | Notes |
|---|---|---|
| `id` | yes | `SH01`, `SH02`, ... rising in film order |
| `beats` | yes | The bible beats this shot plays (`["B04"]`). Several beats in one continuous shot is allowed. |
| `seconds` | yes | At most `engine.max_seconds` |
| `cast` | yes | Character ids on screen; `[]` for none |
| `frame` | yes | The start frame as one still: who, doing what, where, one detail. Usually the beat's `still`, rewritten with tags instead of names. |
| `camera` | yes | This shot's camera, inside the bible's camera rule ("locked off, medium, at eye height") |
| `moments` | yes | 1 to 10, in order. More than one makes a "piece in N beats". |
| `voices` | no | How the voices sound in this shot ("His voice tight") |
| `sound` | no | This shot's sounds. Defaults to the bible's `sound`. "No music. No score." is added unless `music` is true. |
| `music` | no | `true` lets music play in this shot |
| `form` | no | Replaces the generated first line ("One continuous 15 second piece in three beats, no cuts, no music, no score.") |

## Moments

| Field | Required | Notes |
|---|---|---|
| `action` | yes | What the camera sees, physical and specific, using tags and pronouns, never names |
| `line` | no | A `story.json` dialogue line id. The words come from `story.json`; the delivery from `delivery`, else the line's `direction`, else its emotion and intensity. |
| `say` | no | `{"speaker", "text", "delivery"}` when there is no `story.json`. Use `line` or `say`, not both. |
| `delivery` | no | With `line`: overrides the delivery ("low and level, without looking at him") |

## Generated files

`scripts/build-shots.mjs <story-folder>` writes these into `shots/`. Never edit them by hand.

| File | Holds |
|---|---|
| `prompts/<id>.frame.txt` | The start-frame image prompt: style, aspect, the frame, each cast member's tag and constant, the six world rules, "no text and no labels" |
| `prompts/<id>.video.txt` | The video prompt: the form line, the beats with quoted dialogue and delivery, the closing world line with the camera and voices, the sound line, the cast constants, the six world rules |
| `manifest.json` | Per shot: seconds, beats, cast, format, speech mode, speakers, both prompt files, reference images (the start frame `shots/frames/<id>.png`, each cast member's `characters/<slug>/images/turnaround.png`, with `exists`), voice reference clips, and the output path `shots/clips/<id>.mp4` |
| `shots.md` | A table of the shots for people: seconds, beats, cast, speakers, references, missing files marked |

With `speech` `in-video`, a speaker's voice reference is the clip of the first earlier shot where they spoke, so the voice carries over. The first shot each character speaks in has none; that shot sets the voice.

## What the builder checks

Errors stop the build and nothing is written: a missing field, a bad or duplicate shot id, ids that do not rise, a shot longer than `engine.max_seconds`, a beat or character not in the bible, a cast member without a tag, a `line` that is not a dialogue line in `story.json`, a speaker who is not in the shot's cast, `line` and `say` together.

Warnings:

- a character's first name in an action (the video model does not know names)
- a tag over 12 words
- more than 2.5 spoken words a second
- a bible beat, or a `story.json` dialogue line, in no shot
- shots adding up to under 75% or over 125% of the bible's running time
- a violent word, readable text, or an influence's name in a frame, camera, sound or action
- dialogue when `speech` is `none`
- a video prompt over 4,000 characters (engines differ; check the one you use)

The builder does not check that a shot's camera stays inside the bible's camera rule, or that a frame obeys the light and colour rules. Read them against `world.txt`.
