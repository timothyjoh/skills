# Capturing the product

Read this at step 5.

## Software: rebuild the screens

A screen recording can only be zoomed and cut. A screen rebuilt in HTML can move part by part: a card slides in, a number counts up, a field types itself, a button presses. So each feature's screen is captured and rebuilt.

For each feature in `demo/features.md`:

1. Open its URL in the user's browser (they may need to sign in; never ask for their password in chat). Put the app in the agreed state with safe sample data.
2. Take a screenshot at 1440 x 900 (and at phone width if the demo is 9:16). Save it as `demo/screens/<feature>.png`.
3. Read the page's text and the key computed styles (fonts, colors, radii, spacing) with the browser's page-text and JavaScript tools.
4. Rebuild the screen as `demo/screens/<feature>.html`: the same layout, labels and colors, built from simple blocks with one class or id per part that will move. Leave out anything that will never be on screen. Replace real people and data with sample data.
5. Put the rebuild beside the screenshot and compare at a glance: layout, copy, colors, icons. Fix differences before moving on.

The app's own UI keeps its own look; the brand system from `DESIGN.md` applies to everything around it (titles, captions, backgrounds, transitions, end card).

## Physical products

- Ask for real photos: front, side, back, in use, and the label close up. Plain backgrounds are easiest to work with.
- No studio shots: call the Skill tool with `gen-media` with the real photos as input images and ask for clean studio versions, keeping shape, label and color exactly. Check each result against the real photo.
- Scenes and motion (the product on a desk, in a hand, turning): also gen-media, from the checked stills, as image-to-video. Storyboard these first; each clip takes time and may cost money.
