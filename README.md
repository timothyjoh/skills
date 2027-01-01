# Skills For Knowledge Work

[![skills.sh](https://skills.sh/b/timothyjoh/skills)](https://skills.sh/timothyjoh/skills)

Agent skills I use to turn what I watch and read into something an agent can *work with*: a YouTube channel into a skill that decides the way the creator decides, playlists into a transcript pipeline, transcripts into a cross-linked knowledge base. Plus a few for explaining things with a picture and plain words, one for writing Jira cards a developer and a tester can both act on, and one that coaches and edits writing that has to tell a story.

## Installation

Two ways in. **The Claude Code plugin** installs the set as a managed, read-only bundle. **[skills.sh](https://skills.sh/timothyjoh/skills)** copies editable skill files into your project. Pick one: installing both leaves you with every skill twice.

<details>
<summary><strong>Claude Code</strong></summary>

```bash
claude plugin marketplace add timothyjoh/skills
claude plugin install timothyjoh-skills@timothyjoh
```

Or, from inside a session:

```
/plugin marketplace add timothyjoh/skills
/plugin install timothyjoh-skills@timothyjoh
```

Updates arrive with `claude plugin update timothyjoh-skills`.

</details>

<details>
<summary><strong>Codex, and other agents</strong></summary>

```bash
npx skills@latest add timothyjoh/skills
```

Pick the skills you want, and which coding agents to install them on.

</details>

<details>
<summary><strong>For tinkerers</strong></summary>

Use the same installer, on any agent, including Claude Code:

```bash
npx skills@latest add timothyjoh/skills
```

It writes the skills into your repo as ordinary files you own and can edit. Pull my latest changes when you want them with `npx skills update`.

</details>

## Prerequisites

The skills shell out to a few tools; each `SKILL.md` names what it needs under Prerequisites. Across the set:

- [`yt-dlp`](https://github.com/yt-dlp/yt-dlp) on `PATH` (`brew install yt-dlp`). No YouTube API key.
- The [Playwright CLI](https://playwright.dev/docs/browsers) and its Chromium for `url-to-markdown` (`npm install -g playwright`, then `playwright install chromium`), with Node 20 or newer.
- Node 18 or newer for most bundled scripts; `t3-handoff` needs Node 24 or newer and a running T3 Code installation (0.0.45 or 0.0.46 and later); `explain-pr` needs Node 24 or newer, `git` and `gh`.
- `ffmpeg` and `python3` for the media skills. `tts-voice` needs a local Chatterbox install, and can also use Fish Audio Drama 3 on an Apple Silicon Mac with 48 GB of memory (22 GB download, its own licence); `inworld-tts` needs an Inworld API key in `INWORLD_API_KEY`, and `voice-kit` needs `inworld-tts`; `casting` needs `moss-image` and `inworld-tts`; `narrate-doc` needs a Python 3.12 environment (its `requirements.txt`) and `tts-voice`; `browser-tour` needs the Claude-in-Chrome extension; `cook` needs Node 18 or newer and `ffmpeg` for its side-by-side script; `threejs-3d-styles` needs Chromium or Chrome and `ffmpeg` only to render MP4s; `explainer-video` needs Node 20 or newer, `npm`, `ffmpeg` and the `narrate` skill; `fframes-video` needs Rust and fframes's system libraries (`pkg-config`, `ffmpeg`, `x264`, `x265`, `opus`, `nasm`, `ninja` on macOS), and `explainer-video` needs it only for its fframes styles; `bloodshot` needs an Apple silicon Mac with Xcode's command line tools and downloads its engine (about 500 MB) with your agreement; `rendom` needs Windows, a graphics card with Vulkan ray queries, Node 20 or newer, `git`, Python and `ffmpeg`, and its setup brings about 5 GB with your agreement; `narrate` needs Node 20 or newer, `npm` and `ffmpeg` and keeps about 500 MB in `~/.cache/narrate` (its `setup --whisper` adds whisper.cpp, which `storytime` and `cut-review` can check speech with, and needs a C compiler); `moss-image` needs an Apple Silicon Mac and about 15 GB of free disk for its install, and `character-sheet` and `story-panels` need `moss-image`; `nosepilot` needs `python3` and Codex (in T3 Code or the `codex` CLI) or ChatGPT; `nosepilot-video` needs `nosepilot`, Node 22 or newer, Google Chrome, `ffmpeg` and three Python packages; `video-lineup` needs Node 24 or newer, `git`, `npm`, `uv`, Google Chrome, a running T3 Code and `t3-handoff`; `social-images` needs Node 18 or newer and a local Chrome, Brave, Chromium or Edge; `product-demo` renders with the HyperFrames plugin or with `explainer-video`; `gen-media` uses `moss-image` for free images and, for paid media, a kie.ai, poyo.ai or fal.ai account you set up; `happywan` needs Node 18 or newer and a Venice API key in `VENICE_API_KEY`; `cinetic-studio` needs Python 3.10 or newer with NumPy, and more packages for its drawing tools; `motionmaxxing` needs Node 22 or newer, Google Chrome and `ffmpeg` (an ElevenLabs key is optional); `video-explainer` and `video-short` need Node 22 or newer and `ffmpeg`, and each has a `scripts/setup.sh` that downloads about 1 GB or more; `rea-video` needs its own command-line tool, installed with the `uv` command in its `ORIGIN.md`; `ui-perspective-shots` needs Google Chrome, Node and `ffmpeg`; `app-3d-video` and `motion-video` need a Mac with Xcode's command line tools, `python3` with NumPy and Pillow, and each other.
- Node 18 or newer and the Claude-in-Chrome extension for the design skills (`design-system`, `landing-page`); the optional [Impeccable](https://github.com/pbakaus/impeccable) plugin adds their audit and critique.

## Reference

These split on one axis: who can invoke them. **User-invoked** skills are reachable only when you type them; their job is to orchestrate. **Model-invoked** skills can be invoked by you or reached for automatically by the agent when the task fits.

### Knowledge

Turning sources into knowledge an agent can work with.

**User-invoked**

- **[channel-to-skill](./skills/knowledge/channel-to-skill/SKILL.md)**: Turn a YouTube channel, long-form videos and Shorts, into an agent skill (SKILL.md, concept pages, glossary, patterns, cheatsheet). One question to you picks the videos; a background workflow reads every transcript once and renders the skill. Docs: [channel-to-skill](./docs/knowledge/channel-to-skill.md).

- **[playlist-to-skill](./skills/knowledge/playlist-to-skill/SKILL.md)**: Turn every video in a YouTube playlist into a concept-based agent skill. Full scope, no triage or subset question. Docs: [playlist-to-skill](./docs/knowledge/playlist-to-skill.md).

- **[url-to-markdown](./skills/knowledge/url-to-markdown/SKILL.md)**: Open a URL in headless Chromium with [Playwright](https://playwright.dev), let its JavaScript render, and save the main content as Markdown ([Readability](https://github.com/mozilla/readability) picks the article, [Turndown](https://github.com/mixmark-io/turndown) writes it). One Rollup-bundled script you can copy to any machine with Playwright. Docs: [url-to-markdown](./docs/knowledge/url-to-markdown.md).

### Writing

Explaining things: to a reader who is lost, to one who needs a picture, to one who needs a reason to care, or to one who should work out the answer step by step.

**Model-invoked**

- **[show-me](./skills/writing/show-me/SKILL.md)** (by [Dex Horthy, HumanLayer](https://www.humanlayer.com/blog/show-me-skill), MIT): Explain the current topic visually with the smallest view that makes the point: pseudocode, a call tree, a component or file tree, Mermaid, a `diff`, or one focused HTML file. Docs: [show-me](./docs/writing/show-me.md).
- **[asd-ste100](./skills/writing/asd-ste100/SKILL.md)**: Rewrite English so a reader who cannot ask a clarifying question cannot misread it, on the principles of the ASD-STE100 standard. Vendored (MIT) from [danyuchn/asd-ste100-skill](https://github.com/danyuchn/asd-ste100-skill); `wat` depends on it. Docs: [asd-ste100](./docs/writing/asd-ste100.md).
- **[wat](./skills/writing/wat/SKILL.md)**: Re-explain the previous answer with one picture and plain words. Fires on a bare "wat", on "ELI5", or when the reader says they are lost. Docs: [wat](./docs/writing/wat.md).
- **[jira-writing](./skills/writing/jira-writing/SKILL.md)**: Write or rewrite a Jira card body for a bug, story or task under a per-section word budget: one visual, path-and-symbol references, a typed Contract block when a shape changes, and QA steps a tester can run alone. Depends on `show-me` and `asd-ste100`. Docs: [jira-writing](./docs/writing/jira-writing.md).
- **[story-coach](./skills/writing/story-coach/SKILL.md)**: Coach a piece that has to make a reader care (an executive-team topic introduction, a blog post, a talk) before the draft exists, then edit the draft against ten ordered storytelling checks. Never invents the anecdotes; techniques distilled from David Perell on the Sweat Equity podcast. Docs: [story-coach](./docs/writing/story-coach.md).
- **[illusion-of-novelty](./skills/writing/illusion-of-novelty/SKILL.md)** (by Kallaway, [The Illusion of Novelty](https://www.scribd.com/document/1054676519/The-Illusion-of-Novelty-Doc)): Score, fix or write short video scripts and hooks so an old topic feels like a discovery: a new reveal tied to the viewer's outcome, contrast against the old belief, genuine urgency only, the closest-to-home proof, no lines that deflate the frame. Gut Check, Co-Writer and Pattern Analyst modes. Never invents facts, dates or testimonials. Docs: [illusion-of-novelty](./docs/writing/illusion-of-novelty.md).
- **[viral-storytelling](./skills/writing/viral-storytelling/SKILL.md)**: Write and direct a short video story before anything is produced: find the person and the want in a topic, test the choice on a fresh reader, write the ending first, then the words, picture and sound of each beat together in one table, and test the result cold. For true stories and invented ones. Hands `story.md` to `explainer-video`, `film-bible` or a person with a camera; makes no audio or video itself. Docs: [viral-storytelling](./docs/writing/viral-storytelling.md).
- **[documentary-story](./skills/writing/documentary-story/SKILL.md)**: Research, structure and write a factual film of about 8 to 40 minutes before anything is produced: find the event inside a subject, plan the promise, chapters, reveals and people in tables, then write words, picture, sound and facts of each scene together, and test the result on fresh readers. A script checks sources, times, word rate and picture marks. Hands over `story.md`, `facts.md` and one narration script for each chapter; makes no audio or video itself. Methods from a study of 30 films by fern, Hoog, Abstract, Imperial and Cipher. Docs: [documentary-story](./docs/writing/documentary-story.md).
- **[cake-problem](./skills/writing/cake-problem/SKILL.md)**: Turn a problem (a coding question, a bug, a query, an incident) into one HTML page that reveals the way to the answer a step at a time: "I have an answer" opens gotchas that check the reader's answer, "I need a hint" opens the next breakdown card, and forks let the reader follow an approach to a dead end and back up. A Node builder checks the Markdown source and writes a page that opens from a file. Docs: [cake-problem](./docs/writing/cake-problem.md).
- **[screenplay](./skills/writing/screenplay/SKILL.md)**: Adapt a story, article, blog post or transcript into a screenplay stored as `story.json`, then build a Fountain screenplay, a tagged script for `storytime` and chapters of about five minutes. Every spoken line carries a stable ID, an emotion and an intensity (which set Chatterbox's voice reference and exaggeration); real people speak only their quoted words. Needs Node 20 or newer. Docs: [screenplay](./docs/writing/screenplay.md).

### Design

Brand systems and the pages built on them. Based on Ben AI's video [Claude Design 2.0 is Unbelievably Good](https://www.youtube.com/watch?v=6JkQlMufzGE).

**User-invoked**

- **[design-system](./skills/design/design-system/SKILL.md)**: Build a brand's `DESIGN.md` (the open DESIGN.md format, which Impeccable and other tools read) from its own site, or from [Refero](https://styles.refero.design) design systems mixed together, with distinctive [Fontshare](https://www.fontshare.com) fonts, a preview page to approve and a lint pass. Docs: [design-system](./docs/design/design-system.md).
- **[landing-page](./skills/design/landing-page/SKILL.md)**: Build a landing page from `DESIGN.md`, [Lapa Ninja](https://www.lapa.ninja) page-structure references, [21st.dev](https://21st.dev) sections and copy modelled on the top competitors, as two or three variations; audit it with Impeccable, add images through `gen-media`, and optionally a storyboarded scroll story. Docs: [landing-page](./docs/design/landing-page.md).

**Model-invoked**

- **[fast-talk-deck](./skills/design/fast-talk-deck/SKILL.md)**: Build a fast-talk deck (one idea per slide, Dick Hardt pace) as one reveal.js HTML file from a one-line-per-slide script, or apply its look (black, white and paper, one red accent, heavy Noto Sans, Caveat notes) to another page or slide file. Docs: [fast-talk-deck](./docs/design/fast-talk-deck.md).
- **[unslop-anything](./skills/design/unslop-anything/SKILL.md)**: Review the screens of an app or website you already have, first for what slows people down and then for what looks AI-made, with a score, problems by file and line, and fixes when asked. Its code detector reads web, SwiftUI, Compose, React Native and Flutter projects, not Godot or Unity. Vendored (MIT) from [Erkam Yaman](https://github.com/erkamyaman/unslop-anything). Docs: [unslop-anything](./docs/design/unslop-anything.md).

### Media

Producing audio, images, narrated walkthroughs and videos.

**User-invoked**

- **[video-lineup](./skills/media/video-lineup/SKILL.md)**: Build one video brief with several video skills at once, each in its own T3 Code session, then measure every output the same way and compare them on one local page. Builders: [huashu-motion](https://github.com/alchaincyf/huashu-motion) (Huashu), [take-one](https://github.com/talsiach/take-one) (talsiach), [explainroo](https://github.com/vincentsch/explainroo) (vincentsch), [video-director](https://github.com/win4r/video-director) (win4r), [argo](https://github.com/shreyaskarnik/argo) (shreyaskarnik) and [earshot](https://github.com/Leonxlnx/earshot) (Leonxlnx), all MIT, fetched at their latest security-checked commits on every run, plus a no-skill baseline. Docs: [video-lineup](./docs/media/video-lineup.md).
- **[social-images](./skills/media/social-images/SKILL.md)**: Make thumbnails, carousels, infographics, posts and ads in the brand's style as many variations at once (often 20 to 50 thumbnails), drawn in code or generated through `gen-media` when they must look photoreal, then pick from a numbered page and refine. Based on Ben AI's video [Claude Design 2.0 is Unbelievably Good](https://www.youtube.com/watch?v=6JkQlMufzGE). Docs: [social-images](./docs/media/social-images.md).
- **[product-demo](./skills/media/product-demo/SKILL.md)**: Make a product demo video: software screens captured and rebuilt in code so every part can move, or real product photos for physical products; storyboard first, `narrate` voiceover with word timings, rendered in [HyperFrames](https://github.com/heygen-com/hyperframes). Based on Ben AI's video [Claude Design 2.0 is Unbelievably Good](https://www.youtube.com/watch?v=6JkQlMufzGE). Docs: [product-demo](./docs/media/product-demo.md).

**Model-invoked**

- **[narrate](./skills/media/narrate/SKILL.md)**: Turn a script into a voiceover WAV with exact word timings, beats and caption pages: a free local Kokoro voice that reports its own timing. Used by `explainer-video` and `product-demo`. Docs: [narrate](./docs/media/narrate.md).
- **[gen-media](./skills/media/gen-media/SKILL.md)**: Route a request for a generated image, product shot, video clip, voice or music to an engine: free local first (`moss-image`, `narrate`, or tested ComfyUI workflows on your own GPU machine), then paid in a fixed order, [kie.ai](https://kie.ai), [poyo.ai](https://poyo.ai), [fal.ai](https://fal.ai). Saves every file with a record of how it was made. Docs: [gen-media](./docs/media/gen-media.md).
- **[happywan](./skills/media/happywan/SKILL.md)**: Make 2 to 45 second video clips with sound with the HappyWan models on [Venice](https://venice.ai), from any mix of text, frames, reference images, videos and audio, or edit and extend a clip. Quotes every job before paying and resumes interrupted ones. Needs a `VENICE_API_KEY`. Docs: [happywan](./docs/media/happywan.md).
- **[narrate-doc](./skills/media/narrate-doc/SKILL.md)**: Turn a document (Markdown, HTML or a Notion export, Word, PDF) into a page that reads itself aloud in voice library voices cloned locally by Chatterbox (the `voice-kit` method), highlights the paragraph being read, reads the document's comments in other voices, and lets you pause and add your own comments, exported as Markdown. Docs: [narrate-doc](./docs/media/narrate-doc.md).
- **[storytime](./skills/media/storytime/SKILL.md)**: Render a story as a multi-voice MP3: tag the prose by speaker and mood, check that no line went to the wrong character, cast each character from the voice-kit library, render locally with Drama 3 or Chatterbox, stitch with ffmpeg, and after a change render only the changed lines. Also voices a screenplay story folder line by line with emotion and intensity into chapter MP3s and a line-timing `timeline.json`. Docs: [storytime](./docs/media/storytime.md).
- **[browser-tour](./skills/media/browser-tour/SKILL.md)**: Drive Claude-in-Chrome through a narrated, pausing tour: research, product wizard, plan narration, or post-implementation demo. Docs: [browser-tour](./docs/media/browser-tour.md).
- **[cook](./skills/media/cook/SKILL.md)**: Run the Cook Loop for visual builds that must match reference images or videos: one intake, then long autonomous rounds of build, stills, zero-context critics and fixes against a numeric bar, with no final render before you approve. Vendored (MIT) from [Leonxlnx/cook](https://github.com/Leonxlnx/cook) by Leon Lin. Docs: [cook](./docs/media/cook.md).
- **[explainer-video](./skills/media/explainer-video/SKILL.md)**: Make a narrated video drawn entirely in code. With no style named, it directs a film for the story with `cinetic-studio`, the default for new videos. It also has 29 named styles (dusk poster, toy brick, ink and toon comic, painted oil, tabletop miniature, cut-paper collage, paper shadowbox, woodblock print, pixel diorama, neon megacity, raymarched sci-fi, kinetic type in 3D and more), any aspect ratio. Several films render from one script and play side by side. Local Kokoro narration, word-synced captions, synthesised music, a flash check. Each style has its own render engine: HyperFrames, Bloodshot (through `bloodshot`) or fframes in Rust (through `fframes-video`). Looks adapted from AI Samson's Claude Video Prompt Library. Docs: [explainer-video](./docs/media/explainer-video.md).
- **[fframes-video](./skills/media/fframes-video/SKILL.md)**: Build programmatic videos in Rust with [fframes](https://github.com/dmtrKovalenko/fframes): plan the motion, scaffold a crate, review the cut in a live preview window with frame comments, check frames and loudness from the command line, render an MP4. `explainer-video` uses it for the styles that render in fframes. Vendored (MIT) from the fframes repository by Dmitriy Kovalenko. Docs: [fframes-video](./docs/media/fframes-video.md).
- **[bloodshot](./skills/media/bloodshot/SKILL.md)**: Make films with [Bloodshot](https://github.com/anomalyco/bloodshot) by Anomaly (MIT), where a film is a program and the GPU traces real light, lens and motion blur. Four ready looks (Ink and Toon comic print, Painted oil on linen, Tabletop miniature, Mono motion graphics), solid 3D letters, word-synced captions, and flash, motion and sound checks on the finished file. `explainer-video` uses it for the styles that render in Bloodshot. Apple silicon Macs only. Docs: [bloodshot](./docs/media/bloodshot.md).
- **[rendom](./skills/media/rendom/SKILL.md)**: Make painted 3D films on Windows with [RENDOM](https://github.com/domios-dev/rendom) by Domios (MIT), the engine behind the dark sunset shorts with one small figure in front of something huge. Builds the pinned engine (with a patch for built-in Radeon graphics), starts a working film, and writes a person whose planted feet do not slide from a short list of acts. For the same look on a Mac, use the Dusk Poster style of `explainer-video`. Docs: [rendom](./docs/media/rendom.md).
- **[threejs-3d-styles](./skills/media/threejs-3d-styles/SKILL.md)**: Make a short 3D motion-graphic video in three.js, built entirely in code, in one of 37 ready-made styles from [Futurepedia's 3D Style Atlas](https://www.futurepedia.io/resources/3d-style-atlas/view) (Futurepedia; not covered by this repo's MIT license). Storyboard first, then a self-contained HTML player and an optional MP4. Docs: [threejs-3d-styles](./docs/media/threejs-3d-styles.md).
- **[cinetic-studio](./skills/media/cinetic-studio/SKILL.md)**: The default for new videos. Direct launch films, kinetic type and visual stories around one idea carried by the movement, with words that take part in the picture, music chosen before the cut is locked, and local tools for lettering, effects, sound and review. Vendored (MIT) from [Leonxlnx/cinetic](https://github.com/Leonxlnx/cinetic) by Leon Lin. Docs: [cinetic-studio](./docs/media/cinetic-studio.md).
- **[motionmaxxing](./skills/media/motionmaxxing/SKILL.md)**: The second choice for new videos. Make or repair a motion graphic so it does not look made by AI: an idea only this subject could own, timing measured from professional work, a list of things never to ship, and scripts that check the finished film. Vendored (Apache-2.0) from [Tejashmakwana/motionmaxxing](https://github.com/Tejashmakwana/motionmaxxing) by Tejas Makwana. Docs: [motionmaxxing](./docs/media/motionmaxxing.md).
- **[video-explainer](./skills/media/video-explainer/SKILL.md)**: Make a one-minute explainer that follows a single example from start to end, in a motion, illustrated or 3D mode, with a local voice, captions, automatic checks and a review page for your notes. Vendored (MIT) from [petergyang/video-explainer](https://github.com/petergyang/video-explainer) by Peter Yang. Docs: [video-explainer](./docs/media/video-explainer.md).
- **[video-short](./skills/media/video-short/SKILL.md)**: Turn a raw recording of a person talking into a finished vertical Short: cut the retakes, plan what is on screen for each line, add captions, graphics and music, and revise from notes you leave on a review page. Vendored (MIT) from [petergyang/video-short](https://github.com/petergyang/video-short) by Peter Yang. Docs: [video-short](./docs/media/video-short.md).
- **[rea-video](./skills/media/rea-video/SKILL.md)**: Take a finished video apart shot by shot (how each shot was made, cuts, type, voice, music, effects) and turn the report into a plan for a new video in that style or draft text-to-video prompts. Instructions are in Chinese, reports in English on request. Vendored (Apache-2.0) from [JuneYaooo/rea-video](https://github.com/JuneYaooo/rea-video) by JuneYaooo. Docs: [rea-video](./docs/media/rea-video.md).
- **[ui-perspective-shots](./skills/media/ui-perspective-shots/SKILL.md)**: Film a web app's real interface from an angle, with depth of field, one steady camera move and a live interface, as a launch video and a set of stills. Vendored (MIT) from [pritamux/ui-perspective-shots](https://github.com/pritamux/ui-perspective-shots) by Pritam Paul. Docs: [ui-perspective-shots](./docs/media/ui-perspective-shots.md).
- **[app-3d-video](./skills/media/app-3d-video/SKILL.md)**: Make a vertical promo for an iPhone app in SceneKit: the app on a 3D iPhone, a mascot that lands on and presses its buttons, and an original score on the same beat. Needs `motion-video` beside it. Vendored (MIT) from [huypham85/app-3d-video-skill](https://github.com/huypham85/app-3d-video-skill) by Huy Pham. Docs: [app-3d-video](./docs/media/app-3d-video.md).
- **[motion-video](./skills/media/motion-video/SKILL.md)**: Make a 10 to 30 second motion-graphics spot on a Mac with nothing but Swift: the score is synthesised and every frame drawn on one beat grid. It is also the engine for `app-3d-video`. Vendored (MIT) from [huypham85/app-3d-video-skill](https://github.com/huypham85/app-3d-video-skill) by Huy Pham. Docs: [motion-video](./docs/media/motion-video.md).
- **[nosepilot](./skills/media/nosepilot/SKILL.md)**: Make images in the style of Alex Sacui's graphic novel Nosepilot: angular, posterized flat-color vector art with no outlines and whimsical caricatures with noses of mixed sizes, as a comic page on white or black or a single spot figure. Generates through OpenAI image generation in Codex, or prints a prompt and reference list for ChatGPT. Its style references were made with the skill itself. Docs: [nosepilot](./docs/media/nosepilot.md).
- **[nosepilot-video](./skills/media/nosepilot-video/SKILL.md)**: Make animated films in the Nosepilot style, where one scene turns into the next (a ball becomes a planet, a zoom lands on a ship). Draws characters and places in the `nosepilot` style through Codex, traces them into flat vector shapes, animates them in code and renders a silent MP4. Needs `nosepilot` beside it. Motion rules come from a study of Alex Sacui's film *nosepilot*. Docs: [nosepilot-video](./docs/media/nosepilot-video.md).
- **[moss-image](./skills/media/moss-image/SKILL.md)**: Make images locally on an Apple Silicon Mac with MOSS-Image: legible text, text and objects placed in boxes, transparent cutouts, inpainting and restyling. Drives [moss-image-mac](https://github.com/abhishekaryan23/moss-image-mac) by abhishekaryan23 (MIT), from [vitaliyhan's fork](https://github.com/vitaliyhan/moss-image-mac) at a pinned commit, installed only with your agreement, and checks every image for misspellings and stray text. Docs: [moss-image](./docs/media/moss-image.md).
- **[film-bible](./skills/media/film-bible/SKILL.md)**: Turn a short AI film idea into a film bible before anything is generated: characters with a want, a fear and a contradiction, locked details and one constant line each; six world rules pasted into every generation, with a hex palette; a story spine and storyboard beats; production engines. Builds the world text, constants, a playbook, a treatment for `screenplay` and characters for `character-sheet`. Method adapted from [AI Samson's Model Wife prompt pack](https://ltx.aifilmmaker.academy/model-wife-pack/). Needs Node 20 or newer. Docs: [film-bible](./docs/media/film-bible.md).
- **[shot-prompts](./skills/media/shot-prompts/SKILL.md)**: Turn a `film-bible` story folder into a shot list with a start-frame prompt and a video prompt per shot, for ComfyUI, a cloud model through `gen-media`, or an engine chosen later. Prompts name people by their look, quote dialogue with a delivery, and carry the constants and world rules; a manifest lists reference sheets and voice clips per shot. Method adapted from [AI Samson's Model Wife prompt pack](https://ltx.aifilmmaker.academy/model-wife-pack/). Needs Node 20 or newer. Docs: [shot-prompts](./docs/media/shot-prompts.md).
- **[cut-review](./skills/media/cut-review/SKILL.md)**: Review a cut of a film made with `film-bible` and `shot-prompts`: frames every 2 seconds on contact sheets, detected cuts mapped to shots, and a whisper.cpp transcript checked against the script. The agent checks faces against the reference sheets and frames against the world rules without generating anything, keeps four timecoded notes and one most important fix, and writes the one-prompt fix list and a version log with a lesson per cut. Method adapted from [AI Samson's Model Wife prompt pack](https://ltx.aifilmmaker.academy/model-wife-pack/). Needs Node 20 or newer and `ffmpeg`. Docs: [cut-review](./docs/media/cut-review.md).
- **[character-sheet](./skills/media/character-sheet/SKILL.md)**: Turn the characters in a story into character files (identity block, locked details, outfits, seed), turnaround and expression sheets, outfit variants and scene images made with `moss-image`, all consistent and saved as a batch file that rebuilds them byte for byte. Method adapted from [AI Samson's 360 character reference guide](https://delightfuldesignstudio.com/character-360-prompts/character-360-prompts/). Docs: [character-sheet](./docs/media/character-sheet.md).
- **[inworld-tts](./skills/media/inworld-tts/SKILL.md)**: Paid cloud text-to-speech through [Inworld](https://inworld.ai) (Realtime TTS-2) with 400+ voices in 37 locales, a local catalog searchable by tags, gender, age and accent, free preview clips, and inline steering such as `[whisper]` or `[laugh]`. Long text is chunked with the steering carried across. Makes reference recordings for local cloning per voice and emotion on first use, into the shared voice library, so long English voiceovers render free with `tts-voice`. Needs an `INWORLD_API_KEY`. Docs: [inworld-tts](./docs/media/inworld-tts.md).
- **[tts-voice](./skills/media/tts-voice/SKILL.md)**: Free local text-to-speech with voice cloning, with Fish Audio Drama 3 on Apple Silicon Macs that have it set up and Chatterbox everywhere else, delivery settings, a batch mode, and a voice library that catalogs reference recordings from any source (Inworld, other engines, your recordings) per voice and emotion. Needs a local Chatterbox install. Docs: [tts-voice](./docs/media/tts-voice.md).
- **[casting](./skills/media/casting/SKILL.md)**: Cast a screenplay's characters: five photoreal actor sheets per main character and three Inworld voices per speaker, chosen on one picker page and kept for re-casting. Needs `moss-image`, `inworld-tts` and an Inworld API key. Docs: [casting](./docs/media/casting.md).
- **[voice-kit](./skills/media/voice-kit/SKILL.md)**: Fill a story with the reference recordings `tts-voice` clones from, one per character per emotion a screenplay uses, from the shared voice library (made at Inworld only on first use). Needs `inworld-tts` and an Inworld API key. Docs: [voice-kit](./docs/media/voice-kit.md).
- **[story-panels](./skills/media/story-panels/SKILL.md)**: Draw a screenplay's visual lines as graphic-novel panels with MOSS-Image in one of five styles, after a style trial. Needs `moss-image`. Docs: [story-panels](./docs/media/story-panels.md).
- **[story-player](./skills/media/story-player/SKILL.md)**: Per-chapter HTML pages that play a story's audio and scroll its panels and lines in step. Needs Node 20 or newer. Docs: [story-player](./docs/media/story-player.md).

### Development

Delegating work to project agents and collecting their results, explaining and reviewing code changes, choosing a browser for web work, testing in the Brave browser, checking AI plan usage, and running authorized security tests with Decepticon.

**Model-invoked**

- **[t3-handoff](./skills/development/t3-handoff/SKILL.md)**: Hand off a task to a T3 Code session in a registered project, follow its progress reports, and collect its result. Names each session `👋 <task>`, works with T3's protocol 1 and 2, and can post progress into a parent T3 conversation. Docs: [t3-handoff](./docs/development/t3-handoff.md).
- **[t3-report](./skills/development/t3-report/SKILL.md)**: Used by the delegated agent: send short progress reports to the coordinator at agreed points, following the coordinator's reporting brief. Docs: [t3-report](./docs/development/t3-report.md).
- **[explain-pr](./skills/development/explain-pr/SKILL.md)**: Explain a PR or commit range as a staff-engineer brief: changes grouped by purpose, one design diagram, and code links, peeks and call stacks checked against the pinned commits. Renders an HTML page or a GitHub PR comment. Prompts adapted from [devdotfast/whiteboard](https://github.com/devdotfast/whiteboard) (MIT). Docs: [explain-pr](./docs/development/explain-pr.md).
- **[pick-browser](./skills/development/pick-browser/SKILL.md)**: Choose the browser for a web task when you name none: headless [blood-browser](https://github.com/context-dot-dev/blood-browser) for scraping and reading public pages, Ardia for sign-ins and live sites, and the T3 Code browser only for testing the web app being built in the current T3 session. Checks that a headless read is the real page and not a sign-in form or an error. Needs `blood-browser` and Ardia. Docs: [pick-browser](./docs/development/pick-browser.md).
- **[brave-browser](./skills/development/brave-browser/SKILL.md)**: When you name Brave ("test in Brave"), select Brave among the browsers connected to Claude in Chrome, confirm it is Brave, and do the task there. Needs the Claude in Chrome extension in Brave. Docs: [brave-browser](./docs/development/brave-browser.md).
- **[check-usage](./skills/development/check-usage/SKILL.md)**: Check how much of your Claude, ChatGPT and Gemini plans you have used and have left, when each limit resets, and when each plan renews, by reading their settings pages in your own signed-in browser. Read-only. Needs browser automation that drives your own browser profile (for example Ardia or Claude in Chrome). Docs: [check-usage](./docs/development/check-usage.md).
- **[decepticon](./skills/development/decepticon/SKILL.md)**: Plan, configure, and run authorized security tests with [BitterSecurity/Decepticon](https://github.com/BitterSecurity/Decepticon): Docker/Colima prerequisite checks, Rules of Engagement and LLM data-flow gates, mode and workflow selection (`/mode plan`, `pentest`, grey-box multi-tenant testing, MCP bridge), and CLI reference. Docs: [decepticon](./docs/development/decepticon.md).

## Developing

```bash
npm install
npm run validate          # claude plugin validate . --strict
scripts/link-skills.sh    # symlink every skill into ~/.claude/skills and ~/.agents/skills
scripts/list-skills.sh
npx changeset             # record a user-visible change before a PR
```

Conventions live in [CLAUDE.md](./CLAUDE.md). See [skill quality checks](./.agents/skill-quality.md) and [evaluation cases](./.agents/skill-evaluation.md) when changing skills. Run `npm run test:knowledge` for source-coverage and generated-navigation checks. The [October 2026 audit](./.agents/skill-audit-2026-10-01.md) records the changes and model-test limits.

## License

MIT
