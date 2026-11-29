---
name: design-system
description: Build a brand's DESIGN.md (colors, fonts, logo, components, voice) from its own site or from Refero design systems mixed together, with distinctive Fontshare fonts, a preview page to approve, and a lint pass. Run it once per brand; landing-page, social-images and product-demo read its output.
argument-hint: "[brand site URL, or a short description of the business]"
disable-model-invocation: true
---

# Design system

The design system decides whether later designs look like this brand or like every other AI design. Here it is one file, `DESIGN.md`, in the open [DESIGN.md format](references/design-md.md): colors, type, spacing, shapes, components, motion, voice, and rules, with the brand's files beside it. Spend the effort once; every later design job reuses it.

Output, in the chosen folder:

- `DESIGN.md`: tokens in the front matter, prose and rules in ten fixed sections.
- `brand/`: logo files, `fonts.css` when fonts are embedded, and `preview.html`, a page that shows the system.

## Prerequisites

- Node 18 or newer, for `scripts/fontshare.mjs` (`<skill>` below is the folder holding this file) and the `npx` linter.
- A browser tool driving the user's own browser (Claude in Chrome in Claude Code; the user may be signed in on Chrome or Brave). Needed for Refero and for reading a live site. When the user says to use Brave, call the Skill tool with `brave-browser` first. Without one, the user pastes Refero exports or screenshots (see [sources.md](references/sources.md)); everything else still works.
- Optional: the Refero MCP (paid Refero plan), used instead of the browser when its `refero_search_styles` tool is present.
- Optional: the Impeccable plugin (`/plugin marketplace add pbakaus/impeccable`). Step 7 uses it for a critique; without it, run the checklist in step 7 yourself.

## Steps

Keep this checklist in your progress notes and tick each step only when its check passes.

### 1. Find the folder and what exists

Default folder: the current project root. If there is no project (the home folder, a scratch folder), ask where the brand should live; a folder per brand such as `~/brands/<slug>/` lets several projects share it.

If a `DESIGN.md` exists there, show it and ask: refresh it, replace it, or merge new parts into it. Never overwrite it silently.

### 2. Brief

Ask in one message, with a suggested answer for each so the user can just confirm:

- What the business sells, to whom, and the one action a visitor should take.
- Three to five mood words, and one or two looks it must not have.
- Existing brand: site URL, logo file, colors or fonts that must stay.
- Where it will be used first (landing page, social images, product demo, app UI).

If the argument was a URL, read the site first and fill in the suggested answers from it.

### 3. Gather sources

Read [references/sources.md](references/sources.md).

- **Path A**, the brand exists: extract its tokens, logo and voice from the code or the live site.
- **Path B**, no brand yet or the user wants a new look: shortlist 5 or so Refero styles close to the niche and the mood words, show them, and ask which parts to take from which. Mix them by the rules in sources.md.

A brand that exists but wants an upgrade does both: extract first, then use Refero for the parts being changed.

Check: the user has confirmed which source each part comes from.

### 4. Fonts

Read [references/fonts.md](references/fonts.md). Shortlist from Fontshare with the script, show a specimen with the brand's own headline and paragraph, and let the user pick. No default AI font as a visible face unless the brand already uses it.

Check: a display face and a text face are chosen, with the weights the type scale needs, and the loading method is decided (`css` links, or `embed` into `brand/fonts.css` for pages that may not load outside fonts).

### 5. Write DESIGN.md

Follow [references/design-md.md](references/design-md.md): front matter tokens first, then the ten sections in order, omitting any that have nothing true to say. Fill Voice & Content Strategy from the brand's own copy (path A) or from how the top competitors write (path B: read three to five competitor home pages and note how they state the offer, their headline pattern, and how they show proof).

Then lint:

```bash
npx -y @google/design.md@0.4.0 lint DESIGN.md
```

Check: zero errors and zero contrast warnings; any other warning is fixed or explained in the file.

### 6. Preview page

Write `brand/preview.html`, one self-contained page that uses only the tokens in `DESIGN.md`:

- color swatches with token name, hex and role;
- the type scale, each role set in its real face with the brand's real words;
- every component in the front matter, with hover and focus states;
- one sample section composed from the system (a hero with headline, one line of support, the primary button), at desktop and phone width.

Open it with a `file://` URL (do not start a server), look at it in the browser tool at 1440 px and 390 px wide, and fix what is off before showing the user. When the user is unsure between mixes, build two or three previews (`preview-a.html`, ...) and let them pick.

Check: the user approves the preview. Each change they ask for goes into `DESIGN.md` first, then the preview is rebuilt from it.

### 7. Critique

If the Impeccable skill is installed, call the Skill tool with `impeccable` and the argument `critique brand/preview.html`, and fix what it finds that fits the user's choices (the brief wins over its taste). Without it, check yourself: one clear primary action color, body text contrast at 4.5:1 or more, at most two type families plus an optional mono, a spacing scale that is actually used, and no element that would look the same on any other AI-made site.

### 8. Hand off

Tell the user where the files are and what reads them: `/landing-page` and `/social-images` and `/product-demo` look for `DESIGN.md` in the project root, or take its path. Suggest committing the folder if it is in a repository.

## Rules

- The user's brief and existing brand win over references and over any critic's taste.
- Never reproduce another brand: no copied name, logo, wordmark, product imagery, or a whole system taken from one source.
- Never fetch Refero pages with curl or a fetch tool; use its MCP or the user's browser.
- Values live once, in the front matter; prose names tokens and says where and why they are used.
- Do not invent tokens, components or rules the brand does not have or the user did not choose.
