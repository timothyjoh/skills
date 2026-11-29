---
name: landing-page
description: Build a landing page from the brand's DESIGN.md, real page-structure references (Lapa Ninja), proven sections (21st.dev) and copy modelled on the top competitors, as two or three variations to pick from, then audit it, add images through gen-media, and optionally a scroll story.
argument-hint: "[what the page sells, or a brief file] [--variations 2|3]"
disable-model-invocation: true
---

# Landing page

A generic AI landing page comes from a vague prompt. This skill fixes the four inputs first: the design system, references for the page's structure, the page's goal and audience, and copy instructions. Then it builds two or three variations at once, because one of several is far more likely to be close, and audits the one the user picks.

## Prerequisites

- **The brand's `DESIGN.md`**, in the project root or at a path the user gives. If there is none, stop and ask the user to run `/design-system` first (it is a typed command; you cannot start it). If the user declines, agree on a one-off direction (palette, two fonts, one mood line) in a message and say it will not be saved.
- **A browser tool driving the user's own browser** (Claude in Chrome in Claude Code), for Lapa Ninja and for copying 21st.dev code. The user may be signed in to 21st.dev there (a free account allows 2 code copies a day). When the user says to use Brave, call the Skill tool with `brave-browser` first. Without a browser, the user supplies reference screenshots and the page is built without 21st.dev code.
- Optional: the **Impeccable** skill for the audit (step 7), and the **gen-media** skill for images (step 8).

## Steps

Track these in your progress notes; tick a step only when its check passes.

### 1. Load the system

Read `DESIGN.md` fully, including Voice & Content Strategy and Do's and Don'ts. Note how fonts load (links, or `brand/fonts.css`) and where the logo is.

### 2. Brief

Ask in one message, with a suggested answer for each:

- What the product or service is, in one sentence, and who it is for (role, situation, the pain it removes).
- The one action the page asks for (sign up, book a call, buy, join a waitlist), and what happens after the click.
- Proof that exists: customer logos, numbers, quotes, press. Only real proof goes on the page; mark gaps as placeholders.
- Where it ships: a single self-contained HTML file (default), or a route in this project's framework.
- Must-have sections and anything to avoid.

Check: the goal, audience, CTA and proof list are written in `landing/brief.md`.

### 3. Structure references and copy research

Read [references/research.md](references/research.md). Find three to five full landing pages in the niche on Lapa Ninja (in the browser), plus any the user names, and write a section map for each. Study the top five competitors' sites and note how they write. Search 21st.dev for candidate sections.

Check: `landing/research.md` has the section maps, the competitor copy patterns, and the 21st.dev candidates with URLs.

### 4. Plan and copy

Write `landing/plan.md`: the section order with each section's job, the reference it borrows from, and its layout. Write `landing/copy.md`: every headline, line and button label, in the brand voice from `DESIGN.md` and the competitor patterns, following the copy rules in research.md.

Show both to the user in one message and get a yes before building. Copy changes are cheap now and costly after three variations.

### 5. Build the variations

Build two or three variations (default three) of the same plan and copy. They differ in direction, not in detail: for example a type-led hero, an image-led hero, and a product-UI hero, or a different section rhythm. Each uses only `DESIGN.md` tokens.

- Single-file target: `landing/a/index.html`, `landing/b/index.html`, `landing/c/index.html`, each self-contained (inline CSS and JS; images in `landing/assets/`).
- Framework target: one route or component per variation, using the project's conventions. A 21st.dev section is copied through the user's browser when it fits; otherwise rebuild it from its description and preview.

Open each with a `file://` URL (do not start a server for static files; a framework project uses its own dev server). Take screenshots at 1440 px and 390 px wide and fix anything broken before the user sees it. Write `landing/compare.html` that shows the variations side by side (an iframe each, or the screenshots, with labels).

Check: every variation renders at both widths with no horizontal scroll, no overlapping text, and every section in the plan.

### 6. Pick and refine

Show the comparison and ask which variation to keep and what to take from the others. Apply copy and layout edits to the kept one. Record copy changes in `copy.md` as well.

### 7. Audit

If the Impeccable skill is installed, call the Skill tool with `impeccable` and the argument `audit <page>`, then again with `critique <page>`. Fix what they find, except where it conflicts with `DESIGN.md` or the user's choices; say which findings you left and why.

Without Impeccable, check: hierarchy (one clear headline per viewport, one primary button style), spacing from the `DESIGN.md` scale only, type sizes from the scale, contrast at 4.5:1 for body text, visible focus states, alt text, tap targets of 44 px, and the copy rules in research.md.

Check: findings fixed or explained, screenshots retaken at both widths.

### 8. Images, video and motion

Code draws the icons, shapes, type and UI. For photoreal pictures (a product, people, a place, a hero video), call the Skill tool with `gen-media`, passing the section, size, aspect ratio and the palette from `DESIGN.md`. Use real product photos as its input when the product is physical.

For a scroll story (the page changes as the visitor scrolls), read [references/scroll-story.md](references/scroll-story.md): storyboard it with the user first, then build it.

Check: every image has a size that fits its slot (no 4 MB hero), alt text, and a record in `assets/generated/media.jsonl` if generated.

### 9. Deliver

Final screenshots at 1440 px and 390 px, the list of placeholders still on the page (missing proof, temporary images), and where the files are. If the user will make more pages like this, offer to write down what worked (the section plan and the prompts) in `landing/notes.md` for the next run.

## Rules

- Only real proof: no invented customers, numbers, quotes or awards.
- One primary action, repeated; no competing CTAs.
- Never copy a reference page's copy, images, logo or brand. References give structure; the brand gives the look.
- Never fetch Lapa Ninja with curl or a fetch tool (it blocks them); use the browser.
- Respect `prefers-reduced-motion` for every animation.
