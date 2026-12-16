## What it does

`set-sheet` keeps a story's recurring places and main props looking the same from panel to panel. For each one it writes a set file (story facts, landmarks with their positions, one fixed description and a seed), draws a four-view reference sheet with three seeds for you to pick from, and then one full-size view. Every call is saved to a `prompts.json` batch file.

It works like [character-sheet](./character-sheet.md). MOSS cannot take a reference image for a new picture, so the fixed description does the work: [story-panels](./story-panels.md) copies it word for word into every panel. A place becomes the background of every scene it is set in, and a prop is described once in any shot that names it. The sheets are how you pick and check the design, and the reference images for an engine that does take them.

## When to reach for it

When a room, a street, a vehicle or a key object changes between panels, or before drawing a story that comes back to the same places. The agent reaches for it when you ask for a location sheet, a set design, an environment reference or a prop sheet. You can also type `/set-sheet`.

## Prerequisites

The [moss-image](./moss-image.md) skill installed beside this one, with MOSS set up on an Apple Silicon Mac.

## Common questions

**What does a sheet look like?**
For a place: four views in a grid, a wide view from the way in, the reverse view, and close views of two landmarks. For a prop: front, side, back and a three-quarter view from above, on grey.

**Which places and props get one?**
A place that is the setting of two or more scenes, and a prop in three or more shots or one the plot turns on. About six per story.

**Can I change a design after the panels are drawn?**
Yes. Edit the set file's description, draw the sheet again, then refresh that set in `story-panels`; only the panels whose prompts changed are drawn again.

## It's working if

- Each sheet shows four views of one design, with every landmark where the description puts it.
- The same room looks like the same room in every scene set there, from any angle.
- A prop keeps its shape and parts in every panel that shows it.
