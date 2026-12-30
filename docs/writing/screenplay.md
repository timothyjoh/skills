## What it does

`screenplay` adapts a written source (a short story, a chapter, a news article, a blog post, a transcript) into a screenplay. The screenplay is stored as data in `story.json`, and a builder turns it into a Fountain screenplay you can read, a tagged script that `storytime` can voice, and chapters of about five minutes.

The defining constraint: every line is built for the steps after it. Each line has a stable ID that audio timings and image panels will refer to. Each spoken line has an emotion, which picks the voice reference to clone, and an intensity, which sets how much energy Chatterbox adds (Drama 3 does not use it). Visual lines, never spoken, describe what each panel shows.

## When to reach for it

The agent reaches for it when you ask to turn a story or article into a screenplay, a script or an audio drama, to adapt or dramatize a text, or to break a story into scenes. You can also type `/screenplay`. It is the first step of the storytelling set: `character-sheet` reads its characters and outfits, and the voice, panel, player and video skills will read its lines. To coach your own writing rather than adapt someone else's, use [story-coach](./story-coach.md).

## Prerequisites

Node 20 or newer for the builder. For PDF sources, [uv](https://docs.astral.sh/uv/): the bundled extractor runs PyMuPDF through it, so nothing is installed globally.

## Fiction and nonfiction

Fiction is dramatized: characters speak in scenes and a narrator carries what a camera cannot show. Nonfiction is a documentary by default: the narrator carries the facts, and a real person speaks only words the source quotes them saying. The builder refuses any line from a real person that is not marked as a quote.

## Emotion and intensity

Eight emotions (`neutral`, `warm`, `happy`, `excited`, `sad`, `angry`, `afraid`, `whisper`) keep each character's voice kit small: one reference recording per emotion the character uses. Four intensities set Chatterbox's exaggeration and pacing: `calm` 0.35, `normal` 0.5, `heightened` 0.7, `intense` 1.0. Most lines are normal; intense is for the moments that turn a scene.

## Common questions

**Can a quote be tidied up?**
Only lightly. A line marked as a quote keeps every word of the source in order, stammers included. Speech tags ("she said"), punctuation and number spelling may change. The builder checks each quote against the source and warns on any other difference.

**Why does the builder complain about digits?**
Chatterbox reads text exactly as written and has no number normaliser, so "1958" can come out as "one thousand nine hundred fifty-eight". Write numbers, years and times as words.

**Can it take a PDF or a whole book?**
Yes. A bundled script pulls the text out of a PDF and drops running heads, page numbers and watermarks; the agent then trims the title pages and back matter. Sources longer than about 4,000 words are adapted one chapter or part at a time, checked after each. A scanned PDF with no text layer will not work; give it a text copy instead.

**Why did the chapters break where they did?**
Chapters only break between scenes, and the builder picks the breaks that keep every chapter closest to five minutes. If one chapter runs long, a scene inside it is longer than a chapter: split that scene where the moment changes.

## It's working if

- `story.json` builds with no errors, and the builder's summary lists every character with their line count and emotions.
- `screenplay.fountain` reads as the whole source, in order, with the source's own dialogue unchanged where it is marked as a quote.
- Every scene opens with a visual line you could draw a panel from.
- In a news or blog adaptation, nobody says anything the source does not quote them saying.
