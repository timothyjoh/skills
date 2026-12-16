# Prompt templates

Fill the parts in angle brackets. `<STYLE>` is the story's art style in a few words ("cinematic film still", "bold American comic art"), `<DESCRIPTION>` is the description block copied word for word from the set file, and `<LIGHT>` is one sentence of light for the sheet only ("Lit warm orange by the fire, at night."). Keep the rest of each template as written: these layouts were tested on MOSS.

## Contents

- [Place sheet](#place-sheet)
- [Prop sheet](#prop-sheet)
- [Single view](#single-view)

## Place sheet

Tool `generate_image`, `aspect_ratio` 16:9, `size` large, `seed` `<SEED>`. Name the two landmarks that matter most for the close views.

```text
Location reference sheet of one original place, <STYLE>. Four views of the same room in a two-by-two grid separated by thin white lines: top left, a wide view from the doorway showing the whole room; top right, the reverse wide view looking back toward the doorway; bottom left, a close view of <LANDMARK 1>; bottom right, a close view of <LANDMARK 2>. The same room in every view: <DESCRIPTION> <LIGHT> No people, no animals, no text, no labels, no logos.
```

For an outdoor place, replace "room" with "place" and "doorway" with the way in ("the street corner", "the gate").

In the test (one room, three seeds) every sheet had the four views, the landmarks on the walls the description gave them, and no people or lettering. The reverse view was the weakest: one seed showed the back wall again with the door added.

## Prop sheet

Tool `generate_image`, `aspect_ratio` 16:9, `size` large, `seed` `<SEED>`.

```text
Prop reference sheet of one original object, <STYLE>, on a seamless light grey background. Four views of the same object at the same scale in a two-by-two grid: top left, front view; top right, side view; bottom left, back view; bottom right, three-quarter view from above. The same object in every view: <DESCRIPTION> Soft even studio lighting. No people, no creatures, no text, no labels, no logos.
```

In the test (one machine, three seeds) every sheet had the four views with each part where the description put it (the wheel at the front, the ladder at the back), and the three seeds drew nearly the same design: the description held it, not the seed.

## Single view

Tool `generate_image`, `aspect_ratio` 16:9, `size` large, `seed` `<SEED>`. One full-size view for an engine that takes a reference image; a quarter of the sheet is too small.

```text
<STYLE>. A wide view of <a place | an object> from <the doorway | its front three-quarter side>, the whole of it in frame. <DESCRIPTION> <LIGHT | Soft even studio lighting on a seamless light grey background.> No people, no text, no logos.
```

In the test, the room and the machine each came out as one clean view with every landmark or part in place, matching their sheets.
