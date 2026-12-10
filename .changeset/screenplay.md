---
"timothyjoh-skills": minor
---

Add `screenplay`, a model-invoked writing skill that adapts a story, article, blog post or transcript into a screenplay stored as `story.json`, the first piece of a composable storytelling set (screenplay, casting, voices, panels, player, video).

- Fiction is dramatized; nonfiction defaults to a documentary adaptation, where a narrator carries the facts and real people speak only words the source quotes.
- Every line has a stable ID (in steps of 10) that later audio timelines and panels refer to. Visual lines describe what each panel shows; narration and dialogue are spoken.
- Every spoken line carries an emotion (which voice reference Chatterbox clones) and an intensity (calm, normal, heightened, intense, which set Chatterbox's exaggeration and cfg weight).
- `scripts/build-screenplay.mjs` checks `story.json` (including every line marked as a quote against the source, allowing for removed speech tags and spelled-out numbers) and writes `screenplay.fountain`, a tagged `story.script` for storytime and `chapters.json` (about five minutes each, split at scene breaks), and prints each character's line count and emotions. It warns on digits in spoken text, visual lines that would get no screen time, and characters over the emotion budget. No dependencies beyond Node 20.
- `references/story-format.md` defines the shared story folder and files for the whole set.
