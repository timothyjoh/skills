---
name: story-panels
description: Draw a screenplay's visual lines as graphic-novel panels with the local MOSS-Image model, in one of five art styles (realistic, cinematic, illustrated, comic, manga), keeping each character consistent through a fixed identity description, outfit and seed. Runs a style trial that draws one scene in all five styles with a picker page, then draws the chosen style for a chapter or the whole story, in 16:9 or as a vertical 9:16 copy. Use when a story folder from the screenplay skill needs panels, images or illustrations, when the user asks for a graphic novel's art, comic panels, manga panels or storyboard frames from story.json, or to compare art styles for a story.
---

# Story panels

Every visual line in `story.json` is one panel. A panel's prompt is built from four parts that never drift: the style, the scene's setting, the line itself, and the identity and outfit of each character the line names. The same character therefore gets the same description, outfit and seed in every panel. MOSS gets no reference image, so faces match closely, not exactly.

## Prerequisites

- Node 20 or newer.
- The `moss-image` skill installed beside this one (`../moss-image/scripts/moss-image.sh`; override with `STORY_PANELS_MOSS`), on an Apple Silicon Mac with MOSS installed. Call the Skill tool with `moss-image` to install or check it.
- A story folder from the `screenplay` skill. `timeline.json` from `storytime` is optional; with it, the script warns where a chapter goes over a minute without a new panel.

Resolve `scripts/story-panels.mjs` from this skill folder.

## 1. Write the identities

```bash
node <skill-folder>/scripts/story-panels.mjs stories/<slug> --init
```

This writes `panels/identities.json`: per character `name`, `seed`, `base` (who they are and how they look), `outfits` (from `story.json`) and `bases` for looks that change the head; per scene a `settings` line. If `character-sheet` made `characters/<slug>/character.md`, its identity block, seed and Outfits list are used, and a look marked `(changes head)` there brings its own base.

Then edit the file. This is the step that decides consistency:

- Rewrite each `base` as one picture-ready sentence or two: age, gender, build, hair, face, eyes, skin, and the period and place ("A broad-shouldered woman of about thirty, in a 1950s seaside town, with ..."). Facts copied from the story ("Thin. Twenty-two years old.") draw worse.
- For each entry in `bases` (a haircut, an injury), check the old hair or feature is gone; the outfit sentence carries the new look.
- A character with a character file (from a cast actor) already reads as a picture-ready description; leave it as it is.
- Rewrite each scene's `settings` as the place, period, time of day and light, without story-only facts ("Night in a small seaside bakery in the 1950s, lit by one hanging bulb"). A slug line like `OLD MILL` reads to the model as a mill that is old, and a surname in a slug (`VANCE HOUSE`) reads as nothing at all.

After a character is re-cast or gets new sheets, rebuild only that character's entry, keeping your edits to everything else, then redraw. Only panels whose prompt changed are drawn again:

```bash
node <skill-folder>/scripts/story-panels.mjs stories/<slug> --refresh <character-slug>
```

## 2. Run the style trial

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

## 3. Draw the story

```bash
node <skill-folder>/scripts/story-panels.mjs stories/<slug> --style cinematic --chapter C01
node <skill-folder>/scripts/story-panels.mjs stories/<slug> --style cinematic                  # every scene
node <skill-folder>/scripts/story-panels.mjs stories/<slug> --style cinematic --aspect 9:16    # vertical copy
```

Panels go to `panels/<style>/<line-id>.png` (`panels/<style>-vertical/` for 9:16) with `panels.json` recording each panel's call and seed. A panel is drawn again only when its prompt changes (an edited identity, setting or line) or with `--force`. `--dry-run` lists what would be drawn and prints the first prompt; `--quality draft` is about 25% faster.

A line naming one character uses that character's seed; two characters get a layout image with one box each, so their traits do not swap. Two characters who touch (one held, carried or on a shoulder) share one prompt instead, because two boxes draw the held one twice. Every prompt names who is in the picture and says to draw each once. Name an animal character by ID in the visual line too; "a cat" draws a random cat. Three or more share one prompt and may blend; keep such visual lines to a group seen from a distance.

## 4. Check the panels

Open each chapter's panels in order (or the player, once built) and check:

- The panel shows the line: who, doing what, where. Count the people.
- Each character matches the identity and the scene's outfit; a haircut shows after it happens, not before.
- No text, captions or speech bubbles crept in.

To fix one panel, edit its visual line in `story.json` (rebuild the screenplay) or the identity, then rerun; only changed panels are drawn. `--reseed L0550,L1010` draws those panels again with a new seed (a doubled figure, a wrong pose). When a change to a setting or to this script rewords prompts for panels you already checked, `--accept` with their line IDs keeps those images and records the new prompt, so only the rest are drawn. For a panel that is right except one area (most often an extra copy of a character), use `moss-image`'s `edit_image` with a mask box and save over the file. Mask boxes are in the panel's own pixels, and panel sizes differ (a one-character panel is 1024x576, a layout panel 1344x768), so read the size first. Pass `max_side` equal to the panel's width, or the edit comes back smaller. Describe the masked area as empty background; keep the box off faces, or the face is repainted too. After two failed tries, keep the best and name the defect in the report.

## Report

The style used, how many panels were drawn and how long it took, the panels you redrew and why, any defect left, and any chapter warnings about gaps over a minute. Offer the next step: building the player with `story-player`.
