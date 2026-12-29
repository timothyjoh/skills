## What it does

`rea-video` takes a finished video apart shot by shot: how each shot was made, where the cuts are, the text on screen, the voice, music and effects. It then helps you reuse what it found, as a plan for a new film in that style or as draft prompts for a text-to-video model. It was written by [JuneYaooo](https://github.com/JuneYaooo/rea-video) and is vendored here unchanged.

The defining constraint: the tool measures, and the agent looks. The first automatic answer is a draft. The agent has to check it against real frames before you rely on it.

## When to reach for it

The agent reaches for it when you share a video and ask how it was made, whether it is AI, or how to make one like it. It analyses and plans. To build the new film, hand the report to `explainer-video`, [cinetic-studio](./cinetic-studio.md) or ordinary code.

## Prerequisites

The `rea-video` command, installed at the version named in the skill's `ORIGIN.md`, plus `ffmpeg`. It downloads more than 400 MB of models into `~/.cache/rea-video` on first use. The skill's instructions are in Chinese; ask for reports in English.

## Two ways to reuse a video

- **In code.** It suits motion graphics. We measured a black, white and red film and built a new one from its cut rhythm, colours, caption timing and tempo.
- **As prompts.** It has profiles for about 35 video models and drafts a prompt for each clip. These are reconstructions, not the creator's prompts. Ask for the text strategy, or the plan feeds the original video to the model as a reference.

## What our tests showed

Across three jobs (a designed film, a Flash animation from 2000 and six AI-made shorts), these needed a person or agent to correct them:

- **Cuts:** it missed real ones and marked lightning, splashes and continuous moves as cuts.
- **Method:** it called the Flash animation "live action or AI" before review.
- **Text and speech:** it read drawings as letters and garbled short lines of dialogue.
- **Sound:** tempo and effect types were sometimes wrong. It called a singer a computer voice.

Some of those errors stay in its own report even after review, so trust the agent's written summary over the report.

## Common questions

**Does it cost anything?** The analysis runs on your machine. Its remake steps can use paid services, so say no to those unless you want them. ChatCut sponsors the project and appears in its suggestions.

**Is every command in it safe?** `references/chatcut.md` contains an installer that runs a script straight from the web. Do not run it unless you chose ChatCut yourself.

## It's working if

- The agent says which shots it checked by eye and which it could not confirm.
- Cut times match when you step through the video.
- Prompts are labelled as reconstructions.
