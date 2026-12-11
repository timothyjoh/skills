---
name: story-panels
description: Draw a screenplay's visual lines as graphic-novel panels with the local MOSS-Image model, in one of five art styles (realistic, cinematic, illustrated, comic, manga), keeping each character consistent through a fixed identity description, outfit and seed. Runs a style trial that draws one scene in all five styles with a picker page, then draws the chosen style for a chapter or the whole story, in 16:9 or as a vertical 9:16 copy. Use when a story folder from the screenplay skill needs panels, images or illustrations, when the user asks for a graphic novel's art, comic panels, manga panels or storyboard frames from story.json, or to compare art styles for a story.
---

# Story panels

Every visual line in `story.json` is one panel. A panel's prompt reads: the style, the shot (one frozen frame written for that line, with each character's look and outfit in brackets where they are first named), who is in the picture, the scene's setting as background, then the style's finish. The same character therefore gets the same description, outfit and seed in every panel. MOSS gets no reference image, so faces match closely, not exactly.

## Prerequisites

- Node 20 or newer.
- The `moss-image` skill installed beside this one (`../moss-image/scripts/moss-image.sh`; override with `STORY_PANELS_MOSS`), on an Apple Silicon Mac with MOSS installed. Call the Skill tool with `moss-image` to install or check it.
- A story folder from the `screenplay` skill. `timeline.json` from `storytime` is optional; with it, the script warns where a chapter goes over a minute without a new panel.

Resolve `scripts/story-panels.mjs` from this skill folder.

## 1. Write the identities

```bash
node <skill-folder>/scripts/story-panels.mjs stories/<slug> --init
```

This writes `panels/identities.json`: per character `name`, `seed`, `base` (who they are and how they look), `look` (a copy of `base` to shorten), `outfits` (from `story.json`) and `bases` for looks that change the head; per scene a `settings` line. It also writes `panels/shots.json` with each visual line as its starting shot (step 2). If `character-sheet` made `characters/<slug>/character.md`, its identity block, seed and Outfits list are used, and a look marked `(changes head)` there brings its own base.

Then edit the file. This is the step that decides consistency:

- Rewrite each `base` as one picture-ready sentence or two: age, gender, build, hair, face, eyes, skin, and the period and place ("A broad-shouldered woman of about thirty, in a 1950s seaside town, with ..."). Facts copied from the story ("Thin. Twenty-two years old.") draw worse.
- For each entry in `bases` (a haircut, an injury), check the old hair or feature is gone; the outfit sentence carries the new look.
- A character with a character file (from a cast actor) already reads as a picture-ready description; leave its `base` as it is.
- Shorten each `look` to one phrase of about 40 words, starting with "a" or "an", with no name and no clothes: build, age, skin, hair, face, eyes, and one or two marks. Keep every word about build and face; cut backstory and repeats. A look cut to 30 words lost "broad-shouldered" and "square jaw", and the man came out heavier and older. For an animal, give its real size ("an ordinary house-cat-sized Persian cat"); without it a cat was drawn the size of a man.
- Rewrite each scene's `settings` as the place, period, time of day and light, without story-only facts ("Night in a small seaside bakery in the 1950s, lit by one hanging bulb"). A slug line like `OLD MILL` reads to the model as a mill that is old, and a surname in a slug (`VANCE HOUSE`) reads as nothing at all. A shot that looks out of the scene's place (the street seen from a bedroom window) gets its own entry under its line ID, which wins over the scene's.

After a character is re-cast or gets new sheets, rebuild only that character's entry, keeping your edits to everything else, then redraw. Only panels whose prompt changed are drawn again:

```bash
node <skill-folder>/scripts/story-panels.mjs stories/<slug> --refresh <character-slug>
```

## 2. Write the shots

`panels/shots.json` maps each visual line's ID to the shot that is drawn. A visual line is story prose and often holds several moments ("leaps from his shoulder out of the window while he grabs at empty air"); a shot is the one frame a camera would catch. Rewrite every entry:

