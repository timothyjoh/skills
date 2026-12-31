---
name: product-demo
description: Make a product demo video in the brand's style. For software, the app's real screens are captured and rebuilt in code so every part can move; for physical products, real product photos drive generated shots. Storyboard first, then voiceover with word timings, then a render in HyperFrames.
argument-hint: "<product name or URL> [--length 30|60|90] [--aspect 16:9|9:16|1:1]"
disable-model-invocation: true
---

# Product demo

A good demo shows a few features clearly at a pace that fits the brand. The inputs decide that: the design system, one or two demo references, what the product does and for whom, and a short feature list that says where each feature lives. The storyboard is approved before anything is animated, because rendering takes the most time and changing a storyboard costs nothing.

## Prerequisites

- **The brand's `DESIGN.md`** (project root or a path the user gives). If it is missing, ask the user to run `/design-system` first (a typed command; you cannot start it), or confirm a one-off direction in a message.
- **The renderer:** [HyperFrames](https://github.com/heygen-com/hyperframes) (HeyGen, Apache-2.0), which turns HTML scenes into an MP4. There are two ways in:
  - Its own plugin, with ready-made scenes and a Studio app to preview before the slow render. The user installs it: `claude plugin marketplace add heygen-com/hyperframes`, then `claude plugin install hyperframes@hyperframes` (or `npx skills add heygen-com/hyperframes`). Needs Node 22 or newer.
  - Without the plugin, the scene kit in the **explainer-video** skill beside this one: `../explainer-video/scripts/new-scene.mjs` relative to this skill's folder, or set `PRODUCT_DEMO_EXPLAINER` to that skill's folder. Needs Node 20 or newer, `npx` and `ffmpeg`.
- **Voiceover:** the **narrate** skill (local Kokoro voice with word timings). Call the Skill tool with `narrate`.
- **Photoreal shots, B-roll, music:** the **gen-media** skill.
- **A browser tool** driving the user's own browser, for the app's screens and for demo references (Product Hunt, Product Video Examples when signed in). When the user says to use Brave, call the Skill tool with `brave-browser` first.

## Steps

Track these in your progress notes; tick a step only when its check passes.

### 1. Load the system

Read `DESIGN.md`, including Motion & Micro-interaction and Voice & Content Strategy.

### 2. Brief

Ask in one message, with a suggested answer for each:

- What the product does, who it is for, and the pain points it removes.
- How the demo should feel (calm and professional, fast and playful, ...), and where it will run (site hero, launch post, onboarding page, ad).
- Length (30, 60 or 90 seconds) and aspect ratio (16:9, 9:16, 1:1).
- Software or physical product.
- Voiceover or none; music or none.
- A tour of features, or a launch film led by one idea. For a launch film, stop here and call the Skill tool with `cinetic-studio` (or `motionmaxxing` when the user names it), and give it the brief and `DESIGN.md`.

Check: `demo/brief.md` holds all of the above.

### 3. Features and where they live

Agree on three to five features. More makes the demo longer and harder to follow. For each one write in `demo/features.md`: the one moment to show, the URL or screen, the clicks to get there, and the state it should be in (sample data, a filled form). Knowing where each one lives saves searching the app.

### 4. References

Read [references/references.md](references/references.md). Find one or two demos the user likes (Product Hunt and Product Video Examples in the browser, or the user's own picks) and write down their structure, pace and motion vocabulary.

Check: `demo/references.md` has, per reference: link, length, structure by section with times, cuts per ten seconds, and how UI moves (zoom, pan, cursor, highlight, type-on).

### 5. Capture the product

Read [references/capture.md](references/capture.md).

- **Software:** open each feature's screen in the browser, screenshot it, and read its text and styles. Rebuild each screen in HTML and CSS in `demo/screens/`, with real labels and safe sample data, so every element can be moved, highlighted or typed into.
- **Physical:** collect real product photos. If there are no clean studio shots, call the Skill tool with `gen-media` to make them from the real photos, keeping the product exactly as it is.

Check: every rebuilt screen, set beside its screenshot, matches in layout, copy and color at a glance.

### 6. Script and storyboard

Write `demo/script.json` in the narrate format (one `say` and `show` per line; see the narrate skill), following the reference's structure: a hook in the first three seconds, the problem in one line, each feature as one or two lines, then the action.

Build `demo/storyboard.html`: one row per line, with the line's text, the frame or frames planned for it (a still made from the rebuilt screen or the product photo, with the motion written under it), and its rough duration. Where a frame is uncertain, show two or three options side by side. Open it with its `file://` URL.

Check: the user approves the storyboard, with one option chosen wherever there were several.

### 7. Voice

If there is a voiceover, call the Skill tool with `narrate` and narrate `demo/script.json` into `demo/audio/`. Its `words.json` gives each word's time; key every on-screen event to the word that names it. With no voiceover, give each line a duration instead.

### 8. Build

**With the HyperFrames plugin:** call the Skill tool with `hyperframes` and follow it. Give it the storyboard, the rebuilt screens, the brand tokens and the narration with its word timings. Its catalog has product-demo scenes (for example a pinned product mock that swaps feature states while captions advance, and phone, tablet and desktop mocks fanned out); use them where they fit the storyboard and restyle them to `DESIGN.md`. Its skill asks once whether to send HeyGen a usage note; pass that question to the user.

**Without the plugin:** start a scene with explainer-video's script:

```bash
node <explainer-video>/scripts/new-scene.mjs --dir demo/video --narration demo/audio --aspect 16:9 --fonts "<brand font>:400:700" --title "<product> demo"
```

Then read explainer-video's `references/kit.md` and build `demo/video/assets/scene.js` from the rebuilt screens: put their markup in `html((frame) => ...)` layers and their CSS in the page, and move the parts by frame. With no voiceover, run narrate with `--silent` first, so that the folder has the beat times. Its `references/hyperframes.md` has the checks and the render.

Check: stills at every storyboard line, compared with the storyboard; fix and re-render stills until they match. Then render the full video and watch it once end to end.

### 9. Sound and extra shots

Music and sound effects: explainer-video's `scripts/synth.mjs` can synthesise them (its `references/audio.md` says how); otherwise, or when the user wants a produced track, call the Skill tool with `gen-media`. B-roll and live-action shots also go through gen-media, from real product photos when the product is physical. Keep music well under the voice.

### 10. Deliver

The MP4, a poster image from the strongest frame, the storyboard, and where the project lives. If the user will make more demos, write `demo/recipe.md`: the brief, the structure and pace that worked, the scene types used and the renderer settings, so the next demo starts from it.

## Rules

- Show the real product: rebuilt screens match the app; physical products are never changed by a generated shot.
- Sample data only; no real customer names, emails or numbers on screen.
- No claims the product cannot back up; on-screen numbers come from the user.
- Do not render the full video before the storyboard is approved.
