---
"timothyjoh-skills": minor
---

`tts-voice`: `voice_library.py page` writes `voices.html` at the voice library root, a listening page with one row per voice and language folder and one player per mood, grouped by the projects in each card's new `used_in` list, with a filter box. `inworld-tts`: `--catalog [PATH]` writes `inworld-voices.yaml` beside the library for casting: voices grouped by locale (every English locale, then Spanish, Italian, Japanese, Chinese, Korean, Portuguese, French, German, Norwegian, Swedish and Russian; `--lang` picks others), with tags, description, casting notes and the moods each voice already has in the library. The voice cache is refreshed to 472 voices, adding Norwegian, Finnish, Ukrainian, Czech, Slovak, Indonesian and more Indian languages.