- Start with the framing: wide, medium, close, low angle, from behind.
- Say who is where and how big: "on the left", "high in the upper right, small against the sky", "half his height", "tiny in the frame".
- Name each character by ID once. The script puts their look and outfit in brackets after that first mention; a second description of the same character drew them twice. Refer back with "he", "she" or the name.
- Leave out anyone the frame does not show; only the characters the shot names are drawn.
- Say what is there, not what is missing: "a flat, empty plain to the horizon", not "no buildings". Some words draw what they name: "city" drew a lit skyline, and "letters", "text" or "sign" draw gibberish lettering ("a blank panel of pale light" draws a floating screen).
- A big event (a building falling, an explosion) beat a person in the same frame in every try. Give the event its own shot, or put the character small and from behind.
- When the moment changes a look (a hat knocked off), write the entry as `{ "shot": "...", "outfits": { "ID": "outfit-id" } }`.

A run warns about panels still using their visual line as the shot. The shots are the cheapest place to fix a panel, so offer the user `shots.json` to read before drawing: reading 60 shots takes minutes, drawing them takes two hours.

## 3. Run the style trial

```bash
node <skill-folder>/scripts/story-panels.mjs stories/<slug> --trial --scene S01
```

It draws that scene's panels in all five styles with the same seeds into `panels/trial/<style>/` and writes `panels/trial/index.html`. Pick a scene with a main character in it. Each panel takes about two minutes, so run it in the background. Give the user the page (open as a file, no server) and ask which style to use for the whole story. Do not choose for them.

| Style | Look |
|---|---|
| realistic | Documentary photograph, natural light |
| cinematic | Film still, dramatic light, shallow depth of field |
| illustrated | Painterly storybook, gouache and watercolour |
| comic | American comic, bold ink, flat colour, halftone |
| manga | Black-and-white manga, ink and screentone |

## 4. Draw the story

```bash
node <skill-folder>/scripts/story-panels.mjs stories/<slug> --style cinematic --chapter C01
node <skill-folder>/scripts/story-panels.mjs stories/<slug> --style cinematic                  # every scene
node <skill-folder>/scripts/story-panels.mjs stories/<slug> --style cinematic --aspect 9:16    # vertical copy
```

Panels go to `panels/<style>/<line-id>.png` (`panels/<style>-vertical/` for 9:16) with `panels.json` recording each panel's call and seed. A panel is drawn again only when its prompt changes (an edited identity, setting or shot) or with `--force`. `--dry-run` lists what would be drawn and prints the first prompt; `--quality draft` is about 25% faster.

Each panel uses the seed of the first character the shot names. Everyone in the shot shares one prompt, each described once: in tests on one story this kept two people's traits apart (two goblins, a man and a rat-man) where the old two-box layout drew a held cat twice, made a cat as big as a man, and stood a woman who was leaning from a window in the street. The prompt also says who is in the picture and to draw each once. Name an animal character by ID in the shot; "a cat" draws a random cat. Three or more characters may blend; keep such shots to a group seen from a distance.

## 5. Check the panels

Open each chapter's panels in order (or the player, once built) and check:

- The panel shows the shot: who, doing what, where, and how big. Count the figures; a character drawn twice, sometimes as a second face in fur or a faint ghost, is the most common fault.
- Each character matches the identity and the scene's outfit; a haircut shows after it happens, not before.
- No text, captions or speech bubbles crept in.

To fix one panel, edit its shot in `shots.json` (or the identity or setting), then rerun; only changed panels are drawn. `--reseed L0550,L1010` draws those panels again with a new seed (a doubled figure, a wrong pose). When a change to a setting or to this script rewords prompts for panels you already checked, `--accept` with their line IDs keeps those images and records the new prompt, so only the rest are drawn. For a panel that is right except one area (most often an extra copy of a character), use `moss-image`'s `edit_image` with a mask box and save over the file. Mask boxes are in the panel's own pixels (a 16:9 panel is 1024x576; read the size first). Pass `max_side` equal to the panel's width, or the edit comes back smaller. Describe the masked area as empty background; keep the box off faces, or the face is repainted too. After two failed tries, keep the best and name the defect in the report.

## Report

The style used, how many panels were drawn and how long it took, the panels you redrew and why, any defect left, and any chapter warnings about gaps over a minute. Offer the next step: building the player with `story-player`.
