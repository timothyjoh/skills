# Fast-talk style

The look and the writing rules. Read this before you style anything in this look, deck or not. The values are the single source; [theme.css](../assets/theme.css) and [build.py](../scripts/build.py) carry the same numbers.

## Contents

- [Colors](#colors)
- [Type](#type)
- [Backgrounds](#backgrounds)
- [Marks and diagrams](#marks-and-diagrams)
- [Motion](#motion)
- [Writing](#writing)
- [Other formats](#other-formats)

## Colors

| Token | Value | Use |
|---|---|---|
| ink-black | `#0b0b0b` | `[B]` background; text on light |
| ink-text | `#0d0d0d` | Text and 6px strokes on white |
| paper-white | `#f7f6f2` | `[W]` background; fills inside nodes |
| chalk | `#f4f3ee` | Text and strokes on black |
| paper ink | `#1d1915` | Text on the paper background |
| accent | `#ff3b2f` | The one color that means "look here": the new or hot node, key-word underline, stat numbers, handwritten notes, quote marks, agent cells |
| seal red | `#c8321e` | Japanese material only: the stamp seal, kanji meanings |
| hand yellow | `#ffe066` | Handwritten text on black |
| paper gradient | `radial-gradient(ellipse at 50% 40%, #f7f0e1 0%, #ebdfc6 70%, #e2d3b5 100%)` | `[P]` background |

Section palette, `S1` to `S6`, repeating from `S7`: `#ff3b2f` red, `#ffd60a` yellow, `#2f6bff` blue, `#00b863` green, `#ff8a00` orange, `#a24bff` purple. Yellow, green and orange take black text; red, blue and purple take chalk text.

Use one accent per slide. Everything else is black, white or paper. A slide with two red things has no focus.

## Type

Three families from Google Fonts:

```
https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;600;800;900&family=Noto+Sans+JP:wght@700;900&family=Caveat:wght@600;700&display=swap
```

| Role | Font | Weight | Size on a 1920x1080 stage | Tracking | Line height |
|---|---|---|---|---|---|
| WORD (1 to 4 words) | Noto Sans | 900 | 250px at 10 chars or fewer, 210 to 16, 170 to 24, else 130 | -0.035em | 1.02 |
| LINE (one sentence) | Noto Sans | 800 | 150px down to 64px by length; each sentence on its own line | -0.035em | 1.02 |
| Stat number | Noto Sans | 900 | 360px, accent | -0.045em | 0.9 |
| Section number | Noto Sans | 900 | 560px, bottom left | -0.06em | 0.8 |
| Quote | Noto Sans | 800 | 120px down to 76px; 380px accent quote mark | -0.02em | 1.08 |
| Node and box labels | Noto Sans | 800 | 64px (46px small) | normal | 1.1 |
| Attribution, axis labels, slide number | Noto Sans | 600 | 44px; slide number 26px at 35% opacity | 0.05em on the number | normal |
| Handwritten note | Caveat | 700 | 70px to 220px, rotated -2.5 to -3deg | normal | 1 |
| Kanji | Noto Sans JP | 900 | 380px to 640px, `font-feature-settings: 'palt'` | 0.02em | 1 |

Default body weight is 800. Text is centered unless it is a quote, a section title or a map label.

Key-word underline: `text-decoration: underline; text-decoration-thickness: .07em; text-underline-offset: .14em; text-decoration-color: <accent>; text-decoration-skip-ink: none`. A TERM slide uses a 14px underline at a 26px offset.

## Backgrounds

| Code | Fill | Text | Use |
|---|---|---|---|
| `B` | ink-black | chalk | Statements, stats, terms, the close |
| `W` | paper-white | ink-text | Diagrams, models, explanations |
| `P` | paper gradient | paper ink | Japanese material and image montages |
| `S1`..`S6` | section palette, full bleed | per the color | SECTION slides only: the main pattern interrupt |

Alternate `B` and `W` in runs of one to four slides so the room's light changes. A HAND slide is the small interrupt inside a section; a SECTION slide is the big one.

## Marks and diagrams

- Strokes are `currentColor` at 6px. Rounded nodes: 28px radius boxes, or 999px pills on a ring.
- The new or hot piece is filled with the accent and has white text. Earlier pieces stay outlined. On a MAP slide, the lit stage is the accent and the others drop to 30% opacity.
- Connectors are dashed or dotted (`stroke-dasharray: 4 22` round caps on rings, `10 14` on hub spokes). Arrows are text glyphs (`→`, `↓`) at 60% opacity.
- Labels on diagrams that explain rather than name ("you are here", "new word", "agent", row labels) are Caveat 700 in the accent, rotated about -3deg.
- Images in a montage: 12px white border, a soft drop shadow (`0 14px 40px rgba(0,0,0,.35)`), tilted -9 to +9deg, overlapping, newest on top.
- The close is a wireframe planet: a dark sphere with its right half drawn as a wire globe, a dashed accent seam, an orbit ring and one accent spark.

Draw a new kind of diagram with these rules: outline everything in 6px `currentColor`, fill only the newest or most important piece with the accent, and annotate in Caveat.

## Motion

- No slide transitions (`transition: 'none'`). The cut is the rhythm.
- A BUILD step brings its new piece in with a 0.35 to 0.45s fade or pop (scale .92 to 1). Nothing else moves.
- A montage image drops in from scale 1.15.

## Writing

- **Fast talk** (Dick Hardt "Identity 2.0", Lessig). 8 to 12 seconds a slide, BUILD steps faster. About 8 slides a minute. The speaker carries the meaning; the slide carries one idea.
- One to four words for WORD, one short sentence for LINE. Split two sentences across two slides before you shrink the type.
- Underline one key word with `_word_`, at most one per slide.
- Name a jargon word alone on a TERM slide, then explain it on the next slide.
- A number enters in a STAT pair: the label alone, then the label with the number.
- Callbacks: a line from the opening returns, word for word, near the end.
- End on FINAL: a name and a handwritten next step.
- Every number or quote on a slide has a source in the talk's notes. Mark what you could not confirm as unconfirmed.

## Other formats

For a page, one-pager, chart or artifact in this look, link [theme.css](../assets/theme.css) or copy its `:root` block. Keep the rules: black, white and paper, one accent per view, Noto Sans 800/900 with tight tracking, Caveat for notes, 6px outlines, and the accent only on the thing that matters.

For PowerPoint or Keynote, use the color and type tables above. Set the slide to 16:9, Noto Sans Black and ExtraBold, Caveat Bold, and no transitions.
