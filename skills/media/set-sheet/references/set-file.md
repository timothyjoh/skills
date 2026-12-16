# Set file format

One file per place or prop at `sets/<slug>/set.md`, with its images in `sets/<slug>/images/` and every image call in `sets/<slug>/prompts.json`. `<slug>` is the name in lower case with hyphens (`vance-bakery`). `story-panels` reads the lines `Kind`, `ID`, `Seed` and `Scenes` and the description block, so keep their spelling.

## Template

````markdown
# <Name>

Kind: <place | prop>
ID: <ID in capitals with underscores, the word shots use to name it>
Seed: <seed of the sheet the user picked>
Scenes: <scene IDs this place is the setting of, comma separated; leave empty for a prop>
Source: <story title>, <scenes or chapters where it appears>

## Story facts

- <fact> ("<short quote>", ch. <n>)
- <fact> (invented)

## Landmarks

1. <a fixed feature and where it is: "the oven, in the back wall, left of the door">
2. ...

## Description block

```text
<One paragraph, copied word for word into every panel. A place: kind of place, size, period, walls, floor and ceiling, then each landmark with its position (left wall, back wall, right wall, middle of the floor). No light, weather or time of day: each scene adds its own. A prop: what it is, its size against something known, materials and colours, shape, then each part with its position (front, back, top, sides) and its wear.>
```

## Images

| File | Tool | Seed | Notes |
|---|---|---|---|
| images/sheet-<seed>.png | generate_image | <seed> | <picked, or why not> |
| images/view.png | generate_image | <seed> | single view for reference-image engines |
````

## Example

````markdown
# Vance bakery

Kind: place
ID: BAKERY
Seed: 202
Scenes: S01, S02, S07
Source: The Bread Tin, chapters 1 to 3

## Story facts

- A narrow shop on the harbour front ("barely wider than the oven", ch. 1)
- Rosa's grandfather's brass till sits on the counter (ch. 2)
- Blue and white tiles behind the counter (invented)

## Landmarks

1. Marble counter running along the left wall, brass till on its far end
2. Black iron oven in the back wall
3. Shop window and door in the right wall, facing the harbour

## Description block

```text
A narrow 1950s seaside bakery barely wider than its oven, with blue and white tiled walls and a worn red-brick floor: a floury white marble counter runs along the left wall with an ornate brass till on its far end, a black iron oven with a round door fills the back wall, wooden bread racks stand beside the oven, and a bay window and a glass-panelled door fill the right wall.
```
````
