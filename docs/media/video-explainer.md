## What it does

`video-explainer` turns a topic, article, codebase or link into a one-minute explainer in one of three modes: Motion, Illustrated or 3D. It writes the script, makes a local voice, adds captions, runs automatic checks and opens a page where you leave notes on exact frames. It was written by [Peter Yang](https://github.com/petergyang/video-explainer) and is vendored here unchanged.

The defining constraint: the film follows one example from start to end, in one setting, with one main picture filling the frame.

## When to reach for it

The agent reaches for it when you ask for an animated explainer. `explainer-video` in this repo does a similar job, so name the one you want. Choose this one for the hand-drawn picture-book look or the review page. Choose `explainer-video` for a wider choice of styles or several styles from one script.

## Prerequisites

Node, `ffmpeg` and Python. The first run checks your tools and, with a voice, downloads about 1.4 GB. A Gemini key is optional.

## What our demo showed

We used Illustrated mode on the Knight Capital opening. Paper grain, crayon strokes and slightly moving lines held together as one picture book, with old code as a purple animal asleep in server 8.

- **It is fast.** The draft rendered in 47 seconds.
- **Its checks earn their place.** One found three half-drawn frames that were missed by eye.
- **Characters are your agent's work.** The skill supplies brushes, not people, so figures move like simple puppets.
- **Captions can run early.** Its word times were 0.1 to 0.3 seconds ahead of our recording. If you bring your own audio, check them, and expect to type scene times by hand.

## Common questions

**Can it make vertical video?** Yes, ask for 9:16. Its default caption position then sits partly under the buttons that TikTok, Reels and Shorts draw on top, so ask for captions higher up.

**How do I stop it using the whole machine?** Set `PRODUCER_MAX_WORKERS`. The skill does not mention it.

## It's working if

- One example runs through the whole film.
- You review a draft in the browser and your notes point at frames.
- The check report comes with the film.
