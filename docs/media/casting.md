# casting

## What it does

`casting` lets you choose how a story's characters look and sound before any panel or line of dialogue is made. For each main character it draws five actor options with the local MOSS-Image model. Each option is a photoreal reference sheet showing the same person from the front, side and back, with close-ups. For every character who speaks, the narrator included, it records three Inworld voices reading one of that character's own lines.

Everything goes on one page. Actor options carry first names ("Darlene", "Marisol") and voices carry letters (A, B, C), so you can answer in chat: "For Rosa, I pick image Darlene and voice B." Clicking an image and a voice on the page writes that sentence for you to copy.

Every option is kept in `casting/casting-options.json`, with the full prompt and seed for each image and the voice and model for each sample. Nothing is thrown away, so you can re-cast a character later, from an option you passed over or from a new round.

## When to reach for it

After the `screenplay` skill has made a story folder, and before character sheets, voices or panels. The agent reaches for it when you ask to cast a story, choose actors or voices, audition voices or re-cast a character. The `graphic-novel` skill runs it as its casting stage.

## Prerequisites

An Apple Silicon Mac with Node 20 or newer. The [moss-image](./moss-image.md) and [inworld-tts](./inworld-tts.md) skills installed beside it, and an Inworld API key in `INWORLD_API_KEY`.

## Common questions

**How long does it take?**
Between 20 seconds and 2 minutes per actor sheet, so a few minutes per main character. The voice samples take seconds.

**What does it cost?**
The images are free and local. The voices use Inworld: one line of text per sample, which costs a fraction of a cent.

**Can I see different options for one character?**
Yes. Ask to re-cast that character. A new round is added with new names and the next voice letters (D, E, F). The old round stays on the page, and any option from any round can still be picked.

**What happens to my picks?**
The chosen actor's description and seed become the starting point for that character's sheets in `character-sheet`. The chosen voice is the one `voice-kit` uses to make the character's emotional references.

## It's working if

- `casting/index.html` shows five sheets per main character, each one person seen from at least three angles, with no text on the image.
- The five actors for one character look clearly different from each other, and all fit the story's description.
- Each voice sample says the character's line and nothing else.
- After you pick, the page marks your choices, and `casting/casting-options.json` names them under `chosen`.
