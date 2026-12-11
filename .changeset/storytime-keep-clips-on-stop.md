---
"timothyjoh-skills": patch
---

storytime: a render that is stopped partway (a time limit, Ctrl-C) now keeps the clips it finished. Each clip's hash is recorded before rendering starts; before, the next run found finished clips with no record and deleted them as changed. tts-voice now writes each clip beside its target and renames it, so a stopped batch never leaves half a clip.
