---
name: casting
description: Cast a story's characters before any art or audio is made. For each main character, draws five photoreal actor options as turnaround reference sheets (front, side, back and close-ups) with the local MOSS-Image model, and for every speaking character, including the narrator, records three Inworld voice options reading one of that character's real lines. Puts them all on one picker page with large labels (actors by first name, voices by letter), records each pick, and keeps every option with its prompt and seed in casting/casting-options.json so any character can be re-cast later. Use when a story folder from the screenplay skill needs casting, when the user asks to cast characters, choose actors, faces or voices, audition voices, see options for how a character looks or sounds, or re-cast a character, or when graphic-novel reaches its casting stage.
---

# Casting

A story folder goes in (`story.json` from the `screenplay` skill). Out come actor options, voice options and one page to choose from. The user answers in chat, for example "For Rosa, I pick image Darlene and voice B", and the pick is recorded. Every option stays on file: a character can be re-cast later from a kept option or from a new round.

The chosen actor's identity block and seed feed the `character-sheet` skill. The chosen voice feeds `voice-kit`.

## Prerequisites

- Node 20 or newer, on Apple Silicon (MOSS runs only there).
- The `moss-image` skill installed beside this one, with a working install. Call the Skill tool with `moss-image` and follow its install check before the first render. `scripts/casting.mjs` calls `../moss-image/scripts/moss-image.sh`. Set `CASTING_MOSS` to use a copy elsewhere.
- The `inworld-tts` skill installed beside this one. The script calls `../inworld-tts/scripts/inworld-tts.sh`. Set `CASTING_INWORLD` to use a copy elsewhere.
- An Inworld API key in `INWORLD_API_KEY`. The script fails with that name when it is missing. Never write the key to a file.

Resolve `scripts/casting.mjs` from this skill folder.

## 1. Plan the round

```bash
node <skill-folder>/scripts/casting.mjs <story-folder> --plan
```

This writes `casting/draft.json`. Each character in it carries their facts, summary, first outfit and casting line, plus empty slots:

- **Actor slots:** 5 for each `main` character with an outfit. Add `--supporting` to cast supporting characters too.
- **Voice slots:** 3 for every character with spoken lines, narrator included. Their letters are already set.
- **Casting line:** the character's longest calm line that fits in one breath.

`taken` lists actor labels already used in this story.

## 2. Fill the draft

**Actors.** For each actor slot, write:

- `label`: one first name, capitalised ("Darlene"). Use a name that no other option in the story has and no character has. Give the five options different first letters so they are easy to tell apart when spoken.
- `identity`: one identity block, in the `character-sheet` skill's order: who (age, kind, role), build, hair, face, eyes and skin, then 3 to 5 large details a viewer would notice from across a room, then the outfit sentence from the draft. Write every side as "her own left" or "his own right", never a bare "left".
- `summary`: a few words a person can compare at a glance ("tall, long face, auburn waves").

Keep garment words out of body descriptions: "hooded" fur markings came out as a hood on the vest. When the outfit has a piece the model tends to drop between panels (a helmet, a hat, glasses), say in the who-sentence that the character always wears it ("always wearing his dented tin helmet").

All five must fit every fact in the draft. Make them differ in what the story leaves open: face shape, hair colour and texture, build within the facts, age within the facts, and heritage where the story does not fix it. Five near-copies make the round useless. Facts marked `(invented)` are open as well.

**Voices.** For each voice slot, set `voice` to an Inworld voice ID and `why` to a few words on the choice.

- Search the catalog with `../inworld-tts/scripts/inworld-tts.sh --list-voices`. Filter by gender, age and accent from the facts, then narrow with tags (see the `inworld-tts` skill for the flags and its notes on voices to avoid).
- Offer three voices that sound different from each other, and do not give two characters the same voice.
- For the narrator, match the story's tone and point of view. A first-person story's narrator is usually the main character's voice, so their options can share candidates.

## 3. Render

Check the plan first, then render in the background:

```bash
node <skill-folder>/scripts/casting.mjs <story-folder> --render --dry-run
node <skill-folder>/scripts/casting.mjs <story-folder> --render
```

The dry run prints errors to fix in the draft (repeated labels, short identities, a voice offered twice) and warnings (a bare side word, no outfit sentence).

The render does three things:

1. It records the round in `casting/casting-options.json` first, with every prompt and seed.
2. It voices the samples, then draws the sheets: 20 seconds to 2 minutes per sheet (17 s each on a warm M-series MOSS), so up to 10 minutes per character.
3. It writes `casting/index.html`.

A stopped or failed run resumes: rerun `--render` with the same draft and it makes only the missing files.

## 4. Check every sheet

Open each sheet before showing the page. Each must have:

- one person in every panel, the same person throughout
- three body angles (front, side and back) and the close-ups
- the outfit from the draft
- no text

Listen to one voice sample per character: it should say the line and nothing else.

If one actor's sheet fails, replace that actor in a new round:

1. Run `--plan --characters <slug>`.
2. Keep one actor slot, delete the other slots, and give it a new label.
3. Render again.

## 5. Show the page and record picks

Give the user the page as a `file://` link to `casting/index.html`. Clicking an image and a voice for each character builds the sentence to paste into chat. When the user names picks, record each one:

```bash
node <skill-folder>/scripts/casting.mjs <story-folder> --pick rosa-vance --actor Darlene --voice B
```

`--pick` takes a slug or a character ID. `--voice` takes the letter or the Inworld voice name. Labels are found in any round, so an option from an earlier round can be chosen at any time. The page is rebuilt with the picks marked.

## Re-casting

Run `--plan --characters <slug>[,<slug>]` for a new round of the named characters only. Voice letters continue (D, E, F), and actor labels must be new. Earlier rounds stay in the file and on the page under "Round N". A pick from a new round replaces the old pick.

When a cast actor changes after character sheets, panels or a voice kit exist, say which outputs show the old choice. Those are the character sheet, the panels with that character and the voice kit. Offer to remake them.

## What later skills read

`casting/casting-options.json` follows the schema in the `screenplay` skill's `references/story-format.md`. `chosen.actor` names the chosen actor and `chosen.actor_round` names its round. `chosen.voice` names the chosen voice and `chosen.round` names its round. Each option keeps its full MOSS call (prompt and seed) or its Inworld voice, model and text.

- `voice-kit` reads the chosen voice.
- `character-sheet` starts from the chosen actor's identity block and seed.

## Report

Give the user:

- the picker page link
- for each character: the number of actor and voice options, and any sheet that failed its check
- the Inworld characters used

After picks: what each character was cast as, and the next step (`character-sheet`, then `voice-kit`).
