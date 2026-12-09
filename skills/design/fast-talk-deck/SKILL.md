---
name: fast-talk-deck
description: Build a fast-talk deck (Dick Hardt "Identity 2.0" or Lessig pace, a few words per slide) as one reveal.js HTML file from a one-line-per-slide script, or apply the same look (black, white and warm paper, one red accent, heavy Noto Sans with Caveat handwritten notes) to a page, one-pager, chart or slide file. Use when the user asks for a deck, talk or keynote in this style, a "fast talk", an executive or CEO talk deck in the house look, or asks to restyle something "like the talk deck".
---

# Fast-talk deck

One idea per slide, cut without transitions, eight slides a minute. The look is black, white and warm paper with a single red accent that marks the one thing to look at. Heavy Noto Sans carries the words; Caveat handwriting carries the asides.

Two branches:

- **Deck**: the user wants a talk. Follow [Build a deck](#build-a-deck).
- **Look only**: the user wants another artifact (a page, one-pager, chart, report, PowerPoint) to match. Read [references/style.md](references/style.md), then style the artifact with [assets/theme.css](assets/theme.css) (HTML) or the token tables (other formats). Done when every color, font and stroke on the artifact comes from those tables and each view has at most one accent element.

## Prerequisites

- Python 3.9+, standard library only.
- A network connection when viewing: the deck loads reveal.js 5.1.0 from jsDelivr and fonts from Google Fonts.
- Optional, for checking slides: Google Chrome or another Chromium browser for headless screenshots.

## Build a deck

Track these steps in your progress notes. Tick a step only when its check passes.

### 1. Brief

Get the audience, length, topic, what they should feel, and the three to five things they should remember. Ask in one message, with a suggested answer for each. Check: all five are written at the top of `outline.md` in the talk folder.

### 2. Outline

Write `outline.md`: the brief, then an arc table (section number, title, its job in the story, slide count), then a **Story** and **Must land** for each section. Plan about 8 slides a minute. Check: slide counts add up to the length, and every number or quote has a source written next to it, or is marked unconfirmed.

### 3. Script

Read [references/slide-types.md](references/slide-types.md) and [references/style.md](references/style.md#writing). Write `script.md` from the outline, one line per slide. [assets/example-script.md](assets/example-script.md) shows every slide type. Check: every line matches ``- `NNN` TYPE  [BG]  text``, the numbers run in order with no gaps, and each section opens with a SECTION slide on its own `S` color.

### 4. Build

From the talk folder:

```
python3 <skill-dir>/scripts/build.py
```

It reads `./script.md` and writes `./deck/index.html`. Options: `--script`, `--out`, `--title`, `--accent`. Check: the printed slide count equals the number of script lines.

### 5. Look

Open the deck from disk (`file://`, no server). Arrow keys step; `Esc` shows the overview grid; `?clean` hides slide numbers. To check without a person, screenshot slides with headless Chrome, one per hash `#/0`, `#/1`, and so on:

```
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --window-size=1920,1080 --virtual-time-budget=6000 --screenshot=s1.png "file:///abs/path/deck/index.html#/0"
```

Look at every BUILD run, STAT pair and SECTION slide. Check: no text runs off the stage or overlaps, every BUILD run is one diagram that grows, and each slide has at most one accent element. Fix the script and rebuild until this passes.

### 6. Share

To send the deck as one file with its montage images embedded:

```
python3 <skill-dir>/scripts/bundle.py --out deck/<talk-name>.html
```

Check: the printed image count equals the number of distinct files used by MONTAGE lines.

## Changing the engine

`build.py` is the single source of the deck's HTML and CSS. For a diagram it cannot draw, add a renderer in the talk's own copy of `build.py` and follow the diagram rules in [references/style.md](references/style.md#marks-and-diagrams). Keep the skill's copy general.
