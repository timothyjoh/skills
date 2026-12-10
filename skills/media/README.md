# Media

Producing audio, images, narrated walkthroughs and videos: text-to-speech engines, timed narration, local image generation, consistent character sheets and routing to paid image and video services, narrated documents, multi-voice stories, browser tours, social images, product demos, 3D motion graphics, coded explainer videos, side-by-side video builds.

## User-invoked

Reachable only when you type them; they orchestrate.

- **[video-lineup](./video-lineup/SKILL.md)**: Build one video brief with several video skills at once (huashu-motion, take-one, explainroo, video-director, argo, a no-skill baseline and an earshot sound pass), each in its own T3 Code session, then measure and compare the outputs on one page. Depends on `t3-handoff` in the development bucket; the baseline uses `tts-voice` beside it.
- **[social-images](./social-images/SKILL.md)**: Make thumbnails, carousels, infographics, posts and ads in the brand's style as many variations at once, drawn in code or generated through `gen-media`, then pick from a numbered page and refine. Reads `DESIGN.md` from `design-system` in the design bucket.
- **[product-demo](./product-demo/SKILL.md)**: Make a product demo video from rebuilt app screens or real product photos: storyboard first, `narrate` voiceover with word timings, rendered in HyperFrames or Remotion (through `explainer-video` beside it). Reads `DESIGN.md` from `design-system`.

## Model-invoked

Model- or user-reachable (rich trigger phrasing so the model can reach for them).

- **[narrate](./narrate/SKILL.md)**: Turn a script into a voiceover WAV with exact word timings, beats and caption pages (local Kokoro voice, whisper.cpp alignment). `explainer-video` and `product-demo` use it.
- **[gen-media](./gen-media/SKILL.md)**: Route a request for a generated image, product shot, video clip, voice or music: free local first (`moss-image`, `narrate`), then paid in a fixed order, kie.ai, poyo.ai, fal.ai.
- **[narrate-doc](./narrate-doc/SKILL.md)**: Turn Markdown, HTML (Notion exports included), Word or PDF into a narrated page: local Kokoro TTS, the paragraph being read is highlighted, the document's comments are read in other voices, and the listener adds comments that export as Markdown.
- **[storytime](./storytime/SKILL.md)**: Render a story as a multi-voice MP3: tag the prose by speaker, cast a local voice per character, stitch with ffmpeg. Also voices a `screenplay` story folder with `voice-kit` references into chapter MP3s and `timeline.json`. Depends on `tts-voice` beside it.
- **[browser-tour](./browser-tour/SKILL.md)**: Drive Claude-in-Chrome through a narrated, pausing tour: research, product wizard, plan narration, or post-implementation demo. Optional audio via `tts-voice` beside it.
- **[cook](./cook/SKILL.md)**: Run the Cook Loop for visual builds that must match reference images or videos: one intake, then long autonomous rounds of build, stills, zero-context critics and fixes against a numeric bar, with no final render before you approve. Vendored from [Leonxlnx/cook](https://github.com/Leonxlnx/cook) by Leon Lin (MIT).
- **[explainer-video](./explainer-video/SKILL.md)**: Make a narrated, captioned explainer drawn entirely in code with Remotion and three.js, in one or more of 21 styles, any aspect ratio; several styles render from one script and play side by side. Narration and word-synced captions through `narrate` beside it, synthesised music.
- **[threejs-3d-styles](./threejs-3d-styles/SKILL.md)**: Make a short 3D motion-graphic video in three.js, built entirely in code, in one of 37 ready-made styles from Futurepedia's 3D Style Atlas: storyboard first, then a self-contained HTML player and an optional MP4.
- **[moss-image](./moss-image/SKILL.md)**: Make images locally on Apple Silicon with MOSS-Image (text in images, boxes, cutouts, inpainting, restyling), through the moss-image MCP tools or a bundled script. Needs a moss-image-mac install; it offers to install one.
- **[film-bible](./film-bible/SKILL.md)**: Develop a short AI film idea into a film bible before anything is generated: characters (want, fear, contradiction, locked details, one constant line each), six world rules pasted into every generation with a hex palette, a story spine and storyboard beats, and production engines; builds the world text, constants, a playbook, a treatment for `screenplay` and characters for `character-sheet`. Method adapted from AI Samson's Model Wife workflow. Source prompts in [filmmaker-library](./filmmaker-library/README.md) (not a skill).
- **[shot-prompts](./shot-prompts/SKILL.md)**: Turn a `film-bible` story folder into a shot list and a start-frame and video prompt per shot for any video engine: one continuous piece in beats, dialogue quoted with a delivery, people named by look, every shot carrying the constants and world rules; plus a manifest of reference sheets and voice clips, and the stills-first, test-one-shot order. Method adapted from AI Samson's Model Wife workflow.
- **[character-sheet](./character-sheet/SKILL.md)**: Turn a story's characters into character files, turnaround and expression sheets, outfit variants and scenes that stay consistent in `moss-image` beside it, with every call saved as a batch file that rebuilds the images exactly. Method adapted from AI Samson's 360 character reference guide.
- **[inworld-tts](./inworld-tts/SKILL.md)**: Paid cloud text-to-speech through Inworld (Realtime TTS-2) with 400+ voices searchable by tags, locale, gender and age, free previews, and inline steering such as `[whisper]`. Needs an `INWORLD_API_KEY`.
- **[tts-voice](./tts-voice/SKILL.md)**: Free local text-to-speech with voice cloning from reference WAVs (Chatterbox under the hood), with delivery settings (exaggeration, cfg, seed) and a batch mode that loads the model once. Needs a local Chatterbox install.
- **[voice-kit](./voice-kit/SKILL.md)**: Make Chatterbox reference recordings with Inworld, one per character per emotion a screenplay uses, from each character's cast voice, plus a listening page. Depends on `inworld-tts` beside it.
- **[story-panels](./story-panels/SKILL.md)**: Draw a screenplay's visual lines as panels with `moss-image` beside it, in one of five styles (realistic, cinematic, illustrated, comic, manga), after a style trial with a picker page; vertical 9:16 copies on request.
- **[story-player](./story-player/SKILL.md)**: Build static per-chapter HTML pages that play a story's audio and scroll its panels and lines in step, from `storytime`'s timeline.
