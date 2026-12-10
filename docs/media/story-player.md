## What it does

`story-player` turns a voiced, illustrated story into web pages you read while it plays: one page per chapter of about five minutes, with the panels and lines in order and the audio in a bar at the bottom. The line being spoken lights up and stays in the middle of the screen; click any line to jump there. Chapters link to each other and to an index. The pages open straight from disk, no server.

## When to reach for it

After [storytime](./storytime.md) has voiced the story and [story-panels](./story-panels.md) has drawn it (panels are optional while you check the audio). Ask for the story player or the read-along pages, or type `/story-player`.

## Prerequisites

Node 20 or newer. The story folder needs `timeline.json` and chapter MP3s from storytime.

## Common questions

**Can I scroll ahead while it plays?**
Yes. Scrolling by hand stops the page following the voice; press Follow to catch up.

**Can I share it?**
The `player` pages link to the audio and panels by relative paths, so zip the whole story folder. Keep stories under copyright private.

## It's working if

- The highlight moves with the voice, line by line, to the end of the chapter.
- Each panel is in view while its lines play.
- The next-chapter link at the end opens the next chapter.
