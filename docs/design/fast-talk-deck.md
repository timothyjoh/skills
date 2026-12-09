## What it does

`fast-talk-deck` builds a fast talk: a deck of one idea per slide, cut without transitions, at about eight slides a minute, in the style of Dick Hardt's "Identity 2.0". You or the agent write a script with one line per slide (`WORD`, `LINE`, `STAT`, `BUILD` and so on), and a bundled Python script turns it into a single reveal.js HTML file that you open from disk.

The defining constraint is a fixed look. It uses black, white and warm paper, one red accent (`#ff3b2f`) that marks the one thing to look at, heavy Noto Sans with tight tracking, and Caveat for handwritten notes. The same tokens come as a CSS theme, so a one-pager, chart or report can match the deck.

## When to reach for it

The agent reaches for it when you ask for a deck, talk or keynote in this style, a "fast talk", or something restyled "like the talk deck". For a brand with its own `DESIGN.md`, use [design-system](./design-system.md) and [landing-page](./landing-page.md) instead. For a narrated video, use [explainer-video](../media/explainer-video.md).

## The script

Each slide is one line: ``- `012` HAND  [W]  Attention is scarce. Not speed.`` The type picks the layout. The background code picks black (`B`), white (`W`), paper (`P`) or a full-bleed section color (`S1` to `S6`). A run of `BUILD` lines grows one diagram (a chain, a ring, a hub, a kanban or a row of kanji) by one piece per slide. Headings and notes can sit between the lines; the build ignores them.

## Common questions

**Can I change the red?** Yes: `build.py --accent "#2f6bff"`. Keep it to one accent.

**Does it work offline?** Not as shipped. reveal.js and the fonts load from CDNs. Download them and point the page at local copies before you present without a network.

**How do I send it to someone?** `bundle.py` embeds the montage images, which gives you one HTML file to attach.

## It's working if

- The slide count the build prints equals the number of lines in your script.
- Every slide reads in one glance, and no slide has more than one red element.
- Each BUILD run looks like one diagram that grows, not a set of separate slides.
- Every number and quote in the deck has a source in your notes.
