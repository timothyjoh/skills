---
"timothyjoh-skills": minor
---

`story-panels` takes a cast character's looks from their `character-sheet` file: the Outfits list gives each look its sentence, and a look marked `(changes head)` brings its own base, so a haircut keeps the actor's hair colour. New `--refresh <slug>` rebuilds one character's entry in `panels/identities.json` after a re-cast without losing edits to the rest; the next draw redraws only the panels whose prompt changed.
