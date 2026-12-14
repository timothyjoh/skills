---
"timothyjoh-skills": minor
---

The voice library keeps a voice's references in other languages in a subfolder named by the language, such as `inworld/Hina/ja/`, with its own card. `inworld-tts --reference VOICE --language ja` makes them from a built-in Japanese version of the reference script (English and Japanese ship; another language takes a `--script` once) and tells Inworld the language. `voice_library.py list` shows each language as its own row (`inworld/Hina/ja`), `path` takes `--lang` or `SOURCE/VOICE/LANG`, and `add --lang` files a recording there. A name without a language still resolves to the voice folder. Inworld cards now record the language the references speak, with the voice's own as `native_language` when they differ.
