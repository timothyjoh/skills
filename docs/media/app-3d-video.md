## What it does

`app-3d-video` makes a 20 second vertical promo for an iPhone app: the app on a 3D phone, a mascot that jumps on and presses its buttons, short headlines and an original score on the same beat. It was written by [Huy Pham](https://github.com/huypham85/app-3d-video-skill) and is vendored here unchanged.

The defining constraint: everything is drawn in Swift on your Mac, with no stock footage and no downloads. The screens are drawn again in code, so they need checking against the real app.

## When to reach for it

The agent reaches for it when you ask for a 3D promo, a teaser or a feature video for an iPhone app. For a web app or a tablet layout filmed from an angle, use [ui-perspective-shots](./ui-perspective-shots.md). For a flat motion-graphics spot, use [motion-video](./motion-video.md).

## Prerequisites

A Mac with Xcode's command line tools, `python3` with NumPy and Pillow, and `motion-video` installed beside it under the same name.

## What our demo showed

We made a promo for our card game Ichi. The lucky cat from the game's own portrait became the mascot. The agent played a real round with the game's own rules, copied every screen into Swift and compared six of them with screenshots.

- **Rendering is slow:** 20 seconds at 60 frames a second took about 11 minutes.
- **The look is fixed:** ivory background, metal phone, heavy headlines with an orange second line. Ask if you want something else.
- **The mascot gets in the way at times.** Check that it does not cover the words you need people to read.

## Common questions

**What if my app has no mascot?** Give the agent a character from your icon or art, or ask it to propose one before it builds.

**Can I show a price, a date or a store badge?** Only if they are true. Tell the agent when the app is not released, so the end card shows the name alone.

## It's working if

- Screens match the real app when you put them side by side.
- The mascot's landings fall on the notes.
- You approve stills before the full render.
