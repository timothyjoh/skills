# Slide script grammar

How to write `script.md`, the file [build.py](../scripts/build.py) reads. [example-script.md](../assets/example-script.md) uses every type.

## Contents

- [Line format](#line-format)
- [Text types](#text-types)
- [Structure types](#structure-types)
- [BUILD diagrams](#build-diagrams)
- [MONTAGE](#montage)

## Line format

One line is one slide:

```
- `NNN` TYPE  [BG]  text
```

- `NNN`: three digits, shown small in the bottom-right corner. Hidden when the URL has `?clean`.
- `TYPE`: one of the types below. An unknown type renders as LINE.
- `BG`: `B`, `W`, `P` or `S1`..`S12` (see [style.md](style.md#backgrounds)).
- Any line that does not match this pattern is ignored, so headings, notes and tables can sit anywhere in the file.
- The page title is the first `# ` heading, without a trailing ": script". Override it with `--title`.

## Text types

| Type | Text | Renders |
|---|---|---|
| WORD | 1 to 4 words | Huge, weight 900. `_word_` underlines a key word in the accent |
| LINE | One or two short sentences | Weight 800; each sentence starts a new line and the size fits the longest one |
| HAND | A short phrase | Caveat, tilted. Yellow on `[B]`, black on `[W]` |
| TERM | One jargon word or phrase | A handwritten "new word" tag above it, heavy accent underline. The next slide explains it |
| QUOTE | `Quote text. (Who, year)` | Accent quote mark, left-aligned text, attribution below |
| STAT | `label \| number` | Label, then a 360px accent number. Use as a pair: `label \|` first (number hidden, space kept), then `label \| 60%` |
| MODEL | `date \| thing` | Date in black, thing in the accent below, one fixed size so a run reads as a series. Use on `[W]` |
| SPLIT | `left \| right` | Two full-height halves. On `[B]`: black and white. On `[W]`: white and accent |
| KANJI | Japanese characters | 380 to 640px, with a red seal stamp |
| EN | The English meaning | The previous KANJI faded above, the English huge below |

## Structure types

| Type | Text | Renders |
|---|---|---|
| SECTION | `01 / Title` | Full-bleed section color, a 560px number bottom left, a Caveat title under it |
| MAP | A stage name from the first ring, or `The full ring` | The ring small on the left with that stage lit, "you are here" and the stage name on the right. Needs an earlier `Ring:` BUILD |
| FINAL | `Name \| note` | The wireframe planet, the name huge, the note handwritten in the accent. Use on `[B]` |

## BUILD diagrams

A BUILD line starts a diagram. Each following BUILD line that starts with `+` adds one piece, on a new slide. A BUILD line without `+` starts a new diagram. The first line picks the diagram:

| First line | Diagram | Later lines |
|---|---|---|
| `Ring: Stage` | Stages on a dotted circle, clockwise from the top. Also sets the stages MAP slides use | `+ Stage`. Text after a comma is dropped from the ring label (`+ Improve, with an arrow back`) |
| `Someone, in the middle` | Accent circle in the center with spokes | `+ an agent that does X`: a box labelled "agent" in Caveat. Up to 6 |
| `Kanban: Step, Step, ...` | Numbered columns under an arrow | `+ Row label: 2 3* 5`. A number is a human + agent cell, `N*` is an auto-agent cell (solid accent), unlisted steps are human cells |
| Japanese characters then a reading, e.g. `改善 Kaizen: small steps` (three or more lines) | A row of kanji, each with its reading and a Caveat meaning; hidden ones keep their space | `+ 行灯 Andon: stop the line` |
| Anything else | A chain of boxes joined by arrows; vertical when there are more than 4 boxes or a label is over 20 characters | `+ Next step`. Prefix `!` to make one box the hot node: it stays accent, and later boxes come in calm |

The newest piece on each slide animates in.

## MONTAGE

`MONTAGE [P]  a.jpg, b.png, c.jpg`: file names in `deck/img/`. A run of MONTAGE slides is one collage: each slide adds its images, tilted and overlapping, on top of the ones before. Up to 18 images in total; the first ones take the big central slots. Use screenshots of real articles, videos and posts to show that "everyone is talking about this", and keep their sources in the talk notes.
