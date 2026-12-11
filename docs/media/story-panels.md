## What it does

`story-panels` draws a screenplay's picture lines as graphic-novel panels on your own Mac with MOSS-Image. It first draws one scene in five styles (realistic, cinematic, illustrated, comic, manga) side by side so you can pick one, then draws the whole story in that style. Each character keeps the same written description, outfit and seed in every panel, so they stay recognisable.

## When to reach for it

After [screenplay](../writing/screenplay.md) has made `story.json`: the agent reaches for it when you ask for the story's panels, comic or manga art, or to compare art styles. You can also type `/story-panels`.

## Prerequisites

Node 20 or newer and the [moss-image](./moss-image.md) skill on an Apple Silicon Mac.

## Common questions

**Will the characters look exactly the same in every panel?**
Close, not exact. MOSS takes no reference image, so consistency comes from repeating the same description and seed. For an exact face, a paid engine with reference images through `gen-media` is the option.

**Can I fix a panel before it is drawn?**
Yes, and it is the cheapest place to fix one. Before drawing, the agent writes each picture line as one camera shot in `panels/shots.json`: the framing, who is where and how big, and what is behind them. Reading the shots takes minutes; drawing them takes hours. Edit a shot and only that panel is drawn again.

**How long does it take?**
About two minutes a panel. A five-minute chapter has around fifteen panels, so about half an hour.

**Can I get vertical panels for phones and social video?**
Yes. A separate run draws a vertical copy of every panel, framed for 9:16, rather than cropping the wide ones.

## It's working if

- The trial page shows the same panels in five clearly different styles.
- A character looks like the same person across a chapter, in the outfit of each scene.
- Each character appears once per panel, at the size and place the shot says.
- No panel has text or speech bubbles in it.
