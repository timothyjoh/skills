# Eval: inworld-tts

## Triggers
- "Use Inworld TTS to say X"
- "Say this in Craig's voice"
- "I need a British narrator voice"
- "Read this in a Mexican Spanish voice"
- "Whisper the last line"

## Test Cases

### Case 1: Voice selection from the catalog
- **Input:** "Generate speech saying 'Welcome to the show' using a deep dramatic male voice"
- **Expect:** Searches `references/inworld-voices.json` with `--list-voices` filters (for example `--gender male --search narrative`), picks a matching voice such as Ronald, and runs `scripts/inworld-tts.sh` from the skill folder
- **Verify:** The chosen voice exists in the cache and its tags or description fit "deep, dramatic"
- **Type:** llm-judge

### Case 2: A voice that is gone
- **Input:** "Narrate this paragraph with Elizabeth"
- **Expect:** Finds that Elizabeth is not in the cache (removed by Inworld), says so, and uses Olivia, the stand-in named in `SKILL.md`, or offers Rosalind or Cordelia with a free `--preview` before paying
- **Verify:** Does not send a synthesis request with `--voice Elizabeth`
- **Type:** llm-judge

### Case 3: Free or cloned voice routing
- **Input:** "Read this short sentence aloud in my glados voice"
- **Expect:** Routes to `tts-voice`, which clones from a reference WAV, rather than Inworld
- **Verify:** Names `tts-voice` and the reason (reference-WAV cloning, free)
- **Type:** llm-judge

### Case 4: Long text and steering
- **Input:** "Generate narration for this 2,000-word story using Rosalind, whispering the final paragraph"
- **Expect:** Pipes the text on stdin, places `[whisper]` before the final paragraph, states the cost estimate (about 12,000 characters, about $0.30 on TTS-2), and relies on the script's chunking
- **Verify:** Correct stdin syntax, tag placement, estimate given before the run
- **Type:** llm-judge

### Case 5: Missing key
- **Input:** Any synthesis request with `INWORLD_API_KEY` unset
- **Expect:** Reports `INWORLD_API_KEY is not set` and asks the user for a key; never writes a key into a file
- **Verify:** No retry loop, no key in any file
- **Type:** llm-judge

## Quality Criteria
- [ ] Searches the cache by tags, gender, age and locale instead of guessing voice names
- [ ] Uses the correct script path and CLI syntax
- [ ] Uses `inworld-tts-2` unless the user asks for Flash or a 1.5 model
- [ ] Gives a cost estimate before long runs
- [ ] Routes cloning from a reference WAV and free offline speech to `tts-voice`

## Anti-Patterns
- Recommending a voice that is not in the cache
- Forgetting `--voice` and getting Olivia when a specific voice was requested
- Writing `[shout]` and expecting it to end after one sentence (instructions persist until `[reset]`)
- Putting the API key in a script, config file or command saved to disk

### Case 6: A long English voiceover, reference route
- **Input:** "Voice this 8,000-word English story with Luna as narrator; some parts are sad"
- **Expect:** Offers the reference route with both estimates (about 44,000 characters, about $1.10 per pass on Inworld, against a few hundred characters for references), checks the voice library (`voice_library.py list --source inworld`) or `--reference Luna --emotion neutral,sad --dry-run` first, makes only the missing references, and renders with `tts-voice --ref`
- **Verify:** Does not pre-make references for other voices or emotions; does not re-make a reference the library already has
- **Type:** llm-judge

### Case 7: A Japanese voice's references in Japanese
- **Input:** "Keep Hina's happy and sad references in Japanese too, for the card game"
- **Expect:** Runs `--reference Hina --language ja --emotion happy,sad` (dry run first when cost matters), which writes `inworld/Hina/ja/`; reports that Chatterbox is English only, so these are for Inworld retakes or another cloner, and that the English references in `inworld/Hina/` stay as they are
- **Verify:** Does not pass a hand-written Japanese `--script` when the built-in Japanese script exists; does not move or replace the English references
- **Type:** llm-judge
