# problem.md format

One Markdown file per problem. `scripts/build.mjs` turns it into one HTML page with no outside files.

## Contents

- [Front matter](#front-matter)
- [Sections](#sections)
- [Cards](#cards)
- [Forks and dead ends](#forks-and-dead-ends)
- [Concepts](#concepts)
- [Markdown inside sections](#markdown-inside-sections)
- [How the page behaves](#how-the-page-behaves)
- [Build checks](#build-checks)
- [Code blocks for the check script](#code-blocks-for-the-check-script)

## Front matter

```markdown
---
title: Peak CI jobs
subtitle: How many build runners did we need at the busiest moment?
---
```

`title` is required. `subtitle` is optional and shows under the title.

## Sections

Each section starts with a `#` heading. Names are matched without regard to case.

| Section | Required | Shown | Body |
|---|---|---|---|
| `# Question` | yes | from the start | prose |
| `# Gotchas` | no, but expected | one card per "I have an answer" | `##` cards |
| `# Breakdown` | yes | one card per hint | `##` cards |
| `# Solution` | yes | at the end | prose |
| `# Complexity` | no | at the end | prose |
| `# Bonus` | no | at the end | prose |
| `# What we learned` | no, but expected | at the end | prose |
| `# Concepts` | no | when a reader opens a chip | `##` entries |

Any other `#` heading is an error. Use `###` for headings inside a section.

## Cards

In Gotchas and Breakdown, each `##` heading starts a card. The reader never sees a card title, except on a dead-end card after the reader backs up ("Dead end: Count every second"). So write titles as short labels for yourself, and make dead-end titles name the approach without judging it.

A breakdown card's id is its title in lower case with hyphens (`## The running total` has id `the-running-total`). Set an id or flags in braces, before or after the title:

```markdown
## {#two-ways} Two ways in
## Count every second {#per-second dead-end}
```

Flags:

- `#id`: the card's id, for `->`, `<-` and `=>` lines to point at.
- `dead-end`: the card is on a branch that fails. At the end of the page, unseen dead-end cards go under "Paths you did not try" and not in the main line.

By default "Another hint" goes to the next card in the file.

## Forks and dead ends

Three line types, each on its own line inside a breakdown card. A card uses only one type.

```markdown
-> Count every second :: #per-second
-> Look only at starts and ends :: #events
```

`->` makes the card a fork: the hint button is replaced by one button per choice. Two choices or more.

```markdown
<- Back up and try another way :: #two-ways
```

`<-` ends a dead-end branch with a button that returns to the fork named. The cards shown since the fork collapse into one-line "Dead end" rows the reader can reopen, and the choice already tried is struck through.

```markdown
=> #events
```

`=>` jumps: the next hint goes to that card instead of the next one in the file. Use it when a branch that works rejoins the main line.

Lay a fork out in the file as: the fork card, then each dead-end branch ending in `<-`, then the branch that continues (or each branch ending in `=>`). The build warns when a card runs on into the start of another branch.

## Concepts

A concept is a short explainer the reader can open inline. Define it under `# Concepts`:

```markdown
# Concepts

## {#big-o} Big O notation

Big O describes how the work grows as the input grows...
```

Reference it in any section with `[[shown text|id]]`, or `[[id]]` when the shown text, in lower case with hyphens, is the id: `[[O(n log n)|big-o]]`, `[[sweep line|sweep-line]]`. The chip opens the explainer below the paragraph and closes it on a second click. Every reference needs an entry; an entry with no reference is a warning.

## Markdown inside sections

Supported: paragraphs, `-` and `1.` lists (one level), `>` quotes, `###` and `####` headings, fenced code with a language, `` `inline code` ``, `**bold**`, `*italic*`, `[links](url)`.

All text is escaped, so `<` and `>` are safe anywhere. For a diagram, a fenced block with the language `raw-html` is copied into the page as it is. Use inline SVG with `currentColor` for lines and text so it reads in light and dark mode. Tables are not supported in Markdown; put one in a `raw-html` block.

Write math as text: `O(n log n)`, `O(n²)`.

## How the page behaves

| Reader presses | What happens |
|---|---|
| I have an answer | Next gotcha appears. Prompt: "Still happy with your answer?" |
| Yes | Next gotcha. After the last one, the button reads "Check my answer". |
| Check my answer | The end: see below. |
| I need a hint / Another hint | Next breakdown card. |
| a choice at a fork | The first card of that branch. |
| Back up ... | Back to the fork; the branch collapses into dead-end rows. |
| Show the solution | Shown instead of a hint on the last card of the main line. Ends. |
| Start over | Everything hidden again. |

The two tracks keep their own places: a reader can check one gotcha, take three hints, then check the next gotcha.

At the end, the page shows every gotcha, the main-line cards the reader did not see ("The rest of the walkthrough"), the unseen dead ends folded under "Paths you did not try", then Solution, Complexity, Bonus and What we learned.

Without JavaScript the page shows everything in file order.

## Build checks

Errors stop the build:

- a missing title, Question, Breakdown or Solution
- an unknown `#` section, or text in a card section outside a `##` card
- two cards with the same id
- a `->`, `<-` or `=>` target that is not a card id; a `<-` to a card with no choices
- a card that mixes `->`, `<-` and `=>`, or a line starting with one of them that cannot be read
- a `[[...]]` with no concept entry
- no card that ends the main line (no choices, no back-up, no jump, not a dead end)

Warnings do not stop the build, but fix them:

- no gotchas, or no What we learned
- a fork with one choice
- a card that cannot be reached from the first card
- a card that runs on into the start of another branch
- a dead-end card that never reaches a `<-` line, or a `<-` card not marked `dead-end`
- a concept nobody references

## Code blocks for the check script

```bash
node build.mjs problem.md --code
```

prints every fenced code block except `raw-html` as a JSON array of `{ "section", "card", "lang", "code" }`, where `card` is the card title (or `null` outside a card). From JavaScript, `import { codeBlocks } from '<skill-folder>/scripts/build.mjs'` and call `codeBlocks(text)` on the file's text.
