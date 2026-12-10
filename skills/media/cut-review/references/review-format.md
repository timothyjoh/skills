# Review files

All review files live in the story folder under `review/`. One folder per version of the cut.

```
stories/<slug>/
  review/
    versions.json          # one entry per cut, with what changed and what it taught
    versions.md            # generated
    v2/
      frames/              # from prepare-cut.mjs
      sheets/sheet-01.jpg  # 3x3 contact sheets
      sheets/sheet-01.txt  # which timecode and shot is in each cell
      frames.json          # every frame: t, shot, file, sheet, cell
      cuts.json            # detected cuts and the time range of each shot
      transcript.srt       # what whisper.cpp heard (when available)
      lines.json           # each scripted line: ok, partial or missing, and where it was heard
      notes.json           # written by the agent (this format)
      notes.md             # generated
      fix-list.txt         # generated: the one-prompt fix list
```

`prepare-cut.mjs` writes everything above `notes.json`. The agent writes `notes.json` and `versions.json`. `build-review.mjs` writes the rest.

## cuts.json

`mapping` says how frames were matched to shots. `cuts` means the detected cuts matched the shot count exactly, so each shot's range is exact. `lengths` means they did not (a dissolve, a long take, a shot dropped in the edit), so the ranges come from the shot lengths in `shots/manifest.json` laid end to end and can be off by seconds. With `lengths`, check the shot of each note by looking at the frame, not by trusting the label.

## lines.json

One entry per scripted line, from `story.json` dialogue or, without it, the `say` lines in `shots/shots.json`, limited to the shots in `shots/manifest.json`. A line whose shot was cut from the manifest is not checked.

| Field | Meaning |
|---|---|
| `status` | `ok` (at least 80 percent of the words heard in order), `partial` (50 to 80), `missing` |
| `at` | where the best match starts. Whisper groups speech into segments, so this is the segment start, not the word |
| `heard` | the transcript text that matched |

A `partial` line is often a transcription slip; listen before noting it. A `missing` line is either cut, unspoken, or buried under music.

## notes.json

```json
{
  "version": "v2",
  "cut": "cuts/last-lamp-v2.mp4",
  "seconds": 118,
  "watched_cold": true,
  "notes": [
    {
      "time": "1:12.0",
      "shot": "SH05",
      "what": "A low string drone comes in under the storm.",
      "should": "Wind and sea only. The first music in the film is the old lamp being lit in SH07.",
      "fix": "edit",
      "rule": "world.sound",
      "source": "human",
      "top": true
    }
  ],
  "later": []
}
```

| Field | Required | Meaning |
|---|---|---|
| `version` | yes | `v1`, `v2`, matching the folder |
| `cut` | yes | the file that was reviewed |
| `seconds` | yes | its length; no note may fall after it |
| `watched_cold` | yes | whether the human watched it fresh before the agent pass |
| `notes` | yes | this round's notes, about four |
| `later` | no | real notes held back for a later round, same shape |

Each note:

| Field | Required | Meaning |
|---|---|---|
| `time` | yes | `m:ss.s` where the problem is first visible or audible |
| `shot` | when there is one | the shot id from `shots/manifest.json` |
| `what` | yes | what is on screen or in the sound now, as a viewer would describe it |
| `should` | yes | what it should be, concrete enough to check on the next cut |
| `fix` | yes | `regenerate` (make the shot again from its references), `transform` (change the existing clip: regrade, repaint, video-to-video), `edit` (trim, reorder, mix, mute; no generation), `leave` (noted, accepted) |
| `rule` | no | the bible rule it breaks: `world.light`, `world.colour`, `world.objects`, `world.camera`, `world.never`, `world.sound`, `characters.<slug>`, `playbook`, `story` |
| `source` | yes | `human` or `agent` |
| `top` | exactly one | the single most important fix |

Write `what` and `should` about the film, never about how it was made. "The prompt forgot the streak" is not a note; "her hair has no white streak" is. Name people by look, not by name, because the fix list may go to a model.

A regenerated shot has one note: fold its other picture problems into it. Sound and trims on that shot stay separate `edit` notes.

## versions.json

```json
[
  { "version": "v1", "date": "2026-12-08", "seconds": 120, "changed": "First full cut.", "lesson": "Name the accent colour in the frame itself." },
  { "version": "v2", "date": "2026-12-10", "seconds": 118, "changed": "SH07 regraded to amber." }
]
```

Every version but the latest needs a `lesson`: one sentence on what that cut taught, written when the next cut is made. The lessons are what carries over to the next film.

## The build

```bash
node <skill-folder>/scripts/build-review.mjs stories/<slug> --version v2 [--check]
```

Errors (nothing is written): missing fields, a bad timecode, a note after the end of the cut, a shot not in the manifest, not exactly one top note, a duplicate version.

Warnings: more than five notes this round, no human notes, no cold watch, a note with no shot, two notes at one time, a note that talks about the prompt, a note that uses a character's name (from `bible.json`), a regenerated shot with other `regenerate` or `transform` notes, a colour or light problem marked `regenerate`, an old version with no lesson, this version not in `versions.json`.

`fix-list.txt` holds every note this round except `leave`, in time order, the top one marked "(most important)". It is one prompt, ready to paste to whatever tool made the cut or to a person.
