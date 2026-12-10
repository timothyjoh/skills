# bible.json format

`bible.json` is the source of truth for a film's characters, world, story and production rules. It lives in the story folder (`stories/<slug>/`) beside the files the other story skills write. [example-bible.json](./example-bible.json) is a complete, original example that builds with no warnings.

## Contents

- [Top level](#top-level)
- [Characters](#characters)
- [World](#world)
- [Story](#story)
- [Production](#production)
- [Generated files](#generated-files)
- [What the builder checks](#what-the-builder-checks)

## Top level

| Field | Required | Notes |
|---|---|---|
| `version` | yes | `1` |
| `title` | yes | |
| `logline` | yes | One sentence: who, wants what, against what |
| `runtime_seconds` | yes | Target running time of the finished film |
| `characters` | yes | At least one `main` |
| `world` | yes | |
| `story` | yes | |
| `production` | yes | |

## Characters

The `id`, `name`, `slug`, `role`, `summary` and `outfits` follow the `screenplay` story format, so `story-characters.json` can go straight into `story.json`.

| Field | Required | Notes |
|---|---|---|
| `id` | yes | Capitals, digits and `_` (`MARA`). Used as the speaker in `key_lines`. |
| `name` | yes | Display name. Its first word starts the constant line. |
| `slug` | yes | Lower case with hyphens. Folder name under `characters/` and `voices/`. |
| `role` | yes | `main`, `supporting` or `minor`. No narrator here; `screenplay` adds one if the film needs it. |
| `summary` | yes | One or two sentences: who they are and how they sound. Casting picks a voice from it. |
| `want` | main, supporting | What they are after in this film |
| `fear` | main, supporting | What they are afraid of losing |
| `contradiction` | main, supporting | One sentence holding two true things that pull against each other |
| `job` | minor | What they do for the story (a minor character earns a place by doing something) |
| `casting` | yes | `{"method": "invented"}`, or `{"method": "photo", "photo": "<path>", "consent": "<who agreed, when>"}` |
| `facts` | yes | Body and face only, as short strings: age, build, face, eyes, skin, hair. Clothes go in outfits. |
| `locked` | yes | 3 to 5 bold details for a main character, visible at any distance. A side is always "own left" or "own right". |
| `never` | no | Phrases that stop a likely misreading ("clearly a machine, never a real animal"). Printed into the playbook. |
| `outfits` | yes | `id` and `text`; one must be `default`. `text` is one sentence naming top, bottom, shoes and accessories with colours. Add `"changes_head": true` for a look that changes the head. |
| `constant` | yes | One line, under 40 words, that every shot prompt carries: "same woman, about 30, ..." |

## World

The six rules are pasted word for word into every generation, in this order. Write each as one or two plain sentences, under 45 words.

| Field | Required | Notes |
|---|---|---|
| `location` | yes | The place and what it is made of |
| `light` | yes | Where light comes from, its quality, and what light is never allowed |
| `colour` | yes | The palette in words, where the accent may appear, and the colours that never appear |
| `objects` | yes | The recurring objects, and one thing that is in every frame |
| `camera` | yes | Movement, height, shot sizes, and what is never used |
| `never` | yes | The bans: brands, logos, readable writing, and that every design is original |
| `summary` | yes | One line for `constants.txt`: the world in a phrase |
| `sound` | yes | One line for `constants.txt`: what is always heard, when music is allowed |
| `palette` | yes | 2 to 5 of `{"name", "hex", "role"}`. `role` says where the colour lives ("the one accent, only the lamp's light"). |
| `motifs` | no | `{"object", "meaning"}`. The builder warns when there are none. |
| `influences` | no | `{"work", "take"}`: a film, painting or photographer, and what is taken from it in plain words. Never named in a prompt field. |

## Story

| Field | Required | Notes |
|---|---|---|
| `premise` | yes | Somebody wants something, and something is in the way |
| `want`, `obstacle`, `turn`, `cost` | yes | The spine. The turn is the surprise that changes the want's meaning; the cost is what winning takes. |
| `three_sentences` | yes | Exactly three: setup, turn, ending |
| `care_moment` | yes | The moment, before the stakes, that makes us care about the main character |
| `moves` | yes | 3 to 7 one-line movements of the whole story |
| `beats` | yes | At least 3, in order. Each beat is one shot on the storyboard. |

A beat:

| Field | Required | Notes |
|---|---|---|
| `id` | yes | `B01`, `B02`, ... rising in story order |
| `name` | yes | Two or three words for the storyboard ("He arrives") |
| `line` | yes | What happens, in one or two sentences |
| `still` | yes | One frozen picture: present tense, who, doing what, where, one telling detail. It must obey the world rules (light, colour, objects). No readable text, no violent words. |
| `key_lines` | no | `{"speaker", "text"}` for the few lines the beat cannot play without. `screenplay` writes the rest. |

## Production

| Field | Required | Notes |
|---|---|---|
| `image`, `voice`, `video` | yes | Each `{"engine", "where", "notes"}`. `where` is `local` or `cloud`. `{"engine": "decide later"}` is allowed. |
| `format` | yes | `{"aspect": "16:9", "fps": 24, "resolution": "1080p"}` |
| `rules` | no | Extra standing rules for the playbook, one sentence each |

## Generated files

`scripts/build-bible.mjs` writes these next to `bible.json`. Never edit them by hand.

| File | Holds | Read by |
|---|---|---|
| `bible.md` | The whole bible for people to read | You and the user |
| `world.txt` | The six world rules, one paragraph each | Every image and video prompt |
| `constants.txt` | One constant line per character, then `World:` and `Sound:` | Pasted under every shot prompt |
| `playbook.txt` | Standing rules: engines, format, the reference-sheet rule, each character's `never`, the light, colour, camera and never rules | An agent's standing instructions, or the top of a prompt session |
| `treatment.md` | Logline, three sentences, characters, the beats as prose with their key lines, and the storyboard stills | `screenplay`, as its source |
| `story-characters.json` | The characters in the `story.json` format, facts marked invented | `screenplay`, then `character-sheet` and casting |

## What the builder checks

Errors stop the build and nothing is written: a missing required field, a bad id or slug, a duplicate, a photo cast without a consent note, a palette outside 2 to 5 colours or with a bad hex, beat ids that do not rise, a key line from an unknown speaker, an engine without `where`.

Warnings do not stop it. Each names a problem a later stage will hit:

- an influence's name in a world rule, constant, locked detail, outfit or still
- a still with a violent word (kill, gun, blood and the like) or asking for readable text
- a bare "left" or "right" in a fact, locked detail or outfit
- a constant over 40 words, or a world rule over 45 words
- a main character with fewer than 3 or more than 5 locked details
- want and fear that say the same thing
- under 5 seconds or over 40 seconds per beat
- a beat name over three words, or no motifs
- text that looks unfinished (TODO, TBD, placeholder, `...`, `<angle brackets>`, `[square brackets]`)

The builder does not check that the stills and outfits agree with the light and colour rules. Read them against each other yourself.
