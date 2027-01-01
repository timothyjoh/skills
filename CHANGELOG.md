# timothyjoh-skills

## 0.10.0

### Minor Changes

- [`0a1f1b7`](https://github.com/timothyjoh/skills/commit/0a1f1b7664ec5faa5d163782ea83fd9e48ecca09) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Eight video skills by other authors, vendored with credit and tested on our own films.

  - `cinetic-studio` (Leon Lin, MIT): launch films, kinetic type and visual stories around one idea carried by the movement.
  - `motionmaxxing` (Tejas Makwana, Apache-2.0): motion graphics that do not look made by AI, with checks on the finished film.
  - `video-explainer` and `video-short` (Peter Yang, MIT): a one-minute explainer from a topic, and a vertical Short from a recording of a person talking.
  - `rea-video` (JuneYaooo, Apache-2.0): takes a video apart shot by shot and turns it into a plan or draft text-to-video prompts. Needs its own command-line tool.
  - `ui-perspective-shots` (Pritam Paul, MIT): a web app's real interface filmed from an angle, as a video and stills.
  - `app-3d-video` and `motion-video` (Huy Pham, MIT): a 3D iPhone promo with a mascot, and the Swift motion-graphics engine under it. Macs only.

- [`497e130`](https://github.com/timothyjoh/skills/commit/497e130ac9a3d446a80c4ff67b19270380836042) Thanks [@timothyjoh](https://github.com/timothyjoh)! - New `bloodshot` skill, and Bloodshot as a fourth render engine in `explainer-video`.

  - `bloodshot`: make films with [Bloodshot](https://github.com/anomalyco/bloodshot) by Anomaly (MIT), a path-traced motion graphics engine where a film is a program. One tool (`film.mjs`) installs the engine at a pinned commit, starts a film outside the engine's tree, levels recordings, builds, lints, takes stills, renders and runs the flash, motion and sound checks. Four looks are ready: Ink and Toon, Painted, Tabletop miniature and Mono motion graphics. `letters.mjs` turns a font into solid 3D letters and `captions.mjs` sets word-synced captions. Apple silicon Macs only.
  - `explainer-video`: 26 styles. New: `tabletop-miniature`, which renders in Bloodshot, and `ink-toon` and `painted`, which render in Remotion. Those two also have ready Bloodshot looks for when you ask for that engine. `mono-motion-graphics` now renders in Bloodshot on an Apple silicon Mac, about four times faster than in Remotion, and stays in Remotion on other machines. New: `references/bloodshot.md` and `scripts/bloodshot-media.mjs`, which puts the narration, captions and synthesised track into a Bloodshot film.

- [#10](https://github.com/timothyjoh/skills/pull/10) [`df2b00f`](https://github.com/timothyjoh/skills/commit/df2b00f6bdfd8117cb4b50ac64af0d4e64c57c1a) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `brave-browser`, a model-invoked development skill that sends browser work to Brave when the request names it ("do this in Brave", "test in Brave").

  - Loads Anthropic's `chrome-browser` skill, then selects the Brave browser connected to the Claude in Chrome extension by name.
  - When no connected browser is named Brave, checks the browser in use first, and asks you to click Connect in Brave only when that one is not Brave.
  - Confirms Brave with `navigator.brave.isBrave()` on the first page before acting.
  - Keeps the T3 Code built-in browser and desktop automation out of these tasks.

- [`b25ceb7`](https://github.com/timothyjoh/skills/commit/b25ceb781ea9a3ab7b0147cb80d5355840a84d29) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `cake-problem`, a model-invoked writing skill that turns a problem into one HTML page that reveals the way to the answer a step at a time.

  - "I have an answer" opens gotchas one at a time, to check the reader's answer; "I need a hint" opens the next breakdown card. Each deck keeps its place.
  - Forks let the reader pick an approach, follow it to a dead end and back up; dead-end cards collapse into rows the reader can reopen.
  - `scripts/build.mjs` (Node, no packages) checks `problem.md` and writes one self-contained page that opens from a file.
  - Ships a worked example with a check script that proves every claim on the page.

- [`e98acb8`](https://github.com/timothyjoh/skills/commit/e98acb8b7bfe593a51635b86346f6c1b1aaac6a7) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `casting`, a model-invoked media skill that casts a screenplay's characters before art or audio is made.

  - Draws five photoreal actor options per main character as turnaround sheets (front, side, back and close-ups) with `moss-image`, each labelled with a first name.
  - Records three Inworld voice options per speaking character, narrator included, reading one of the character's own lines, each labelled with a letter.
  - Shows all options on one picker page that writes the pick sentence for chat ("For Rosa, I pick image Darlene and voice B").
  - Keeps every option, with its prompt, seed, voice and model, in `casting/casting-options.json`. Re-casting adds a round and never overwrites one, and `voice-kit` reads the chosen voice from it.

- [`e98acb8`](https://github.com/timothyjoh/skills/commit/e98acb8b7bfe593a51635b86346f6c1b1aaac6a7) Thanks [@timothyjoh](https://github.com/timothyjoh)! - `character-sheet` works from a `screenplay` story folder: it takes the cast, facts and outfits from `story.json`, starts each character from the actor chosen in `casting` (identity block, seed and the casting sheet as the default turnaround), makes one turnaround sheet per outfit, and makes a new master for an outfit that changes the head.

- [`4efd65c`](https://github.com/timothyjoh/skills/commit/4efd65c21e21dba1846ad7a0afafc5aef9428011) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `character-sheet`, a model-invoked media skill that turns the characters in a story into consistent character sheets with the local `moss-image` skill. The method is adapted from AI Samson's 360 character reference guide (delightfuldesignstudio.com), written for GPT Image and Seedance.

  - Writes one character file per character: story facts with quotes, invented facts marked, 3 to 5 locked details, one identity paragraph copied word for word into every prompt, outfits and a seed.
  - Makes a master portrait (best of three seeds), a turnaround sheet, an optional labelled sheet, an expression sheet, outfit variants by inpainting the master, and scene images, including two characters in one scene.
  - Saves every kept call to `prompts.json` in the `moss-image` batch format, so the set rebuilds byte for byte.
  - Rules come from tests on MOSS: write "own left" or "own right" (a bare side word is read from the viewer's side), lock bold details, and describe expressions by what the face does.

- [`47a0719`](https://github.com/timothyjoh/skills/commit/47a071951a7d070a2a90718243f2ad1b8c6cacfc) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Short lines in Chatterbox. Said alone, lines of four words or fewer came out garbled in a test ("Hey!" as "Go on holiday!"; one-word lines heard right in 35 of 96 takes). tts-voice now says each one at the end of a carrier sentence and cuts it out at the longest pause (173 of 176 clean), with `--short auto|carrier|raw` and a per-job `short` key. storytime sends a short line with no clean cut to the character's cast Inworld voice, with the kit's steering for that emotion and Inworld's padding trimmed; `--short inworld` sends every short line there. `--verify` pads clips with silence before whisper and also flags lines with two or more extra words. voice-kit and inworld-tts say how their kits and voices serve short lines.

- [`c01b468`](https://github.com/timothyjoh/skills/commit/c01b4685ac8e21707feb6a8a322d18fbcbb2a180) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `check-usage`, a model-invoked development skill that reports how much of your Claude, ChatGPT and Gemini plans you have used and have left, when each limit resets, and when each plan renews.

  - Reads `claude.ai/settings/usage` and `/settings/billing`, `chatgpt.com/settings/usage` and `/settings/billing`, `gemini.google.com/usage`, Google One and Google Play subscriptions, in the user's own signed-in browser (Ardia, Claude in Chrome or similar).
  - Read-only: never types credentials and never clicks reset, buy, upgrade or cancel.
  - Takes only plan name, price and renewal date from billing pages, which also show cards and addresses.
  - Reports one table with every meter as percent used and relative resets turned into dates.

- [#9](https://github.com/timothyjoh/skills/pull/9) [`009fbd4`](https://github.com/timothyjoh/skills/commit/009fbd44cbaba57ce841799fddef5a8a0246c8cb) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Vendor `cook` by Leon Lin from [Leonxlnx/cook](https://github.com/Leonxlnx/cook) (MIT), a model-invoked media skill for visual builds that must match reference images or videos.

  - One intake with every question and a default, then long autonomous rounds: build, render stills at fixed shots, compare side by side, score with zero-context critics, fix the weakest part, log the round.
  - A numeric bar per dimension, calibrated against your own estimates, and a time floor for demos.
  - No final render before you approve the stills.
  - Vendored unmodified at commit `b23cac6`; `ORIGIN.md` records the source and license.

- [`ddac072`](https://github.com/timothyjoh/skills/commit/ddac0722a69883daaa3117a4f0ddbeced6979f29) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `cut-review` (review a cut of a film made with `film-bible` and `shot-prompts`: frames and contact sheets with timecodes, detected cuts mapped to shots, and a word-timed whisper.cpp transcript checked against the script; the agent checks faces against the reference sheets and frames against the world rules without generating anything, keeps four timecoded notes and one most important fix, and writes the one-prompt fix list and a version log with a lesson per cut).

- [`47a0719`](https://github.com/timothyjoh/skills/commit/47a071951a7d070a2a90718243f2ad1b8c6cacfc) Thanks [@timothyjoh](https://github.com/timothyjoh)! - New skill decepticon: lightweight operator guide for planning, configuring, and running authorized security tests with BitterSecurity/Decepticon (prerequisites, authorization and LLM data-flow gates, mode and workflow selection, CLI and MCP commands, and workspace layout).

- [#10](https://github.com/timothyjoh/skills/pull/10) [`df2b00f`](https://github.com/timothyjoh/skills/commit/df2b00f6bdfd8117cb4b50ac64af0d4e64c57c1a) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add a design set based on Ben AI's video "Claude Design 2.0 is Unbelievably Good": a new `design` bucket and four user-invoked skills, plus `gen-media`.

  - `design-system`: build a brand's `DESIGN.md` (open DESIGN.md format, read by Impeccable) from its own site or from Refero design systems mixed together, with Fontshare fonts (bundled `fontshare.mjs`: list, CSS links, base64 embed), a preview page and a lint pass.
  - `landing-page`: Lapa Ninja section maps, 21st.dev sections and competitor copy patterns, plan and copy approved first, then two or three variations side by side, an Impeccable audit, and an optional storyboarded scroll story.
  - `social-images`: concepts first, then many variations drawn in code (bundled `social.mjs` renders HTML to exact-size PNGs with a local Chrome) or generated, a numbered picker page, and refinement rounds.
  - `product-demo`: app screens captured and rebuilt in HTML, or real product photos; storyboard before any render; `narrate` voiceover; HyperFrames or Remotion, picked per run.
  - `gen-media` (model-invoked): free local first (`moss-image`, `narrate`), then kie.ai, poyo.ai, fal.ai in that order; every file recorded in `media.jsonl`.

- [`5c9c846`](https://github.com/timothyjoh/skills/commit/5c9c84699acfd2731771495aefadbb5c907d91f3) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `documentary-story`, a model-invoked writing skill that researches, structures and writes a factual film of about 8 to 40 minutes and leaves the production to other skills.

  - Finds an event inside a subject, plans promise, chapters, reveals and people in tables, then writes words, picture, sound and facts of each scene together.
  - `scripts/check-story.mjs` checks the plan and the finished script (facts, times, word rate, picture marks, people without an ending), counts times anew after a cut, writes the texts for fresh readers, and exports one `narrate` script for each chapter.
  - Its methods come from a study of 30 films by five documentary channels, each credited with a link to the moment.
  - `viral-storytelling` gets five truth rules from the same study: spoken doubt, no false statement by the narrator, pictures checked as facts, made pictures that look different from real ones, and a title that a beat pays off.

- [`dc2df15`](https://github.com/timothyjoh/skills/commit/dc2df15e95d0c9011c4239e75c3074f53975696a) Thanks [@timothyjoh](https://github.com/timothyjoh)! - `explainer-video`: new `dusk-poster` style, which makes 29 styles. A dark sunset poster in flat inks: a huge ringed sun, something enormous in shadow, one tiny figure in a bright coat, and a palette that flips from orange to teal on the turn of the story. `new-scene.mjs --look dusk-poster` starts a working film for any narration. It comes with a jointed person (`figure.js`) whose planted feet do not slide, who climbs stairs without a boot going through a step, and whose coat follows the legs. A finished film, The Old Light, is included as an example. The look is drawn from a YouTube Short by Domios.

- [`465346c`](https://github.com/timothyjoh/skills/commit/465346c8633e5eee21c4e597442ddcb619d65917) Thanks [@timothyjoh](https://github.com/timothyjoh)! - `explainer-video`: new `flat-type-3d` style, flat type in 3D space, which makes 28 styles. The spoken words are flat poster lettering in black, white and yellow that swings, folds, rolls and flies through depth, and faces the viewer while it is read. It is now the style for "kinetic typography" when no other look is named; `type-3d` stays for solid letters. A new kit and `scripts/flat-type-3d.mjs` build it with three.js in HyperFrames (about 20 seconds for a minute of film). The kit has doors, corners, drums, dives and bursts, a camera that frames words on any wall, and a starter that sets any script. `audit` checks that every spoken word is on screen, facing the viewer, large enough, in strong contrast and not covered.

- [`4ac739d`](https://github.com/timothyjoh/skills/commit/4ac739d930b03cd3d195a1c6017bf37a43d9fc8f) Thanks [@timothyjoh](https://github.com/timothyjoh)! - explainer-video: each style now has one render engine, and the agent uses it unless you name another. HyperFrames renders `flat-vector-science` and the new `newsroom-chart` style, fframes renders `woodblock-print` and `raymarched-sci-fi`, and Remotion renders the other 19. Synthesised music and the side-by-side comparison now work with all three engines. New: `references/hyperframes.md`, `scripts/new-hyperframes.mjs` and `tools/compare.mjs`.

- [`ce6bb1d`](https://github.com/timothyjoh/skills/commit/ce6bb1d0eaea923e70cd526e958067a256210439) Thanks [@timothyjoh](https://github.com/timothyjoh)! - explainer-video: add the `spot-colour` style, a flat night storybook in black, charcoal and white with one spot colour (orange by default, any colour on request), a small mascot, full-frame colour floods, highlighted quote cards, chat screens and mid-frame captions. `new-project.mjs` now creates the `scores/` folder, so `synth.mjs` no longer fails on a fresh project.

- [`3b0d60e`](https://github.com/timothyjoh/skills/commit/3b0d60ea1722d14254479a3a8f90c7429a0a5002) Thanks [@timothyjoh](https://github.com/timothyjoh)! - `explainer-video`: new `type-3d` style, 3D kinetic typography, which makes 27 styles. The spoken words are solid letters that land on a bright floor and act out what they say. A new kit and `scripts/type-3d.mjs` build it from one film file: three.js in HyperFrames by default (about 45 seconds for a minute of film), or Bloodshot from the same file for a richer picture (about 18 minutes). The kit has 17 ready moves, steps, balls and prints, a camera that frames words for wide, tall and square films, and a starter that stages any script. `audit` checks that every spoken word is on screen, readable and not hidden, and `flash` checks the finished film for unsafe flashing.

- [`98339be`](https://github.com/timothyjoh/skills/commit/98339bee1caccc7073509bed5b47c74b8a568973) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `explainer-video`, a model-invoked media skill: make a narrated, captioned explainer video drawn entirely in code with Remotion and three.js, in one or more of 21 styles, at any aspect ratio.

  - 21 style files: paper and print (cut-paper collage, paper shadowbox, construction paper, editorial collage, woodblock print, watercolour, retro-futurism), illustration and cartoon (painted anime, TV cartoon, quirky absurd, flat vector science, ink scroll, cartoon 3D), 3D and cinematic (toy brick, pixel diorama, neon megacity, raymarched sci-fi, holographic 3D, map desk), and motion graphics (mono motion graphics, data 3D). Looks adapted from AI Samson's Claude Video Prompt Library; styles that used an image model there are rebuilt to be drawn in code.
  - With no style named, the agent recommends two to four and asks you to pick one or more. Several picks render from one script, narration and shot list, plus a side-by-side MP4 and a local HTML page that plays them in sync.
  - A Remotion project template with a word-keyed timeline, captions that show digits while the voice says the words, canvas and shader helpers, and a film pass for three.js (bloom, depth of field, grade, grain, letterbox).
  - Local narration with Kokoro and word timings from whisper.cpp aligned to the script; music and effects synthesised in code from a small score file per style, mixed 20 dB under the voice.
  - After each finished render it offers to delete the project's `node_modules` (about 1.5 GB) and reinstalls it before the next change.

- [`060d1b2`](https://github.com/timothyjoh/skills/commit/060d1b2819982d2bc7a8a6cc271c5a9ff0a756a9) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `fast-talk-deck`, a model-invoked design skill for fast talks: one idea per slide, about eight slides a minute.

  - Builds one reveal.js HTML file from a script with one line per slide: WORD, LINE, HAND, TERM, QUOTE, STAT, MODEL, SPLIT, SECTION, KANJI, EN, MAP, MONTAGE, FINAL, and BUILD diagrams (chain, ring, hub, kanban, kanji row) that grow one piece per slide.
  - A fixed look: black, white and warm paper, one red accent, Noto Sans 800/900 with tight tracking, Caveat handwritten notes.
  - `assets/theme.css` applies the same look to pages that are not decks; `references/style.md` gives the tokens for other formats.
  - `bundle.py` embeds montage images so the deck is one file to send.

- [`23609a4`](https://github.com/timothyjoh/skills/commit/23609a4f40ac16e7ae05f7801bceaa007a978e42) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Vendor `fframes-video` by Dmitriy Kovalenko from [dmtrKovalenko/fframes](https://github.com/dmtrKovalenko/fframes) (MIT), a model-invoked media skill that builds programmatic videos in Rust with fframes, and add fframes as a second engine in `explainer-video`.

  - `fframes-video`: plan the motion first, scaffold a crate with `cargo fframes new`, review the cut in a live preview window with frame comments, check frames, contact sheets and loudness from the command line, render an MP4. Vendored unmodified at commit `71b9259`; `ORIGIN.md` records the source and license.
  - `explainer-video`: ask for an explainer "with fframes" to build it in Rust. The script, shot list, styles and narration stay the same; one fframes crate per style; `references/fframes.md` says what changes from scaffold to render. Remotion stays the default.
  - `explainer-video/scripts/fframes-media.mjs` puts a narrate run's voice and word-timed captions into an fframes project in fframes's caption format.

- [`9659495`](https://github.com/timothyjoh/skills/commit/965949543ecc3d796dfeb02d901da062b225940d) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `film-bible` (develop a short AI film idea into characters with a want, a fear and a contradiction, six world rules with a hex palette, a story spine and storyboard beats, and production engines; builds the world text, constants, a playbook, a treatment for `screenplay` and characters for `character-sheet`). Method adapted from AI Samson's Model Wife prompt pack, which is kept verbatim in `skills/media/filmmaker-library/`.

- [`a0f0331`](https://github.com/timothyjoh/skills/commit/a0f03317ae08a59703ddf708af2845881273a810) Thanks [@timothyjoh](https://github.com/timothyjoh)! - `gen-media` runs still images on a ComfyUI server with tested workflows for MOSS-Image, Z-Image Turbo, MOSS-Image edit (from a reference image) and a manga and anime model, through a new runner script (`scripts/comfyui-run.mjs`) that fills titled nodes, waits, saves and logs to `media.jsonl`. A README gives each workflow's model files, settings, timings and test results. `shot-prompts` and `film-bible` now send start frames and sheets through it.

- [`577f801`](https://github.com/timothyjoh/skills/commit/577f80191da11a7799570d038049cc937f5a1c92) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `happywan`, a model-invoked media skill for paid video generation with the HappyWan models on the Venice API.

  - One script takes a prompt, first and last frames, reference images, videos and audio, or a clip to edit or extend, and picks the matching model.
  - Every job is quoted for free first; a quote over $2 is not queued without `--max-cost`.
  - The queue ID is saved beside the output, so an interrupted job is resumed instead of paid for twice.
  - Reads the key from `VENICE_API_KEY` and stops with the variable's name when it is missing. On Windows it also finds a key saved after the agent app started.
  - `gen-media` hands over to it when the user names HappyWan or Venice for a video.

- [`8c8fe1a`](https://github.com/timothyjoh/skills/commit/8c8fe1a7fe91f68039075f2c8aa60022ffb11b05) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `illusion-of-novelty`, a model-invoked writing skill for short video scripts and hooks, from Kallaway's Illusion of Novelty framework.

  - Gut Check scores a script or hook on five components out of 10, runs a pass or fail illusion-integrity check, and rewrites only the weak lines beside the originals.
  - Co-Writer turns a topic into a script through the framework questions and scores its own draft before handing it over.
  - Pattern Analyst compares winning and losing videos from the creator's own transcripts and view counts and returns rules for the next batch.
  - Honesty rules added on top of the framework: the novelty is in the framing, never in the facts; no invented studies, dates, statistics or testimonials; no fake urgency.

- [`dde90f7`](https://github.com/timothyjoh/skills/commit/dde90f7962e460aa150059c0ffb800aed68da221) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add a shared voice library for Chatterbox references, from any source. `tts-voice` catalogs `~/.config/voice-kit/<source>/<voice>/<emotion>.wav` (or `VOICE_LIBRARY`), each voice with a `voice.json` card (language, gender, tags, description, origin), through `scripts/voice_library.py` (`list` with filters, `path`, `add` to import a recording or another engine's output). `--voice NAME --emotion E` clones from the library; flat `_supercuts` WAVs in `~/wrk/tts-voice-samples` keep working. `inworld-tts` fills the library's `inworld/` folder on first use: `--reference VOICE --emotion a,b` prints each file's path and makes it at Inworld only when missing or when its recipe changed, with the card filled from the voice catalog. The skill now documents the cheaper route for long English voiceovers: Inworld references once, Chatterbox renders every line. `voice-kit` takes its references from the library and copies them into the story, so a voice and mood any earlier story used costs nothing, and a recast character gets new references without `--force`.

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

- [`93d7563`](https://github.com/timothyjoh/skills/commit/93d7563a7db1cb358f3dc70024bf12375f0f2357) Thanks [@timothyjoh](https://github.com/timothyjoh)! - narrate-doc: speech now comes from the shared voice library, cloned locally by Chatterbox through `tts-voice`, the same way `storytime` voices a story. Kokoro is gone.

  - `--voice` and `--voices` take library voices, `SOURCE/VOICE[:EMOTION]` (default narrator `inworld/Rosalind`); commenters get distinct library voices from a fixed pool.
  - A voice or mood the library lacks shows as `MISSING` in the extract report and stops the render, with a pointer to `voice-kit`.
  - Paragraphs are cut into whole-sentence chunks of up to 250 characters and rendered in one `tts-voice --batch` call; clips are seeded and cached, so reruns only say what changed.
  - New `--device mps|cpu` (mps by default on Apple Silicon). `requirements.txt` drops Kokoro; the default environment is `~/.venvs/narrate-doc`.

- [`6d2de22`](https://github.com/timothyjoh/skills/commit/6d2de228f765ceacbbf3f988a3d5048c4d8542ea) Thanks [@timothyjoh](https://github.com/timothyjoh)! - `narrate`: a line in `script.json` can have its own `voice` and `speed`, for a second speaker or a quoted person.

- [#10](https://github.com/timothyjoh/skills/pull/10) [`df2b00f`](https://github.com/timothyjoh/skills/commit/df2b00f6bdfd8117cb4b50ac64af0d4e64c57c1a) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `narrate`, a model-invoked media skill split out of `explainer-video`: a script in, a levelled voiceover WAV out, with word timings aligned by whisper.cpp, beats and caption pages. Local Kokoro voice; packages and models live once in `~/.cache/narrate`.

  `explainer-video` now narrates through it: `new-project.mjs` records the narrate script's path in the project and `tools/narrate.mjs` copies the results into the Remotion project. Projects no longer install Kokoro or whisper themselves (about 1 GB per project instead of 1.5 GB). The old `EXPLAINER_MODEL_DIR`, `EXPLAINER_WHISPER_DIR` and `EXPLAINER_WHISPER_MODEL` variables still work; the first narration after updating downloads the voice and whisper again into the new cache. Existing projects keep their own narration tool until `new-project.mjs` is re-run on them.

- [`a69b23a`](https://github.com/timothyjoh/skills/commit/a69b23ac562a1cddc4d637dbe9a70732e966572a) Thanks [@timothyjoh](https://github.com/timothyjoh)! - narrate: word times now come from the voice model itself, which reports how long it made each sound, instead of from whisper listening back. Whisper placed some words up to 0.7 seconds off with no warning; the new times were within about 0.1 seconds of the sound in tests, and most within 0.05. The voice is unchanged, sample for sample. The first run is about 220 MB smaller and needs no C compiler, spoken numbers no longer cause estimated times, and a line too long for the voice stops the run instead of being cut off. Run narrate again on older projects before you change them. `--estimate` and `NARRATE_WHISPER_MODEL` are gone. `narrate.mjs setup --whisper` installs whisper.cpp for the skills that check recorded speech with it (`storytime`, `cut-review`, `narrate-doc`, `voice-kit`).

- [`0f16a1f`](https://github.com/timothyjoh/skills/commit/0f16a1f54f2e9e629b34c844e8f26cf5f53c347b) Thanks [@timothyjoh](https://github.com/timothyjoh)! - `nosepilot` and `nosepilot-video`: noses of mixed sizes by default, none enormous (`--noses huge` or `"nose": "huge"` brings the full caricature back).

  `nosepilot-video`: no faces on clouds, boats and other things unless asked (`"faces": true`), and an `edit` job that changes one detail of a finished drawing and keeps its poses and positions.

- [`391a21f`](https://github.com/timothyjoh/skills/commit/391a21f3a0839cdad94207093b1f5a5745557fff) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `nosepilot-video`, a model-invoked media skill that makes animated films in the Nosepilot style on top of `nosepilot`.

  - Draws characters, pose sheets, props and places through the `codex` CLI on a flat green background, or prints the prompts for ChatGPT.
  - Traces each drawing into nested flat vector shapes, so a film can repaint it for every scene and zoom into it without blur.
  - A small canvas engine with camera, zoom, soft joints, pose swaps, redrawn morphs and a turning globe. Every frame depends on time only.
  - Renders contact sheets and an MP4 with headless Chrome and `ffmpeg`, and lists sudden jumps in the finished file.
  - Motion rules come from a frame-by-frame study of Alex Sacui's film _nosepilot_ (2000).

- [`981d850`](https://github.com/timothyjoh/skills/commit/981d850c4c81260fd0bd820f312ae5d58c97637d) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `nosepilot`, a model-invoked media skill that makes images in the style of Alex Sacui's graphic novel Nosepilot: angular, posterized flat-color vector comic art with whimsical caricatures.

  - Three layouts: a comic page on white, a comic page on black, and a single spot figure.
  - Generates through OpenAI image generation in Codex (a T3 Code delegate or the `codex` CLI), or prints a prompt and reference list to paste into ChatGPT.
  - `--char` attaches a picture of existing characters as a costume reference.
  - The nineteen style references in `refs/` were made with the skill itself, not taken from the book. `--refs N` attaches the first N for the layout.

- [`609fa09`](https://github.com/timothyjoh/skills/commit/609fa09b8536fc4e264ce7b0a21054dc1996acbc) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `pick-browser`, a model-invoked development skill that chooses the browser for a web task when the request names none.

  - Public pages go to `blood-browser` (headless); sign-ins, forms and live web apps go to Ardia; the T3 Code browser is only for testing the running web app being built in the current T3 session. If Ardia fails, the agent stops and says so.
  - Checks the HTTP status, final URL and content of each `blood-browser` read, because a 403, a 404 and a sign-in form all exit 0.
  - Keeps the user's cookies and tokens out of `blood-browser`.

- [`be298ed`](https://github.com/timothyjoh/skills/commit/be298ed06a368d59fac1ac1fb46c24720050147f) Thanks [@timothyjoh](https://github.com/timothyjoh)! - explainer-video: a video with no style named is now directed for its story with `cinetic-studio`, in place of a question about styles. `motionmaxxing` is the second choice. The skill supplies the script, the voice, a renderer, the mix and the flash check (`references/directed-film.md`).

  Remotion is removed from every skill, because companies of more than three people need a paid licence for it. `explainer-video` has a scene kit in its place: canvas, SVG, shader and three.js layers in HyperFrames, keyed to the spoken words, with captions, a film pass and motion blur (`scripts/new-scene.mjs`, `references/kit.md`). 18 styles moved to it. `ink-toon` and `painted` now render in Bloodshot, or on the scene kit when the machine is not an Apple silicon Mac. `new-project.mjs` and the project template are gone; `synth.mjs` and `compare.mjs` are in `scripts/`. Older projects still render with their own tools. The flash check now runs on every film.

  product-demo: renders in HyperFrames only, with its plugin or the scene kit.

  narrate: `setup --whisper` builds whisper.cpp from its own source and no longer installs a Remotion package.

- [`9fdc8d6`](https://github.com/timothyjoh/skills/commit/9fdc8d6cffa03d506e286bbb9c1518ad4c250e4c) Thanks [@timothyjoh](https://github.com/timothyjoh)! - New skill `rendom`: painted 3D films on Windows with RENDOM, Domios's Vulkan engine (MIT). It builds the engine at a pinned commit with a patch for graphics built into the processor, starts a film from a working scene, writes a jointed person from a short list of acts (walk, look, raise) whose planted feet do not slide, and renders and checks the clip. In `explainer-video`, the `dusk-poster` person no longer shows a thigh through the coat, and a lifted heel no longer pushes the tip of the boot into the ground.

  The starter draws with its own picture shader, `poster.slang`: a travel poster in flat inks, with four tones for each surface, a banded sunset sky, a sun with flat rings and a ring of stone in plum shadow with thin lit edges. The engine's gouache lost a small figure's shadow at full quality. The coat hides the legs in every frame, also in wind, and `stills` starts the engine once for all its pictures.

- [`3081e40`](https://github.com/timothyjoh/skills/commit/3081e40f78bcfa2832f94860ff1df910745ff478) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `screenplay`, a model-invoked writing skill that adapts a story, article, blog post or transcript into a screenplay stored as `story.json`, the first piece of a composable storytelling set (screenplay, casting, voices, panels, player, video).

  - Fiction is dramatized; nonfiction defaults to a documentary adaptation, where a narrator carries the facts and real people speak only words the source quotes.
  - Every line has a stable ID (in steps of 10) that later audio timelines and panels refer to. Visual lines describe what each panel shows; narration and dialogue are spoken.
  - Every spoken line carries an emotion (which voice reference Chatterbox clones) and an intensity (calm, normal, heightened, intense, which set Chatterbox's exaggeration and cfg weight).
  - `scripts/build-screenplay.mjs` checks `story.json` (including every line marked as a quote against the source, allowing for removed speech tags and spelled-out numbers) and writes `screenplay.fountain`, a tagged `story.script` for storytime and `chapters.json` (about five minutes each, split at scene breaks), and prints each character's line count and emotions. It warns on digits in spoken text, visual lines that would get no screen time, and characters over the emotion budget. No dependencies beyond Node 20.
  - `references/story-format.md` defines the shared story folder and files for the whole set.

- [`47a0719`](https://github.com/timothyjoh/skills/commit/47a071951a7d070a2a90718243f2ad1b8c6cacfc) Thanks [@timothyjoh](https://github.com/timothyjoh)! - New skill set-sheet: turn a story's recurring places and main props into set files (landmarks, one fixed description, a seed) and four-view reference sheets drawn with moss-image, three seeds to pick from, plus a full-size view for engines that take a reference image. story-panels reads the set files: a place becomes the background of every scene it lists, with only the light written per scene, and a prop is described once in any shot that names it. `--refresh` takes a set's slug and keeps the light already written.

- [`4fc6a38`](https://github.com/timothyjoh/skills/commit/4fc6a389d1f4b132b20138aabe4c523d9a53e576) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `shot-prompts` (turn a `film-bible` story folder into a shot list with a start-frame prompt and a video prompt per shot, people named by look, dialogue quoted with a delivery, constants and world rules in every prompt, and a manifest of reference sheets and voice clips). `gen-media` now lists ComfyUI on your own GPU machine as a free local engine for images and video (untested so far).

- [#10](https://github.com/timothyjoh/skills/pull/10) [`df2b00f`](https://github.com/timothyjoh/skills/commit/df2b00f6bdfd8117cb4b50ac64af0d4e64c57c1a) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `story-coach`, a model-invoked writing skill for pieces that have to make a reader care: a topic introduced to an executive team, a blog post or newsletter, a talk or a pitch.

  - Coach mode asks for the raw material first (the claim, the five-second moment of change, want and obstacle, scene, feeling, the small concrete example, the skeptic's objection) and returns a story spine and two or three opening lines.
  - Editor mode restates the claim and the change, runs ten ordered checks, and reports at most seven ranked fixes with the passage, the reason and a rewrite or a question.
  - Separate shapes for an executive reader (the story serves the ask, three lines of three words) and a blog reader (the story is the piece).
  - Never invents anecdotes, feelings, quotes or numbers; gaps become bracketed placeholders.
  - Techniques distilled from David Perell on the Sweat Equity podcast, with a test and a failure mode for each.

- [`75728ad`](https://github.com/timothyjoh/skills/commit/75728ad1354c97b6ea8ef229c3b4bb4e9e13ca98) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `story-panels` (draw a screenplay's visual lines as panels with MOSS-Image in one of five styles, with a style-trial picker page and vertical copies) and `story-player` (static per-chapter HTML pages that play the audio and scroll the panels and lines in step with it).

- [`e98acb8`](https://github.com/timothyjoh/skills/commit/e98acb8b7bfe593a51635b86346f6c1b1aaac6a7) Thanks [@timothyjoh](https://github.com/timothyjoh)! - `story-panels` takes a cast character's looks from their `character-sheet` file: the Outfits list gives each look its sentence, and a look marked `(changes head)` brings its own base, so a haircut keeps the actor's hair colour. New `--refresh <slug>` rebuilds one character's entry in `panels/identities.json` after a re-cast without losing edits to the rest; the next draw redraws only the panels whose prompt changed.

- [`f166bad`](https://github.com/timothyjoh/skills/commit/f166bad3e75ae6b9520a8641e17b6689c9ff43bd) Thanks [@timothyjoh](https://github.com/timothyjoh)! - story-panels: each panel is drawn from a shot, one frozen frame written for its visual line in the new `panels/shots.json` (framing, who is where and how big, the background), which the user can review before anything is drawn. Each character is described once, inside the shot, from a short `look` in `identities.json`, and everyone in the shot shares one prompt; the two-box layout is gone. A shot can change a character's outfit for that moment, and a setting under a line ID overrides its scene. On a 12-panel test the share drawn right went from 6 to 10.

- [`0915400`](https://github.com/timothyjoh/skills/commit/091540082c64ca86e6206b28952e7fb4bbf6cc51) Thanks [@timothyjoh](https://github.com/timothyjoh)! - `storytime` checks who speaks before it renders. `review_script.py` compares each spoken line with the text around it and flags speakers who are not in the scene, lines the narration gives to somebody else, and "he said" beside a woman's line. A flag is fixed, or accepted with a reason in the script. `storytime.sh` now keeps its clips: a stopped render goes on where it was, a changed script renders only the changed lines, and `--redo` makes a new take of the lines you name.

- [`3081e40`](https://github.com/timothyjoh/skills/commit/3081e40f78bcfa2832f94860ff1df910745ff478) Thanks [@timothyjoh](https://github.com/timothyjoh)! - storytime: voice a `screenplay` story folder line by line. Each line uses the speaker's `voice-kit` reference for its emotion and Chatterbox exaggeration from its intensity, renders in one batch, and is joined into one MP3 per chapter with a `timeline.json` of line and panel timings. `--verify` checks every clip with whisper and `--redo` renders flagged lines again.

- [`cdb9d5d`](https://github.com/timothyjoh/skills/commit/cdb9d5d3c67ea50d8e795851dfbffd0267695e7f) Thanks [@timothyjoh](https://github.com/timothyjoh)! - storytime: casting now starts from the shared voice-kit library, so stories render free with Chatterbox from voices already made. A script line can carry a mood (`[RITA:sad]`), which picks that voice's reference for the mood, falling back to neutral with a note. Story folders get their voice kits from voice-kit before rendering instead of falling back to the default voice; voice-kit bills Inworld only for voices and moods the library lacks.

- [#8](https://github.com/timothyjoh/skills/pull/8) [`15c3743`](https://github.com/timothyjoh/skills/commit/15c37438d7edb388734db1b7ecf8fc3cfcd40295) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `threejs-3d-styles`, a model-invoked media skill: make a short 3D motion-graphic video in three.js, built entirely in code, in one of 37 ready-made styles from Futurepedia's 3D Style Atlas.

  - Each style ships its style card and complete reference animation; the agent keeps the look and rebuilds the story around your content.
  - The agent picks the best-fitting style from a table of what each one is good for, or uses the style you name.
  - A storyboard of key-frame stills comes first. The build is one self-contained HTML player with sound, plus an MP4 when Chromium and ffmpeg are available.
  - Voiceover mode times every visual to an SRT or word-level timestamps and ducks the effects under the narration.
  - The styles, reference sources and rendering kits are Futurepedia's work and are not covered by this repo's MIT license; see the skill's `ORIGIN.md`.

- [`cbfbd93`](https://github.com/timothyjoh/skills/commit/cbfbd93791fe06b963c6cc541f532d208f20558f) Thanks [@timothyjoh](https://github.com/timothyjoh)! - tts-voice: the default device is now `--auto`, the GPU where the machine has one set up (`--cuda` when a CUDA venv exists, `--mps` on Apple Silicon), else the CPU. Under `--auto`, a GPU that cannot load the model or fails its first clip hands the run to the CPU and says so; a device named outright still fails loudly. `CHATTERBOX_DEVICE` sets a machine's default. This changes Apple Silicon single-line calls from CPU to `--mps`.

  storytime: `storytime.sh` renders every line in one tts-voice batch, so the model loads once, and uses the same default device. A four-line story on a Radeon 8060S went from 160 s to 86 s, and 61 s on a second run. A clip the batch did not make is rendered alone afterwards, and an unknown voice or missing reference now stops the run before anything renders. Story folders (`render-story.mjs`) and narrate-doc (`--device auto`) take the same default.

- [`3081e40`](https://github.com/timothyjoh/skills/commit/3081e40f78bcfa2832f94860ff1df910745ff478) Thanks [@timothyjoh](https://github.com/timothyjoh)! - tts-voice: add `--exaggeration`, `--cfg`, `--temperature` and `--seed`, and a `--batch` mode that renders many lines with the model loaded once, skips finished lines on a rerun and reports one JSON line per job. The skill now ships its own Chatterbox runner, so it needs only a venv with `chatterbox-tts` instead of a separate `generate.py` adapter.

- [`1bca581`](https://github.com/timothyjoh/skills/commit/1bca58173e4e38581b7bb2d28782f9b62f0aa099) Thanks [@timothyjoh](https://github.com/timothyjoh)! - tts-voice: `--cuda` renders Chatterbox on an NVIDIA GPU, or on an AMD GPU through a ROCm build of PyTorch. It uses a second venv, `.venv-cuda` (or `CHATTERBOX_CUDA_PYTHON`), because AMD's ROCm build is unusably slow on CPU; the skill has the setup commands. On a Radeon 8060S a batch rendered nearly 3 times faster than on the same machine's CPU. On `--cuda` the decoder runs in half precision (`CHATTERBOX_FLOW_FP32=1` turns that off), and on ROCm MIOpen is switched off. storytime (`--cuda`) and narrate-doc (`--device cuda`) pass the option through. The runner now writes WAVs with `soundfile`, since `torchaudio.save` needs TorchCodec from torchaudio 2.9 on.

- [`844dead`](https://github.com/timothyjoh/skills/commit/844dead46958c4506353d920e75c418b94f8926f) Thanks [@timothyjoh](https://github.com/timothyjoh)! - tts-voice: Fish Audio Drama 3 is a second local voice-cloning engine, and the first choice for reference voices on an Apple Silicon Mac that has it set up. `--engine auto|drama3|chatterbox` picks one (`TTS_VOICE_ENGINE` sets a machine's default), `--which-engine` says what auto would use and why. Under auto, Chatterbox takes over when Drama 3 cannot run, cannot load or fails a clip twice, always after the Drama 3 process has ended; a named engine never falls back. The reference's exact words come from the voice library card, the voice kit or `--ref-text`, or are transcribed once. Batch results name the engine of every clip. Drama 3's licence is free for non-commercial use and for commercial use under USD 500,000 of annual revenue; SKILL.md says when to choose Chatterbox (MIT) instead.

  storytime: new stories render with Drama 3 where it can run. Clips made before this are kept, a character already voiced by Chatterbox stays on it, and `--engine drama3` renders a story again. The manifest records each clip's engine, and a run warns when one character has clips from both. A dry run no longer deletes outdated clips.

  voice-kit: `voice-kit.json` keeps the words each reference reads (`transcript`). `voice_library.py add` no longer gives a recording another one's script.

  narrate-doc and browser-tour always use Chatterbox.

- [`3507279`](https://github.com/timothyjoh/skills/commit/35072798d9348869054eeec8b454d4aeca12d2d7) Thanks [@timothyjoh](https://github.com/timothyjoh)! - New `unslop-anything` skill by Erkam Yaman (MIT), vendored at v4.1.0. It reviews the screens of an existing app or website for problems that slow people down and for AI-made looks, scores them, and fixes them when asked. Includes a code detector for web, SwiftUI, Compose, React Native and Flutter projects.

- [`1b3cb70`](https://github.com/timothyjoh/skills/commit/1b3cb70db55d74becb0388b7885cdf02c9350abe) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `url-to-markdown`, a user-invoked knowledge skill that turns a web page into Markdown after its JavaScript has run.

  - Opens the URL in headless Chromium with Playwright, then runs Mozilla Readability and Turndown inside the rendered page.
  - Ships as one Rollup bundle, `scripts/url-to-markdown.cjs`, with no npm dependencies; Playwright is found at run time from `PATH`, the project's `node_modules`, the global npm root or `URL_TO_MARKDOWN_PLAYWRIGHT`.
  - Needs the Playwright CLI. The skill asks before installing it, and `--channel chrome` uses an installed Google Chrome instead of a Chromium download.
  - `--full`, `--selector`, `--wait-for` and `--scroll` cover pages where Readability picks the wrong block or content arrives late. Layout tables become plain lines; data tables become GFM tables.

- [`19b3f3d`](https://github.com/timothyjoh/skills/commit/19b3f3d7c17f1cbe7e9482679a97ee4eb46ccc44) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `viral-storytelling`, a model-invoked writing skill that writes and directs a short video story and leaves the production to other skills.

  - Finds the person and the want in a topic, tests the choice of story on a fresh reader, writes the ending first, then the words, picture and sound of each beat together in one table.
  - Maps the climb before the beats: every stage, the mood it leaves, and who carries the hope, so that a fall costs something. The story sets the length.
  - Checks each reveal against what the viewer would guess just before it, with techniques from Kallaway's storytelling videos.
  - Works for true stories (every fact beside its source) and invented ones (own cast, no borrowed characters).
  - Hands over `story.md`, with a list of what production may not change, and `script.json` when a narrator speaks.
  - `explainer-video` and the other video skills are unchanged.

- [`3081e40`](https://github.com/timothyjoh/skills/commit/3081e40f78bcfa2832f94860ff1df910745ff478) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Add `voice-kit`, a model-invoked media skill that makes Chatterbox reference recordings with Inworld: one per character per emotion the story's screenplay uses, from the voice chosen in casting, with a `voice-kit.json` per character and a listening page.

- [`5ad8cda`](https://github.com/timothyjoh/skills/commit/5ad8cdafac4fe33915c0bfe9915052f9934e3d30) Thanks [@timothyjoh](https://github.com/timothyjoh)! - The voice library keeps a voice's references in other languages in a subfolder named by the language, such as `inworld/Hina/ja/`, with its own card. `inworld-tts --reference VOICE --language ja` makes them from a built-in Japanese version of the reference script (English and Japanese ship; another language takes a `--script` once) and tells Inworld the language. `voice_library.py list` shows each language as its own row (`inworld/Hina/ja`), `path` takes `--lang` or `SOURCE/VOICE/LANG`, and `add --lang` files a recording there. A name without a language still resolves to the voice folder. Inworld cards now record the language the references speak, with the voice's own as `native_language` when they differ.

- [`d393e4c`](https://github.com/timothyjoh/skills/commit/d393e4cd897a9a250ac59efb4c2936d376632c8b) Thanks [@timothyjoh](https://github.com/timothyjoh)! - `tts-voice`: `voice_library.py page` writes `voices.html` at the voice library root, a listening page with one row per voice and language folder and one player per mood, grouped by the projects in each card's new `used_in` list, with a filter box. `inworld-tts`: `--catalog [PATH]` writes `inworld-voices.yaml` beside the library for casting: voices grouped by locale (every English locale, then Spanish, Italian, Japanese, Chinese, Korean, Portuguese, French, German, Norwegian, Swedish and Russian; `--lang` picks others), with tags, description, casting notes and the moods each voice already has in the library. The voice cache is refreshed to 472 voices, adding Norwegian, Finnish, Ukrainian, Czech, Slovak, Indonesian and more Indian languages.

### Patch Changes

- [`a6b474c`](https://github.com/timothyjoh/skills/commit/a6b474c3e263a38b540ce4480764ede01ea7a072) Thanks [@timothyjoh](https://github.com/timothyjoh)! - casting: guidance to keep garment words out of body descriptions and to name outfit pieces the model tends to drop between panels.

- [`d0b562c`](https://github.com/timothyjoh/skills/commit/d0b562c755d594ba14e78cfc593b2661a0a0a958) Thanks [@timothyjoh](https://github.com/timothyjoh)! - cut-review: when whisper stretches several words in a row over the silence before a line, prepare-cut now packs them in just before the first real word, so the line's time lands in the right shot. Found on the first real video cut. shot-prompts: video prompts for the tested MiniMax H3 ComfyUI workflow describe motion only and leave out light words like "pulses", with the 20-step workflow for faces and lit close-ups.

- [`abd50b2`](https://github.com/timothyjoh/skills/commit/abd50b278997742c2a81e74289afb59504ca84b1) Thanks [@timothyjoh](https://github.com/timothyjoh)! - explainer-video: mono-motion-graphics, raymarched-sci-fi and toy-brick are now marked as tested with fframes in the style catalogue. The fframes route gives measured build times in place of "several minutes", and says how the shader and 3D styles are built.

- [`ea53fb1`](https://github.com/timothyjoh/skills/commit/ea53fb124b1c9a46e482870f40511747e2e9c553) Thanks [@timothyjoh](https://github.com/timothyjoh)! - explainer-video: the style catalogue now says which engine renders each style ("Renders in": Remotion, and fframes where the look can be ported), and the style question shows it. The fframes route notes the Rust version cargo-fframes needs, the `captions` feature, fonts in `media/` and placeholder sound effects, from a first fframes film.

- [`d0e15b3`](https://github.com/timothyjoh/skills/commit/d0e15b30de4515ab876b1db6ab858ed238acfe64) Thanks [@timothyjoh](https://github.com/timothyjoh)! - explainer-video: raymarched-sci-fi now builds its world around the topic, in place of a fixed ship, canyon and ringed planet, and the style catalogue says the same for every style. After each finished render the agent deletes `node_modules` (Remotion) or `target/` (fframes) without asking.

- [`23ef996`](https://github.com/timothyjoh/skills/commit/23ef9967010413acb6e91d27a426e89b2fb4eddd) Thanks [@timothyjoh](https://github.com/timothyjoh)! - explainer-video: default the project folder to the user's projects folder (`~/wrk`), note when narration timing falls back to `estimate`, warn that `narrate.mjs` re-synthesises the voice on every run, and describe checking stills as an ffmpeg-tiled batch.

- [`f8054da`](https://github.com/timothyjoh/skills/commit/f8054da8ada670fb8b49ab4056cfce9280390abd) Thanks [@timothyjoh](https://github.com/timothyjoh)! - gen-media: tested ComfyUI image to video workflows, `minimax-h3-i2v` (4 steps with the turbo LoRA) and `minimax-h3-i2v-20step` (slower, less brightening). They turn one start frame into a 5 second clip with sound (1344x768, 124 frames, 24 fps, mp4). The README gives their model files, settings, time per clip and test results. The ComfyUI runner now takes `--frames` for a video latent, fills a prompt held in a string primitive, and saves the video a workflow writes.

- [`3b0f847`](https://github.com/timothyjoh/skills/commit/3b0f847f5f951e983e3ea4afefa54de99dd3871b) Thanks [@timothyjoh](https://github.com/timothyjoh)! - inworld-tts: built-in Russian reference script, so `--reference VOICE --language ru` needs no `--script`.

- [`4ac739d`](https://github.com/timothyjoh/skills/commit/4ac739d930b03cd3d195a1c6017bf37a43d9fc8f) Thanks [@timothyjoh](https://github.com/timothyjoh)! - narrate: a number shown as digits now lights up on its own spoken words. "$6" for "six dollars" starts on "six" (it started on "dollars"), and the words after a number keep their own times.

- [`6e14293`](https://github.com/timothyjoh/skills/commit/6e142933c13525a107a0ab90eccea0c26336d821) Thanks [@timothyjoh](https://github.com/timothyjoh)! - nosepilot: note that GPT Image 2 is still the best model for the style, and that MOSS-Image is adequate (about 70% of the look) for local-only generation, with a four-model local comparison in NOTES.md.

- [`a6b474c`](https://github.com/timothyjoh/skills/commit/a6b474c3e263a38b540ce4480764ede01ea7a072) Thanks [@timothyjoh](https://github.com/timothyjoh)! - screenplay: a voice with no body (a character with no outfits, such as a game system or ship's computer) can speak without an entry in the scene cast, as the skill already described.

  screenplay: the builder warns on "a.m." and "p.m." in spoken lines, which the voice reads unreliably.

  screenplay: visual lines name each character in the picture by ID, so story-panels can give them their identity.

  screenplay: every character gets a name that anchors their art and voice, read ahead from the source or invented when the source never names them.

- [`4964a7c`](https://github.com/timothyjoh/skills/commit/4964a7cb428a04683dc42cb4f0849d9438f51bdf) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Thirteen scripts did nothing, and reported success, when they were started through an installed skill link (`~/.claude/skills/...`). They now run: `voice-kit`, `casting`, `storytime` (story folders), `story-panels`, `story-player`, `film-bible`, `shot-prompts`, `cut-review` (both), `gen-media` (ComfyUI), `explainer-video` (fframes media), `screenplay` and `cake-problem`.

- [`e5a227a`](https://github.com/timothyjoh/skills/commit/e5a227aa7ec6ae6c783cac999171cba059da805c) Thanks [@timothyjoh](https://github.com/timothyjoh)! - Story skills use one invented example story (a seaside bakery) in their docs and tests instead of a published short story.

  - `story-panels` names each character once at the start of their look in every prompt. Before, a two-person layout caption repeated the name, a single-person prompt drawn from `character.md` left it out, and a haircut look dropped it along with the old hair.

- [`51ee0f2`](https://github.com/timothyjoh/skills/commit/51ee0f2431d76e5ec0c585394fd15558375e6a47) Thanks [@timothyjoh](https://github.com/timothyjoh)! - The shared story-folder format now lists the files `film-bible`, `shot-prompts` and `cut-review` write, so screenplay, voice and panel skills know a film folder when they meet one.

- [`a6b474c`](https://github.com/timothyjoh/skills/commit/a6b474c3e263a38b540ce4480764ede01ea7a072) Thanks [@timothyjoh](https://github.com/timothyjoh)! - story-panels: a first name that several characters share ("Guard Captain", "Guard Sergeant") no longer puts all of them in every panel that mentions a guard.

  story-panels: a visual line that names a character by an ID with an underscore (GUARD_CAPTAIN) now puts that character in the panel.

- [`07c22d4`](https://github.com/timothyjoh/skills/commit/07c22d4eb6cb4638a3cc3d972342ac86ce15f4d8) Thanks [@timothyjoh](https://github.com/timothyjoh)! - story-panels: the count sentence now names who is in the picture ("Only Rosa and Biscuit in the picture, each drawn once") instead of counting "people", which drew a second man when one figure was an animal. Two characters who touch (held, carried, on a shoulder, handing something over) share one prompt instead of two layout boxes, which drew the held one twice. New `--accept` keeps checked panels when only the prompt wording changed.

- [`07c22d4`](https://github.com/timothyjoh/skills/commit/07c22d4eb6cb4638a3cc3d972342ac86ce15f4d8) Thanks [@timothyjoh](https://github.com/timothyjoh)! - storytime: a render that is stopped partway (a time limit, Ctrl-C) now keeps the clips it finished. Each clip's hash is recorded before rendering starts; before, the next run found finished clips with no record and deleted them as changed. tts-voice now writes each clip beside its target and renames it, so a stopped batch never leaves half a clip.

- [`c92004f`](https://github.com/timothyjoh/skills/commit/c92004fc06cc0a32fb37e426862a51d3c125668b) Thanks [@timothyjoh](https://github.com/timothyjoh)! - storytime and tts-voice: on Windows, where `python3` is often only the Microsoft Store placeholder, the scripts fall back to the `py` launcher. A `.gitattributes` keeps shell scripts LF on Windows checkouts.

- [`4aaaf63`](https://github.com/timothyjoh/skills/commit/4aaaf6394276a9f5e10e30e9f079645d7a788945) Thanks [@timothyjoh](https://github.com/timothyjoh)! - storytime: stitching works in Git Bash on Windows (clip paths in ffmpeg's concat list are written as `C:/...` paths), and an ffmpeg failure now prints its error instead of exiting silently.

- [`2158677`](https://github.com/timothyjoh/skills/commit/2158677c6f7362c93f5f9f23a35008267c1d23d6) Thanks [@timothyjoh](https://github.com/timothyjoh)! - tts-voice: the sampling temperature no longer travels in a variable named `TEMP`. Git Bash on Windows rewrites `TEMP` as a folder path for Windows programs, so every render there failed with "could not convert string to float".

- [`c03deff`](https://github.com/timothyjoh/skills/commit/c03deffb0d55582bbbad537c18d5f3fa57ceb983) Thanks [@timothyjoh](https://github.com/timothyjoh)! - `voice-kit`, `casting` and `storytime`'s story folders now run on Windows from PowerShell, cmd or Git Bash. They start the Inworld script with Python directly and `tts-voice` with Git's own bash, where before they could start WSL's, which has none of the tools. `inworld-tts` no longer needs a command called `python3`, and `storytime --verify` finds whisper.cpp on Windows. The pages `casting` and `story-player` write now use `/` in their links on Windows.

- [`e556f80`](https://github.com/timothyjoh/skills/commit/e556f80e47b98fe58f74486e7c79ce76261f3ec7) Thanks [@timothyjoh](https://github.com/timothyjoh)! - `narrate` and `explainer-video` work on Windows: `narrate` installs its packages there (npm is `npm.cmd`), and the HyperFrames scaffold passes its folder to `npx` in quotes. `explainer-video` names the `rendom` check as the flash check on a machine without Bloodshot, and its tests pass on Windows.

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
