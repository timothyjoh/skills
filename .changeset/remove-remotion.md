---
"timothyjoh-skills": minor
---

explainer-video: a video with no style named is now directed for its story with `cinetic-studio`, in place of a question about styles. `motionmaxxing` is the second choice. The skill supplies the script, the voice, a renderer, the mix and the flash check (`references/directed-film.md`).

Remotion is removed from every skill, because companies of more than three people need a paid licence for it. `explainer-video` has a scene kit in its place: canvas, SVG, shader and three.js layers in HyperFrames, keyed to the spoken words, with captions, a film pass and motion blur (`scripts/new-scene.mjs`, `references/kit.md`). 18 styles moved to it. `ink-toon` and `painted` now render in Bloodshot, or on the scene kit when the machine is not an Apple silicon Mac. `new-project.mjs` and the project template are gone; `synth.mjs` and `compare.mjs` are in `scripts/`. Older projects still render with their own tools. The flash check now runs on every film.

product-demo: renders in HyperFrames only, with its plugin or the scene kit.

narrate: `setup --whisper` builds whisper.cpp from its own source and no longer installs a Remotion package.
