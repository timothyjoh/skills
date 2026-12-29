## What it does

`motion-video` makes a 10 to 30 second motion-graphics spot on a Mac using only Swift. It writes the music, draws every frame and encodes the file. It was written by [Huy Pham](https://github.com/huypham85/app-3d-video-skill) and is vendored here unchanged. It is also the engine under [app-3d-video](./app-3d-video.md).

The defining constraint: sound and picture share one beat grid, and the score comes first. Every movement is placed on a beat.

## When to reach for it

The agent reaches for it when you ask for a short promo, a release video or a social clip with flat graphics and music. With a 3D phone and a mascot, use [app-3d-video](./app-3d-video.md). With narration, use `explainer-video`.

## Prerequisites

A Mac with Xcode's command line tools, and `python3` with NumPy and Pillow for its checks. Keep `app-3d-video` installed beside it: new projects start from that skill's template.

## What we tested

Only its engine, through `app-3d-video`: the synthesised score, the frame drawing and the encoding all worked on our Ichi promo. We have not made a flat spot with this skill on its own.

## Common questions

**Can it use my own music?** The skill is built around a score it writes itself. Bring a finished track and another skill, such as [cinetic-studio](./cinetic-studio.md), fits better.

## It's working if

- You hear the score and see stills before the full render.
- Cuts and arrivals land on the beat.
- Claims on screen come from your release notes or your app.
