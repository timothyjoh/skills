# Writing

Skills for explaining things: to a reader who is lost, to one who needs a picture, or to one who needs a reason to care; for turning a problem into a page that reveals its solution step by step; and for adapting a written source into a screenplay.

## Model-invoked

Model- or user-reachable (rich trigger phrasing so the model can reach for them).

- **[show-me](./show-me/SKILL.md)** (by [Dex Horthy, HumanLayer](https://www.humanlayer.com/blog/show-me-skill), MIT): Explain the current topic visually with the smallest view that makes the point: pseudocode, a call tree, a component or file tree, a Mermaid diagram, a `diff`, or one focused HTML file.
- **[asd-ste100](./asd-ste100/SKILL.md)**: Rewrite English so a reader who cannot ask a clarifying question cannot misread it, on the principles of the ASD-STE100 controlled-language standard. Vendored from [danyuchn/asd-ste100-skill](https://github.com/danyuchn/asd-ste100-skill) (MIT); `wat` depends on it.
- **[wat](./wat/SKILL.md)**: Re-explain the previous answer with one picture and plain words. Fires on a bare "wat", on "ELI5", or when the reader says they are lost. Same conclusions, half the length, no metaphors.
- **[jira-writing](./jira-writing/SKILL.md)**: Write or rewrite a Jira card body for a bug, story or task under a per-section word budget: one visual, path-and-symbol code references, a typed Contract block when a shape changes, and QA steps a tester can run alone. Depends on `show-me` and `asd-ste100`.
- **[story-coach](./story-coach/SKILL.md)**: Coach a piece that has to make a reader care (an executive-team topic introduction, a blog post, a talk) before the draft exists, then edit the draft against ten ordered storytelling checks. Never invents the anecdotes; techniques distilled from David Perell on the Sweat Equity podcast.
- **[illusion-of-novelty](./illusion-of-novelty/SKILL.md)** (by Kallaway, [The Illusion of Novelty](https://www.scribd.com/document/1054676519/The-Illusion-of-Novelty-Doc)): Score, fix or write short video scripts and hooks so an old topic feels like a discovery. Gut Check scores out of 10 and rewrites the weak lines; Co-Writer builds a script from the framework questions; Pattern Analyst finds what the creator's winning videos share. Never invents facts, dates or testimonials.
- **[cake-problem](./cake-problem/SKILL.md)**: Turn a problem to solve into one HTML page that reveals the way to the answer a step at a time: gotchas that check the reader's answer, breakdown hints toward one, and forks with dead ends the reader backs out of. Built from a Markdown source by a Node script with no packages; the page opens from a file.
- **[screenplay](./screenplay/SKILL.md)**: Adapt a story, article, blog post or transcript into a screenplay stored as `story.json`, then build a Fountain screenplay, a tagged script for `storytime` and chapters of about five minutes. Every spoken line carries a stable ID, an emotion and an intensity for the voice step; real people speak only their quoted words. Defines the story format that `character-sheet` and the later storytelling skills share.
