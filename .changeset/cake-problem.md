---
"timothyjoh-skills": minor
---

Add `cake-problem`, a model-invoked writing skill that turns a problem into one HTML page that reveals the way to the answer a step at a time.

- "I have an answer" opens gotchas one at a time, to check the reader's answer; "I need a hint" opens the next breakdown card. Each deck keeps its place.
- Forks let the reader pick an approach, follow it to a dead end and back up; dead-end cards collapse into rows the reader can reopen.
- `scripts/build.mjs` (Node, no packages) checks `problem.md` and writes one self-contained page that opens from a file.
- Ships a worked example with a check script that proves every claim on the page.
