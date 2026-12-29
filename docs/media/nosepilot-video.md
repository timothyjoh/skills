## What it does

`nosepilot-video` makes short animated films in the Nosepilot style: flat vector cut-out figures, in stories where one scene turns into the next. It draws the characters and places with the style of [nosepilot](./nosepilot.md), traces them into flat vector shapes, animates them in code and renders a silent MP4. You also get a page with a time slider that plays the film in a browser.

The defining constraint: scenes do not cut, they become something else. For every pair of scenes the agent must first name what the first one turns into, such as a ball that grows into a planet or a cloud that passes and leaves a new place behind it.

## When to reach for it

The agent reaches for it when you ask for a Nosepilot video, film or cartoon, or want Nosepilot art to move. You can also type `/nosepilot-video`. For still images use [nosepilot](./nosepilot.md). For a narrated explainer use [explainer-video](./explainer-video.md).

## Prerequisites

The `nosepilot` skill beside this one, the `codex` CLI signed in (or ChatGPT by copy and paste), Node 22 or newer, Google Chrome, `ffmpeg`, and Python 3.10 or newer with `vtracer`, `opencv-python-headless` and `numpy`.

## How a film is made

1. The story becomes 4 to 8 beats, with a way to join each pair.
2. Codex draws each character once, then its key poses from that design. A batch takes about a minute.
3. The drawings are traced into flat shapes in 4 or 5 tones, so each scene can give them its own colours.
4. The film is one JavaScript file. The agent checks it on contact sheets, then renders it.

Motion rules (how long a pose swap takes, how a morph is staggered, how depth is shown by tone) come from a frame-by-frame study of Alex Sacui's Flash film *nosepilot* from 2000. No art from that film is in the skill.

## Noses and faces

Characters get modest noses. The style text of `nosepilot` asks for huge ones, and this skill changes that for films only; ask for "huge noses" to have them back. Clouds, boats and other things have no faces unless you ask.

## Common questions

**Can I change a detail of a character without losing the poses?**
Yes. An `edit` job draws the finished picture again with one change, and everything else stays in place, so the film's timing still fits.

**Does it make sound?**
No. The film is silent. Add music, voices or effects after you agree on the picture.

**Can I change one scene later?**
Yes. Keep the film's folder. Colours, timing and story live in `film.js`, and a new drawing means one more image and a new trace.

**Does it cost money?**
The drawings use your ChatGPT sign-in through Codex. Everything after that runs on your computer.

**Can it walk and talk like a full cartoon?**
Figures swap between a few strong poses and move one or two soft parts, such as hair, a tail or an arm. There is no lip sync.

## It's working if

- Each scene turns into the next, and you can say what became what.
- Every place has one colour family, and the main character keeps its own colour in all of them.
- Zooms stay sharp at any size.
- The jump check on the MP4 lists only changes that were planned.
