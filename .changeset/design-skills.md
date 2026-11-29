---
"timothyjoh-skills": minor
---

Add a design set based on Ben AI's video "Claude Design 2.0 is Unbelievably Good": a new `design` bucket and four user-invoked skills, plus `gen-media`.

- `design-system`: build a brand's `DESIGN.md` (open DESIGN.md format, read by Impeccable) from its own site or from Refero design systems mixed together, with Fontshare fonts (bundled `fontshare.mjs`: list, CSS links, base64 embed), a preview page and a lint pass.
- `landing-page`: Lapa Ninja section maps, 21st.dev sections and competitor copy patterns, plan and copy approved first, then two or three variations side by side, an Impeccable audit, and an optional storyboarded scroll story.
- `social-images`: concepts first, then many variations drawn in code (bundled `social.mjs` renders HTML to exact-size PNGs with a local Chrome) or generated, a numbered picker page, and refinement rounds.
- `product-demo`: app screens captured and rebuilt in HTML, or real product photos; storyboard before any render; `narrate` voiceover; HyperFrames or Remotion, picked per run.
- `gen-media` (model-invoked): free local first (`moss-image`, `narrate`), then kie.ai, poyo.ai, fal.ai in that order; every file recorded in `media.jsonl`.
