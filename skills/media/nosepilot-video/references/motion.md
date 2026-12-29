# How a Nosepilot film moves

Taken from a frame-by-frame study of Alex Sacui's Flash film *nosepilot* (2000) and its original files, then tried in the `ball-planet` sample.

## Contents

- [Joining scenes](#joining-scenes)
- [Colour](#colour)
- [Figures](#figures)
- [Things that move](#things-that-move)
- [Faults seen so far](#faults-seen-so-far)

## Joining scenes

The scene does not end; it turns out to be something else. Plan this first. A plain cut is the exception.

| Method | How | In the sample |
|---|---|---|
| Grow | An object leaves the ground and becomes the size of the frame's subject | ball to planet, 6.6 s |
| Relay | The object is redrawn in about 8 steps. Each new drawing lands at full strength and the old one fades over about 0.4 s. Each region has its own start time. `relay()` | lime patches to continents, 8.4 s |
| Curtain | The background turns out to be cloth, or a wall, or a page: its edge slides through the frame | night falls, 7.4 s |
| Zoom | One unbroken push to a detail that was there from the start, tiny. Put the target on the rim of a planet and the rim becomes the horizon. `zoomKeys()` | planet to ship, 13.4 s |
| Cover | A cloud or a body passes close by and fills the frame; change the scene behind it; let it leave the frame | cloud, 18.7 s |
| Pan | One long slide while all the colours change together. `mixAll()` | sea to harbour, 22 s |
| Dive | Push into a flat area until it fills the frame. That colour is the next page | headlight to white, 34 s |
| Flip | Same pose, light and dark swapped in one frame | not in the sample |

Use hard cuts only as accents: two to four extreme close-ups in a row, half a second each.

End where the film began (the same page colour, the same object) so that it can loop.

## Colour

- One colour family per place: 4 or 5 tones of one hue, dark to light, set as a list and passed as `pal`.
- One accent colour belongs to one character in every scene. The eye follows it across the changes.
- Depth is tone. Far: pale, with little difference between tones. Near: dark and strong. If the foreground gets lost, make the backdrop paler before changing anything else.
- A character is in the picture once. Do not repeat it in clouds, boats or scenery.
- White page, no floor line. A flat shadow shape under the feet is enough.
- No gradients, outlines, blur or glow.

## Figures

- Swap between a few strong poses instead of moving through every position. Let the old pose fade over the new one for about 0.13 s: `poses()` does it.
- Wind up, hold, then release in one frame. Stretch the first frame of the release and settle in 0.2 s.
- Between swaps, keep one or two parts moving with `bend`: hair, tail, ears, beard, one arm. The body holds.
- Run cycles: 4 drawings at about 11 a second. Walks: 4 at about 7.
- Short loops of 0.7 or 1.3 s.
- Landing: squash for one or two frames, one small second bounce.

## Things that move

- The camera slides and scales; it does not shake.
- In a parade, give each figure its own fixed speed. Different speeds make depth.
- A long pan needs about 5 s for two or three screen widths.
- Zooms are even in ratio, not in size: always use `zoomKeys`.
- Things in the air drop a flat shadow on what is under them, off to one side.
- Let something small happen in the back: a gull, a boat, a walker.

## Faults seen so far

| Fault | Fix |
|---|---|
| A passing cloud vanishes while it still covers a corner | Give it enough sideways speed to leave the frame before its time ends |
| A character jumps when it passes from one scene function to the next | Compute its last position in the first scene and start from it in the second |
| A figure turns brown or muddy as it fades | Fade it with `alpha`, `poses()` or `group()`, not with `globalAlpha` |
| Something in front pops behind | Change the drawing order only while the two do not overlap |
| A zoom drifts off its target | Move the camera by `k = (1 - 1/z) / (1 - 1/zMax)` along the line to the target, not by time |
| The scene change is seen at the edge of the cover | Check the exact frame of the change: the cover must fill all of it. Check again after the covering cloud is redrawn |
| The shot is so tight that the place is lost | Show the thing the figure stands on |
