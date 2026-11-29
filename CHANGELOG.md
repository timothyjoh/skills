# timothyjoh-skills

## 0.10.0

### Minor Changes

- [#10](https://github.com/timothyjoh/skills/pull/10) [`df2b00f`](https://github.com/timothyjoh/skills/commit/df2b00f6bdfd8117cb4b50ac64af0d4e64c57c1a) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `brave-browser`, a model-invoked development skill that sends browser work to Brave when the request names it ("do this in Brave", "test in Brave").

  - Loads Anthropic's `chrome-browser` skill, then selects the Brave browser connected to the Claude in Chrome extension by name.
  - When no connected browser is named Brave, checks the browser in use first, and asks you to click Connect in Brave only when that one is not Brave.
  - Confirms Brave with `navigator.brave.isBrave()` on the first page before acting.
  - Keeps the T3 Code built-in browser and desktop automation out of these tasks.

- [#9](https://github.com/timothyjoh/skills/pull/9) [`009fbd4`](https://github.com/timothyjoh/skills/commit/009fbd44cbaba57ce841799fddef5a8a0246c8cb) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Vendor `cook` by Leon Lin from [Leonxlnx/cook](https://github.com/Leonxlnx/cook) (MIT), a model-invoked media skill for visual builds that must match reference images or videos.

  - One intake with every question and a default, then long autonomous rounds: build, render stills at fixed shots, compare side by side, score with zero-context critics, fix the weakest part, log the round.
  - A numeric bar per dimension, calibrated against your own estimates, and a time floor for demos.
  - No final render before you approve the stills.
  - Vendored unmodified at commit `b23cac6`; `ORIGIN.md` records the source and license.

- [#10](https://github.com/timothyjoh/skills/pull/10) [`df2b00f`](https://github.com/timothyjoh/skills/commit/df2b00f6bdfd8117cb4b50ac64af0d4e64c57c1a) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add a design set based on Ben AI's video "Claude Design 2.0 is Unbelievably Good": a new `design` bucket and four user-invoked skills, plus `gen-media`.

  - `design-system`: build a brand's `DESIGN.md` (open DESIGN.md format, read by Impeccable) from its own site or from Refero design systems mixed together, with Fontshare fonts (bundled `fontshare.mjs`: list, CSS links, base64 embed), a preview page and a lint pass.
  - `landing-page`: Lapa Ninja section maps, 21st.dev sections and competitor copy patterns, plan and copy approved first, then two or three variations side by side, an Impeccable audit, and an optional storyboarded scroll story.
  - `social-images`: concepts first, then many variations drawn in code (bundled `social.mjs` renders HTML to exact-size PNGs with a local Chrome) or generated, a numbered picker page, and refinement rounds.
  - `product-demo`: app screens captured and rebuilt in HTML, or real product photos; storyboard before any render; `narrate` voiceover; HyperFrames or Remotion, picked per run.
  - `gen-media` (model-invoked): free local first (`moss-image`, `narrate`), then kie.ai, poyo.ai, fal.ai in that order; every file recorded in `media.jsonl`.

- [`98339be`](https://github.com/timothyjoh/skills/commit/98339bee1caccc7073509bed5b47c74b8a568973) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `explainer-video`, a model-invoked media skill: make a narrated, captioned explainer video drawn entirely in code with Remotion and three.js, in one or more of 21 styles, at any aspect ratio.

  - 21 style files: paper and print (cut-paper collage, paper shadowbox, construction paper, editorial collage, woodblock print, watercolour, retro-futurism), illustration and cartoon (painted anime, TV cartoon, quirky absurd, flat vector science, ink scroll, cartoon 3D), 3D and cinematic (toy brick, pixel diorama, neon megacity, raymarched sci-fi, holographic 3D, map desk), and motion graphics (mono motion graphics, data 3D). Looks adapted from AI Samson's Claude Video Prompt Library; styles that used an image model there are rebuilt to be drawn in code.
  - With no style named, the agent recommends two to four and asks you to pick one or more. Several picks render from one script, narration and shot list, plus a side-by-side MP4 and a local HTML page that plays them in sync.
  - A Remotion project template with a word-keyed timeline, captions that show digits while the voice says the words, canvas and shader helpers, and a film pass for three.js (bloom, depth of field, grade, grain, letterbox).
  - Local narration with Kokoro and word timings from whisper.cpp aligned to the script; music and effects synthesised in code from a small score file per style, mixed 20 dB under the voice.
  - After each finished render it offers to delete the project's `node_modules` (about 1.5 GB) and reinstalls it before the next change.

- [#10](https://github.com/timothyjoh/skills/pull/10) [`df2b00f`](https://github.com/timothyjoh/skills/commit/df2b00f6bdfd8117cb4b50ac64af0d4e64c57c1a) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `inworld-tts`, a model-invoked media skill for paid cloud text-to-speech through Inworld, moved into this repo from a local install and rebuilt for Realtime TTS-2.

  - Defaults to `inworld-tts-2`; `inworld-tts-2-flash` and the deprecated 1.5 models stay selectable with `--model`.
  - Reads the key from `INWORLD_API_KEY` and stops with the variable's name when it is missing; no key is stored in the skill.
  - The voice cache now holds all 411 Inworld system voices with tags, gender, age group, locale, categories and descriptions. `--list-voices` filters it offline by locale, gender, age, tag, use-case category (`--category`) or description words, and `--long` prints descriptions and categories; `--refresh-voices` rewrites it and prints the voices added and removed, and workspace voices are never cached.
  - `--preview` saves Inworld's free sample clip of a voice.
  - Text over 2,000 characters is split into chunks, the previous chunk is sent as context, and the steering instruction in force carries into each new chunk.
  - New options: `--delivery`, `--speed`, `--language`, `--reasoning`, `--format wav`.

- [`9c42ab2`](https://github.com/timothyjoh/skills/commit/9c42ab2336c58dd6d6b58b0f7b811e954ff635bf) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `moss-image`, a model-invoked media skill that makes images locally on an Apple Silicon Mac with MOSS-Image through [moss-image-mac](https://github.com/abhishekaryan23/moss-image-mac) by abhishekaryan23 (MIT), installed from vitaliyhan's fork at a pinned commit.

  - Six tools: text to image, text and objects placed in boxes, transparent cutouts, inpainting, restyling, and a backend check.
  - Uses the `moss-image` MCP tools when the session has them, otherwise a bundled script that calls the same tools with the same arguments and loads the models once per batch.
  - `check` reports the platform and install; `install` clones a pinned commit and runs its checksum-verified setup (about 10 GB), only after the user agrees.
  - The agent opens every image and checks spelling and unrequested text before it reports the result.

- [#10](https://github.com/timothyjoh/skills/pull/10) [`df2b00f`](https://github.com/timothyjoh/skills/commit/df2b00f6bdfd8117cb4b50ac64af0d4e64c57c1a) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `narrate`, a model-invoked media skill split out of `explainer-video`: a script in, a levelled voiceover WAV out, with word timings aligned by whisper.cpp, beats and caption pages. Local Kokoro voice; packages and models live once in `~/.cache/narrate`.

  `explainer-video` now narrates through it: `new-project.mjs` records the narrate script's path in the project and `tools/narrate.mjs` copies the results into the Remotion project. Projects no longer install Kokoro or whisper themselves (about 1 GB per project instead of 1.5 GB). The old `EXPLAINER_MODEL_DIR`, `EXPLAINER_WHISPER_DIR` and `EXPLAINER_WHISPER_MODEL` variables still work; the first narration after updating downloads the voice and whisper again into the new cache. Existing projects keep their own narration tool until `new-project.mjs` is re-run on them.

- [#10](https://github.com/timothyjoh/skills/pull/10) [`df2b00f`](https://github.com/timothyjoh/skills/commit/df2b00f6bdfd8117cb4b50ac64af0d4e64c57c1a) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `story-coach`, a model-invoked writing skill for pieces that have to make a reader care: a topic introduced to an executive team, a blog post or newsletter, a talk or a pitch.

  - Coach mode asks for the raw material first (the claim, the five-second moment of change, want and obstacle, scene, feeling, the small concrete example, the skeptic's objection) and returns a story spine and two or three opening lines.
  - Editor mode restates the claim and the change, runs ten ordered checks, and reports at most seven ranked fixes with the passage, the reason and a rewrite or a question.
  - Separate shapes for an executive reader (the story serves the ask, three lines of three words) and a blog reader (the story is the piece).
  - Never invents anecdotes, feelings, quotes or numbers; gaps become bracketed placeholders.
  - Techniques distilled from David Perell on the Sweat Equity podcast, with a test and a failure mode for each.

- [#8](https://github.com/timothyjoh/skills/pull/8) [`15c3743`](https://github.com/timothyjoh/skills/commit/15c37438d7edb388734db1b7ecf8fc3cfcd40295) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `threejs-3d-styles`, a model-invoked media skill: make a short 3D motion-graphic video in three.js, built entirely in code, in one of 37 ready-made styles from Futurepedia's 3D Style Atlas.

  - Each style ships its style card and complete reference animation; the agent keeps the look and rebuilds the story around your content.
  - The agent picks the best-fitting style from a table of what each one is good for, or uses the style you name.
  - A storyboard of key-frame stills comes first. The build is one self-contained HTML player with sound, plus an MP4 when Chromium and ffmpeg are available.
  - Voiceover mode times every visual to an SRT or word-level timestamps and ducks the effects under the narration.
  - The styles, reference sources and rendering kits are Futurepedia's work and are not covered by this repo's MIT license; see the skill's `ORIGIN.md`.

## 0.9.1

### Patch Changes

- [`6937b29`](https://github.com/timothyjoh/skills/commit/6937b29ad283413ae73e9cf71fe4c26c44f5596d) Thanks [@timothyjoh](https://github.com/timothyjoh)! - jira-writing and explain-pr now prefer the `twg` CLI for Jira reads and writes when it is installed, and fall back to the Atlassian MCP tools when it is not.

## 0.9.0

### Minor Changes

- [`302c035`](https://github.com/timothyjoh/skills/commit/302c0358d07d1d90cc80a5156656a534ff973e5f) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `narrate-doc`, a model-invoked media skill: turn Markdown, HTML (Notion exports included), Word or PDF into a narrated page.

  - Local Kokoro TTS reads the document and highlights each paragraph as it is read. The audio is one MP3 per section, so a long document can be heard before it finishes rendering.
  - Comments in the source (Notion inline comments, Word comments, PDF annotations, Markdown CriticMarkup) are placed under their text and read in other voices.
  - The listener pauses, adds comments, and exports them as Markdown. The page works from `file://`.
  - Follow mode keeps the paragraph being read centered. It stops when the listener scrolls the highlight out of view and resumes when the highlight is back in view. `--update-player` refreshes the player in pages already made.
  - Templates for the reading page and the player ship in `templates/`, for reuse in new reports.

- [`b4c8a69`](https://github.com/timothyjoh/skills/commit/b4c8a69fcecc8a5de30073cf505c131d2319f01a) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Rename `delegate-t3-agent` to `t3-handoff` and add `t3-report`.

  - t3-handoff works with T3 Code orchestration protocol 2 (0.0.46 and later) as well as protocol 1 (0.0.45 and earlier). It reads the protocol from the running server and uses the matching adapter.
  - Delegated sessions are named `👋 <task name>`. `--title` is required, and `rename` changes it later. Old sessions were named after the request key.
  - New `t3-report` skill for the delegated agent: short progress reports at agreed points, following the coordinator's `--brief`. Reports go as a `cat <<'T3_REPORT'` command, so they arrive from Claude and Codex children alike.
  - The coordinator follows progress with `watch --follow` (one line per report), with `wait` (returns on each new report), or, for a T3 parent, with posts into the parent conversation for each report.
  - `--effort` uses the option name each model advertises (`effort` for Claude, `reasoningEffort` for Codex). Before, Claude children got the Codex name.

- [`9226642`](https://github.com/timothyjoh/skills/commit/92266421ffcbaefa3528ebb9a48395c30ade4724) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `video-lineup`, a user-invoked media skill: build one video brief with several video skills at once and compare the results.

  - Builders: huashu-motion, take-one, explainroo, video-director, argo, a no-skill baseline, and an earshot sound pass on the baseline. Each run fetches every builder's latest commit from its GitHub repo and clones it into its own build folder, with its installs done up front.
  - `upstream` checks every builder before a lineup: eliminates archived or stale repos, scans prompts and code for injection and dangerous patterns, audits dependencies without running install scripts, and sends new commits to a fresh agent review recorded with `vet`. `init` builds only builders that passed.
  - Each build runs in its own T3 Code project and session through `t3-handoff`, unattended, with one shared set of rules and a run contract.
  - `scripts/lineup.mjs` checks the tools, sets up the lineup, registers projects, dispatches, follows progress, measures every output (spec, loudness, contact sheet, transcript, video-director's QA script) and writes a side-by-side page that works from `file://`.

### Patch Changes

- [`b4c8a69`](https://github.com/timothyjoh/skills/commit/b4c8a69fcecc8a5de30073cf505c131d2319f01a) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Use the ASD-STE100 skill in STE-flavored mode for explain-pr briefs and group summaries. Preserve quoted requirements, code references and uncertainty.

- [`b4c8a69`](https://github.com/timothyjoh/skills/commit/b4c8a69fcecc8a5de30073cf505c131d2319f01a) Thanks [@timothyjoh](https://github.com/timothyjoh)! - t3-handoff (formerly delegate-t3-agent): issue a short-lived T3 credential automatically when `T3_DELEGATE_TOKEN` is unset. The helper finds the T3 CLI through `T3_BIN`, `PATH`, or the running T3 server's own binary, so agents no longer stop on a missing token.

- [`b4c8a69`](https://github.com/timothyjoh/skills/commit/b4c8a69fcecc8a5de30073cf505c131d2319f01a) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add a compact Verification and rollout section to explain-pr briefs. Separate code-reference checks from runtime evidence, record test provenance and unexecuted checks, and describe affected users and rollback consequences.

- [`b4c8a69`](https://github.com/timothyjoh/skills/commit/b4c8a69fcecc8a5de30073cf505c131d2319f01a) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Improve skill prerequisites, progress tracking, and repair-and-recheck instructions. Keep writing choices flexible while preserving facts, schemas, and source coverage. Add direct-reference and long-page contents validation to both knowledge generators, with regression tests. Document model evaluation cases and preserve the vendored ASD-STE100 source.

  Set the intended evaluation targets to Claude Haiku, Sonnet, Opus, and Codex, separately from verified model results.

## 0.8.0

### Minor Changes

- [`e014501`](https://github.com/timothyjoh/skills/commit/e0145012fce2b464cef8c7db67f398aecc9eb5b6) Thanks [@timothyjoh](https://github.com/timothyjoh)! - delegate-t3-agent: start new T3 sessions in `auto` mode by default, and accept all four T3 runtime modes (`auto`, `auto-accept-edits`, `approval-required`, `full-access`). Saved request keys keep the mode they were launched with.

- [`117b6f5`](https://github.com/timothyjoh/skills/commit/117b6f5b313cfe15a0e838d8c27ee286cb61a6b9) Thanks [@timothyjoh](https://github.com/timothyjoh)! - explain-pr: new development skill. It explains a PR or commit range as a staff-engineer brief, rendered as an HTML page or a GitHub PR comment. Every code link, peek and call-stack frame is checked against the pinned commits. Briefs go under `$EXPLAIN_PR_DIR` (default `~/reviews`).

### Patch Changes

- [`ade4fca`](https://github.com/timothyjoh/skills/commit/ade4fcaa5ab1f1df5929d3e480029560805e8687) Thanks [@timothyjoh](https://github.com/timothyjoh)! - delegate-t3-agent: end every handoff prompt with a run contract (Done when / Stop and ask only if / Report with), because Codex children do not load the caller's CLAUDE.md. The Jira handoff template uses the same contract.

## 0.7.0

### Minor Changes

- [`4020b5c`](https://github.com/timothyjoh/skills/commit/4020b5c802b3e5732aa1463b01ee5c338b082612) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add delegate-t3-agent with bundled helpers and tests for T3 Code project discovery, task dispatch, replies and parent callbacks. Use each installation's project and model defaults, accept credentials through the environment, and keep delegation state outside the installed skill folder.

## 0.6.0

### Minor Changes

- [`f62fb2a`](https://github.com/timothyjoh/skills/commit/f62fb2aae5e22c0c1e9dbef9dbc9c26839b64f66) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `jira-writing` to the writing bucket: draft or rewrite a Jira card body for a bug, story or task under a per-section word budget, with one `show-me` visual, an `asd-ste100` sentence pass, a typed Contract block when a shape crosses a boundary, and a cross-check that every desired behaviour has an acceptance criteria line.

## 0.5.0

### Minor Changes

- [`ea0cd68`](https://github.com/timothyjoh/skills/commit/ea0cd68bd14031558b391ba75664153158d3a54e) Thanks [@timothyjoh](https://github.com/timothyjoh)! - `channel-to-skill` and `playlist-to-skill` name the generated skill for what the source is centered on: `expert-<person>` when one person's teaching is the point (`expert-cole-medin`), `topic-kb-<topic>` when a subject is (`topic-kb-sales-negotiation`). The channel triage agent proposes the name and the run's one question states it; the playlist enumerator prints creators with counts and gains `--slug` to stamp the chosen name. Existing skills keep their names; fold-in never renames.

## 0.4.0

### Minor Changes

- [`f155e59`](https://github.com/timothyjoh/skills/commit/f155e599688f98e07e23a2408818069181143610) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `playlist-to-skill` to turn a complete YouTube playlist into a concept-based agent skill. Include every entry automatically without triage or subset selection, preserve creator attribution and unavailable-source accounting, and support resumable fetching and additive fold-in.

- [`2de0e04`](https://github.com/timothyjoh/skills/commit/2de0e0416a112639e412672ed1243f788115bdab) Thanks [@timothyjoh](https://github.com/timothyjoh)! - `channel-to-skill` enumerates the `/shorts` tab alongside `/videos`. Every catalog and scope entry carries `kind: video | short`; the triage proposes mixes of long-form and Shorts rather than long-form cuts alone, weighted by what the channel is (a clip channel's Shorts are its densest material). The enumerator no longer drops anything by duration unless `--min-duration` is passed, samples the top Shorts by views for dates and durations (`--full-shorts`, default 100), and reports both kinds separately. The workflow batches extraction by transcript words instead of video count (`batchWords`, default 40k; `batchMax`, default 40), tells the extractor a Short yields one concept and is never padded, folds Shorts into the concept they restate and counts them per concept as a signal of what is central, and labels Shorts in concept sources and `sources.md`.

### Patch Changes

- [`183c105`](https://github.com/timothyjoh/skills/commit/183c1056161dd8c526207768c3c662d191944f0d) Thanks [@timothyjoh](https://github.com/timothyjoh)! - `playlist-to-skill` gains `pts_add.js` for folding specific videos into an existing skill without editing the YouTube playlist (useful when the playlist belongs to someone else). Each video is appended to `scope.json` with `source: "manual"` and survives later re-enumerations; `sources.md` lists them in a "Manual additions" table. The skill also reuses an existing scope for the same playlist ID even after its directory was renamed.

## 0.3.3

### Patch Changes

- [`5f8b5fb`](https://github.com/timothyjoh/skills/commit/5f8b5fb3a3067d8e67d6fd9ba7a679c6e432e98c) Thanks [@timothyjoh](https://github.com/timothyjoh)! - `channel-to-skill` gains `--dry-run`: enumerate, triage, and write `scope.json`, then print the estimate and the workflow call without fetching or generating anything.

## 0.3.2

### Patch Changes

- [`e9ab88c`](https://github.com/timothyjoh/skills/commit/e9ab88c43a1db28049578c562e462df5ead149b5) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Credit `show-me` to its author (Dex Horthy, HumanLayer) in frontmatter, README and docs, and adopt `metadata.origin` as the convention for skills written by others.

## 0.3.1

### Patch Changes

- [`6517071`](https://github.com/timothyjoh/skills/commit/65170711f871fc8c97307054ffc1becb39291e4c) Thanks [@timothyjoh](https://github.com/timothyjoh)! - `tts-voice` keeps the model's warnings and progress bar out of stderr unless synthesis fails, and is verified to work with no reference WAVs present (`--voice default`).

## 0.3.0

### Minor Changes

- [`5ae1b8a`](https://github.com/timothyjoh/skills/commit/5ae1b8a8fdf211f97a83c21c8b657af479c2f318) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add the `media` bucket (`storytime`, `browser-tour`, `tts-voice`) and vendor `asd-ste100` into `writing` as the rule set `wat` depends on. `tts-voice` is local Chatterbox TTS with data-driven voices (any WAV in `CHATTERBOX_VOICES_DIR`); `storytime` and `browser-tour` use it as their only engine, resolved relative to the skill folder.

## 0.2.0

### Minor Changes

- [`c664183`](https://github.com/timothyjoh/skills/commit/c664183ad8992663194d65b1bf2c91adc101a20c) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add the `writing` bucket with two model-invoked skills: `show-me` (explain the current topic with the smallest picture that makes the point) and `wat` (re-explain the last answer with one picture and plain words).

- [`f0d35b3`](https://github.com/timothyjoh/skills/commit/f0d35b33b43c46ac2f2d3cc673c7453d735f8034) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Initial release: `channel-to-skill`, which turns a YouTube channel into an agent skill (SKILL.md, concept pages, glossary, patterns, cheatsheet) after a triage step that picks which videos are worth the tokens.
