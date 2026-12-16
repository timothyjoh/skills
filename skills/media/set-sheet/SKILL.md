---
name: set-sheet
description: Turn the recurring places and main props in a story into reference sheets and fixed descriptions that keep them the same in every picture made with the local MOSS-Image model. Writes one set file per place or prop (ID, kind, scenes, landmarks, a description block, seed), draws a four-view sheet with three seeds for the user to pick, then one full-size view for engines that take a reference image, and saves every call as a batch file. story-panels reads the set files, so a room gets the same text in every scene and a prop is described where a shot names it. Use when a story's rooms, buildings, streets, vehicles, machines or key objects change between panels, when the user asks for a location sheet, set design, environment or location reference, prop sheet or prop turnaround, or when a screenplay story folder needs its recurring places and props fixed before story-panels draws it.
---

# Set sheets

Characters stay recognisable because the same identity text and seed go into every prompt. Places and props drift for the opposite reason: each scene and each shot describes them in its own words, so a room loses its bed in one scene and a machine changes shape in the next. A set sheet fixes one description per place or prop, which every panel then copies word for word.

MOSS takes no reference image when it draws a new picture, so on MOSS the description does the work; the sheet is how the user picks the design and checks it. The sheet and the single view are also the reference images for an engine that takes them (`gen-media`'s ComfyUI `moss-image-edit` workflow, which holds a reference only partly, or a paid image-edit model).

## Prerequisites

- The `moss-image` skill installed beside this one (`../moss-image/scripts/moss-image.sh` relative to this skill folder; override with `SET_SHEET_MOSS=<path to moss-image.sh>`), or the MOSS MCP tools. Call the Skill tool with `moss-image` to install or check it.
- A story folder from the `screenplay` skill (`story.json`), or any written source.
- `story-panels` reads the set files; it is optional here.

## 1. Choose what gets a sheet

Read `story.json` (or the source). List:

- **Places:** a place that is the setting of two or more scenes, even when the slug lines word it differently. Note its scene IDs.
- **Props:** an object in three or more visual lines, or one the plot turns on (a vehicle, a machine, a weapon, a door).

Keep to about six; say which ones you skipped. Give each an ID in capitals with underscores (`BAKERY`, `TILL`): shots name it by this ID, as they name characters.

## 2. Write the set files

One file per place or prop at `sets/<slug>/set.md`, in the format in [references/set-file.md](references/set-file.md). The description block is the part that matters:

- A place: kind of place, size, period, walls, floor and ceiling, then three to five landmarks, each with its position ("a black iron oven in the back wall"). Fixed positions are what keep a room the same from two angles. Leave out light, weather and time of day; each scene adds its own.
- A prop: what it is, its size against something known ("the size of a farm tractor"), materials and colours, shape, then each part with its position (front, back, top) and its wear.
- Say what is there, never what is missing, and put no lettering on anything: MOSS turns words on signs into gibberish.

Fill gaps with choices that fit the story, marked `(invented)` under Story facts.

## 3. Draw the sheet with three seeds

Use the place or prop template in [references/prompt-templates.md](references/prompt-templates.md), with three seeds (for example 101, 202 and 303). Save each as `images/sheet-<seed>.png` and add every call to `prompts.json`. Check each sheet:

- Four views, the same design in all four.
- Every landmark or part present, where the description puts it.
- No people, no creatures, no lettering.

If a landmark is missing or moves between views, make its wording bigger and more specific, then draw three more seeds. Show the user the three sheets (open the files, no server) and ask which design to keep. Do not choose for them. Write the picked seed into the set file and keep the description block word for word from now on.

## 4. Draw the single view

With the picked seed, draw the single view from the templates as `images/view.png`. It is the full-size image to give an engine that takes a reference image.

## 5. Hand over to story-panels

`story-panels --init` reads every `sets/*/set.md` in the story folder; for a story already set up, run `story-panels --refresh <slug>` for each new or changed set. A place becomes the setting of the scenes its file lists, as `{ "place": "BAKERY", "light": "night" }` in `panels/identities.json`; rewrite each `light` as that scene's light and time ("lit by one hanging bulb, late at night"). A prop is described once in any shot that names it by ID or name. Then point the shots at them: name the prop by ID, and drop any wording in a shot that describes the place or prop again, since a second description draws a second one.

## What the tests showed

On one story (December 2026), a room and a machine each got a set file and a sheet, then 20 panels were drawn again with them. All 9 panels in the room showed the same room (fireplace and bed on the left, shelves and pictures at the back, door on the right), where the panels before had a different room each time; all 11 panels with the machine showed the same machine, which before was mostly missing or a blur. The cost: a long prop description pulls focus, so a shot that wanted the machine small and far back drew it large. Keep a prop's description to its shape, size and main parts.

## Report

Each place and prop with its picked seed and sheet, any landmark that would not hold, the scenes each place now sets, and the next step: redraw the panels in those scenes with `story-panels`.
