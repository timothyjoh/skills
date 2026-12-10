# Filmmaker prompt library

Source prompts for the filmmaker skills in `media/` (starting with `film-bible`), kept as found. A skill that uses one copies or adapts it into its own folder, because a skill must work when its folder is installed alone. Nothing here is a skill, so `scripts/link-skills.sh` and the plugin manifest skip it.

## Learn the method, not the film

A pack is another maker's film. The skills take its method and its prompt structure, never its characters, story, dialogue or look. Worked examples in skills are original, and no generation prompt names a film or a director. The creator's video, transcripts and likeness photos are never committed.

## Packs

| Pack | Author | Prompts | What it covers |
|---|---|---|---|
| [model-wife-pack](./model-wife-pack/) | AI Samson | 18 | Character reference sheets from a cast photo, a six-sentence world bible, a constants block, a video playbook, a refinement agent brief and fix list, three long single-shot scene prompts for Seedance 2.5. [process.md](./model-wife-pack/process.md) maps the method from the video and the production site. |

## Pack layout

- `prompts.json`: the source of truth. Prompts verbatim, with `stage` (character, world, continuity, story, shot, production, refinement) and `kind` (`template`: reuse with the slots filled; `example`: filled in for that film).
- `prompts.md`: generated. Rebuild with `node scripts/build-prompts-md.mjs <pack-folder>` after editing the JSON.
- `process.md`: the method behind the prompts, in our words, with where each prompt fits and what the repo already covers.

## Adding a pack

1. Copy the prompts verbatim into a new `<pack>/prompts.json` with the same fields, and check them against the source (the Model Wife pack was checked by SHA-256 against the live page).
2. Record the source URL, author and the source's terms in `source`. Keep anything the source does not let us redistribute (videos, transcripts, likeness photos) out of the repo.
3. Build `prompts.md`, write `process.md`, and add a row to the table above.
