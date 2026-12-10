---
"timothyjoh-skills": minor
---

Add `character-sheet`, a model-invoked media skill that turns the characters in a story into consistent character sheets with the local `moss-image` skill. The method is adapted from AI Samson's 360 character reference guide (delightfuldesignstudio.com), written for GPT Image and Seedance.

- Writes one character file per character: story facts with quotes, invented facts marked, 3 to 5 locked details, one identity paragraph copied word for word into every prompt, outfits and a seed.
- Makes a master portrait (best of three seeds), a turnaround sheet, an optional labelled sheet, an expression sheet, outfit variants by inpainting the master, and scene images, including two characters in one scene.
- Saves every kept call to `prompts.json` in the `moss-image` batch format, so the set rebuilds byte for byte.
- Rules come from tests on MOSS: write "own left" or "own right" (a bare side word is read from the viewer's side), lock bold details, and describe expressions by what the face does.
