---
"timothyjoh-skills": minor
---

Vendor `fframes-video` by Dmitriy Kovalenko from [dmtrKovalenko/fframes](https://github.com/dmtrKovalenko/fframes) (MIT), a model-invoked media skill that builds programmatic videos in Rust with fframes, and add fframes as a second engine in `explainer-video`.

- `fframes-video`: plan the motion first, scaffold a crate with `cargo fframes new`, review the cut in a live preview window with frame comments, check frames, contact sheets and loudness from the command line, render an MP4. Vendored unmodified at commit `71b9259`; `ORIGIN.md` records the source and license.
- `explainer-video`: ask for an explainer "with fframes" to build it in Rust. The script, shot list, styles and narration stay the same; one fframes crate per style; `references/fframes.md` says what changes from scaffold to render. Remotion stays the default.
- `explainer-video/scripts/fframes-media.mjs` puts a narrate run's voice and word-timed captions into an fframes project in fframes's caption format.
