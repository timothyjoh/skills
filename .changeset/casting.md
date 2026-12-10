---
"timothyjoh-skills": minor
---

Add `casting`, a model-invoked media skill that casts a screenplay's characters before art or audio is made.

- Draws five photoreal actor options per main character as turnaround sheets (front, side, back and close-ups) with `moss-image`, each labelled with a first name.
- Records three Inworld voice options per speaking character, narrator included, reading one of the character's own lines, each labelled with a letter.
- Shows all options on one picker page that writes the pick sentence for chat ("For Rosa, I pick image Darlene and voice B").
- Keeps every option, with its prompt, seed, voice and model, in `casting/casting-options.json`. Re-casting adds a round and never overwrites one, and `voice-kit` reads the chosen voice from it.
