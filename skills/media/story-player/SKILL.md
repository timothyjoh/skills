---
name: story-player
description: Build the graphic-novel player, for a voiced and illustrated story folder, as one static HTML page per chapter of about five minutes that plays the chapter's audio and scrolls the panels and lines in step with it, highlighting the line being spoken, with links between chapters and an index page. Works from disk with no server. Use when a story has audio from storytime (timeline.json) and panels from story-panels and the user wants to read and listen to it, asks for the story player, the HTML pages, a read-along or an audio-synced comic.
---

# Story player

One page per chapter: scene headings, panels and the spoken lines in story order, with the chapter's MP3 in a bar at the bottom. While it plays, the line being spoken is highlighted and kept in the middle of the screen. A click on a line jumps the audio there. Scrolling by hand pauses the following until the reader presses Follow. Pages link to the previous and next chapter and to an index of chapters.

## Prerequisites

Node 20 or newer, and a story folder with:

- `story.json` and `chapters.json` from the `screenplay` skill,
- `timeline.json` and `audio/<chapter>.mp3` from `storytime` (its story-folder mode),
- `panels/<style>/` from `story-panels` (optional: a missing panel shows its visual line as text, so the player can be checked before the art is done).

Resolve `scripts/build-player.mjs` from this skill folder.

## Build

```bash
node <skill-folder>/scripts/build-player.mjs stories/<slug> --style cinematic
```

It writes `player/index.html` and `player/<chapter>.html` for every chapter that has audio, with relative links to the audio and panels, so the story folder can be moved or zipped whole. `--out <folder>` writes elsewhere inside the story folder. Rebuild after new audio or panels; it is fast.

## Check

- Open `player/index.html` as a file (no server) and play a chapter. The highlight follows the voice, the page keeps the current line in view, and each panel is on screen while its lines play.
- A highlight running early or late across a whole chapter means the timeline and the MP3 disagree: render the chapter again with storytime.
- On a phone-width window the page has no sideways scroll.

## Report

The path of `player/index.html`, the chapters built, and any chapter without audio or with panels shown as text. Offer the next step: a Ken Burns video of a chapter with `story-video`, once it exists.
