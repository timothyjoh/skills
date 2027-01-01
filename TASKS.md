# storytime: speaker check and cheap re-rendering (2026-12-31)

Tim: "finish that work and commit" (it was uncommitted on Compy, from 24 December).

- [x] `review_script.py`: finished and tested. On 28 published novels with hand-marked speakers (Project Dialogism Novel Corpus), runs planted on an absent character: 394 of 840 found before, 822 now; on a character in the scene: 53 before, 277 now; false HIGH flags 681 before, 612 now, in 48,596 spoken lines
- [x] `storytime.sh`: clips named by content, so a stop, an inserted line, a new voice or another engine are all safe; `--redo`
- [x] Real render on the Mac (4 lines) and on Windows with Chatterbox on the CPU; changing one line renders one clip
- [x] Compy's checkout in step, its old copies backed up in `rendom-tests\backup-before-e556f80`
- [x] Windows: 5 of 18 `render-story.test.mjs` tests failed there; fixed in the voice-kit work below

# Dusk poster and rendom (2026-12-31)

Tim likes the look of a Domios short, liked our dark lighthouse film, and wants it as a skill here and running on Compy. Test film in `~/wrk/dusk-poster-test`, never in this repo.

- [x] Tim: "looked good except the person movement looked odd". New jointed figure (knees, elbows, planted feet, coat that follows); the stair treads were also built sideways, fixed; film rendered again
- [x] `dusk-poster` style in `explainer-video`: look, figure, starter (`new-scene.mjs --look dusk-poster`), The Old Light as the example, style file, tests, docs, changeset
- [x] `rendom` (the creator's engine, MIT, Windows) built on Compy, patched for its Radeon, first pictures
- [x] `rendom` skill in this repo from what worked, with our own person (the walk in the engine's guide jumps back every 0.7 s)
- [x] Found in the lighthouse film and fixed in `figure.js`: thigh showed through the coat, boot tip dipped into the ground; film rendered again, all checks pass
- [x] Compy: pulled, linked, and made a film with each from the skill alone; its fixes merged (flat poster shader, coat over the legs, `narrate` and the HyperFrames scaffold on Windows); both films pass the flash check
- [x] Tim on the new movement: "looks much better"

# Drama 3 in tts-voice (2026-12-30)

Tim: use Drama 3 in place of Chatterbox for voice-kit voices, with Chatterbox as the fallback. Environment at `~/wrk/opc/fish-drama-3`.

- [x] Engine choice, fallback, transcripts, 24 kHz output; storytime keeps old clips and one engine per character
- [x] narrate-doc and browser-tour stay on Chatterbox (licence)
- [x] Short lines: 12 lines, 2 voices, 3 deliveries, 3 takes, heard right 216 of 216 (large-v3-turbo) and 214 (base.en); no carrier needed
- [x] Mood: reference alone, neutral plus cue, reference plus cue, 4 voices; angry, excited and whisper get the neutral reference and a cue, the rest their own reference
- [x] Live story with Drama 3 (8 of 8 clips) and a forced fallback (8 of 8 Chatterbox), every line heard as written
- [ ] Tim listens: moods, and whether each character sounds like one person (`~/wrk/drama3-voice-test/listen.html`)

# Flat type in 3D space (2026-12-29)

Tim on the extruded 3D type films: ok, but low contrast, some angles too steep to read; he wants flat 2D letters that move in 3D space. Test film in `~/wrk/flat-type-3d`, never in this repo.

- [x] Engine and film on the exam lesson (`out/flat-type.mp4`, 59.6 s); word check and flash check pass
- [x] Tim: is this the look? Yes. Recorded as the style `flat-type-3d`, beside `type-3d`
- [x] Kit, starter, `scripts/flat-type-3d.mjs` (new, audit, flash, letters), tests; the approved film gives the same frames on the kit
- [x] Fault found by the new audit and fixed in kit and film: words that swing past flat were cut by the sheet behind them (steps 1 to 5 and the opening page)
- [x] Style file, reference, SKILL.md, READMEs, docs page, changeset
- [x] Fresh-agent run from the instructions alone (`~/wrk/flat-type-3d/fresh-run`, 19.9 s); its 12 notes fixed in kit and reference, recipes run again as printed
- [x] Tim: watched the corrected film; it looks right

# narrate word times (2026-12-29)

Tim said yes to fixing them. whisper put words up to 0.7 s off with no warning.

- [x] Times from the voice model's own sound lengths (`Kokoro-82M-v1.0-ONNX-timestamped`); same voice, byte for byte, on two narrations
- [x] Checked: 25 hand-corrected words, median 0.012 s off, most 0.107 s; words after pauses in 4 voices at 3 speeds within 0.14 s
- [x] First run in an empty cache; `setup --whisper` for storytime, cut-review, narrate-doc, voice-kit
- [x] Docs, tests, changeset, commit

# nosepilot-video skill (2026-12-29)

Tim asked for animations on top of `nosepilot`, which stays as it is. Films in `~/wrk/nosepilot-films`, never in this repo.

- [x] Sample film: granny, Shih Tzu, ball, planet, ship, harbour, crate, car (38.6 s, silent)
- [x] Scripts: draw, trace, engine, render, jump check; starter page
- [x] SKILL.md, references, openai.yaml, docs page, READMEs, plugin.json, changeset
- [x] Fresh-agent run (walrus and balloon, 8.5 s); its faults fixed in the engine, scripts and text
- [x] Tim's notes on the sample: noses too big, faces and the dog in the clouds. Version 2 in `ball-planet-v2`; skill defaults changed (`nose`, `faces`, `edit`)
- [x] Tim: test passed. Noses go to a mixture, recorded in `nosepilot` itself (`--noses`)
- [ ] Next film: pick a TikTok song first, then a funny story that fits it

# type-3d style for explainer-video (2026-12-29)

Tim liked the 3D kinetic typography test (exam lesson, `~/wrk/hyperframes-exam-presets/type3d`) and said yes to adding it: three.js in HyperFrames by default, Bloodshot as the high-quality option. Test films in `~/wrk/type-3d-test`, never in this repo.

- [x] Kit in `explainer-video/type-3d/`: set.mjs (words, moves, camera), starter film.mjs, scene.js, main.blood, letters.json with kerning (Bricolage Grotesque, OFL)
- [x] `scripts/type-3d.mjs`: new, audit, bake, flash, letters; tests
- [x] Style file, reference, catalogue, SKILL.md, docs, READMEs, changeset
- [x] Starter audited on 153 and 43 word scripts in wide, tall and square: no problems
- [x] Bloodshot film from the baked file, checked (15 s in 253 s; flash, sound and motion checks pass)
- [x] Fresh-agent run from the instructions alone (`fresh/out/type-3d.mp4`); 17 notes, all fixed in the kit or the reference
- [x] Commit
- [x] narrate word times: fixed in `narrate` (next section)

# Seven video skills from AI LABS (2026-12-29)

Source: https://www.youtube.com/watch?v=0ewTWJtsKiE. Demos of the Knight Capital opening in `~/wrk/video-skill-demos` (BRIEF.md, `builds/`, `out/`), built by one workflow.

- [x] Read the transcript and all seven skills; static scan and package audit (one hit: the ChatCut installer page in rea-video; one Pillow CVE in the demo environments)
- [x] Vendor eight folders (app-3d-video brings motion-video) with ORIGIN.md, openai.yaml, README and plugin entries
- [x] Five Knight Capital films (Cinetic Studio, motionmaxxing, video-explainer, rea-video, video-short); app skills moved to Whim Labs games at Tim's request (Ichi for app-3d-video, Spades for ui-perspective-shots)
- [x] Check every film from frame sheets, finish the two builds the dropped connection cut off, comparison page (`~/wrk/video-skill-demos/index.html`)
- [x] Docs pages with what the demos taught, changeset, link skills, install the rea-video command-line tool
- [x] rea-video breakdowns in their own sessions: Nosepilot and six Adventure Time shorts (`~/wrk/video-breakdowns`)
- [ ] Tim: listen to the films (sound was only measured) and pick which skills to keep using
- [ ] Tim: a real recording to test video-short

# illusion-of-novelty skill (2026-12-25)

Source: Kallaway, "The Illusion of Novelty" doc (12 pages), read in Ardia from Scribd.

- [x] SKILL.md (Gut Check, Co-Writer, Pattern Analyst), references/framework.md, agents/openai.yaml
- [x] Honesty rules on top of the framework: true facts only, no invented proof or urgency
- [x] README (top and writing bucket), plugin.json, docs page, changeset; validate fails only on the existing CLAUDE.md-at-root warning
- [x] Fresh Sonnet run (insurance Gut Check, dental Co-Writer): rules held; fixed its five gaps (urgency score, "just write it", outcome and proof scoring, report order)

# cake-problem skill (2026-12-23)

Study of interviewcake.com question pages (stock-price, merging-ranges, cake-thief, reverse-words, find-rotation-point) done in Ardia; notes in this session's scratchpad.

- [x] Engine: two decks (gotchas, breakdown) plus forks with back-up; pure state machine, testable in Node
- [x] Builder: problem.md to one self-contained HTML page; validates sections, ids, targets, concepts, reachability
- [x] Tests for builder and engine (`npm run test:cake-problem`)
- [x] Worked example of our own (not Interview Cake content), solution verified by running it
- [x] SKILL.md, references (format, writing the cards), agents/openai.yaml
- [x] Walk the example page in the browser: both decks, each fork, back-up, both endings
- [x] README (top and writing bucket), plugin.json, docs page, changeset, `npm run validate` (fails only on the existing CLAUDE.md-at-root warning, same as main)
- [x] Fresh Sonnet run on a new problem (deploy lookup, binary search): built clean, check passed; its five unclear spots fixed (code from page, gotcha rule, card-ending exemptions, map location, choice order)
- [x] Tim decided (2026-12-24): no in-page code editor for now; keep the skill model-invoked

# graphic-novel skill set (plan, 2026-12-10)

Skills: graphic-novel (user-invoked orchestrator), screenplay, casting, character-sheet (extend), storytime (extend: per-character engine, timeline.json, per-chapter render), story-panels, story-player, story-video. Shared story folder; stable line IDs (L0001) link screenplay, audio timeline and panels.

Requirements from Tim:
- Casting: 5 actor options per main character as photoreal reference sheets (3+ angles), 3 voice options each speaking a real line, one HTML picker page.
- Casting keeps `casting/casting-options.json`: every option explored (full prompt, all args, seed, image path, voice engine and settings, status), so any character can be re-cast later from a kept option or a new round. Rounds append, never overwrite.

Decisions (Tim, 2026-12-10):
- Voice engines: Chatterbox (tts-voice) + Inworld. Not Kokoro.
- Picks come back in chat. Each actor option gets a first-name label (unique within the story, e.g. "Darlene"); each voice option gets a letter (A, B, C). Tim says "For Sonia, I pick image Darlene and voice B". The picker page shows the labels large; casting-options.json uses them as the option IDs.
- Buckets: stay in `media/` and `writing/` (screenplay in writing, the rest in media). No `story/` bucket, no moves.
- 9:16: render a second, vertical copy of each panel by default; panning a 16:9 panel is allowed where it suits the shot.
- character-sheet committed on its own (4efd65c).

Voice pipeline (Tim, 2026-12-10, after the Inworld-to-Chatterbox test in ~/wrk/tts-voice-samples/inworld-refs/; Tim: every clone passed, excited and sad included):
- Casting uses Inworld voices (3 options per character, letters A/B/C, each speaking one of the character's real lines). Narrator is cast too.
- After the pick, make a voice kit per character: Inworld reads one neutral ~10 s reference script (stable delivery) once per emotion that character needs, with TTS-2 steering for the emotion. Chatterbox uses only the first 6 s (style) and 10 s (timbre) of a reference, so keep references about 10 s.
- All story dialogue is rendered by Chatterbox from the kit: per line, the reference for that line's emotion, plus exaggeration and cfg. Model loaded once per run, fixed seed per line.
- Measured: the reference sets the mood whatever the text (excited ref raised pitch 50-75 Hz on every line; sad ref slowed every line 30-40%). Exaggeration adds energy, not a direction: it pushed even the sad reference brighter. Tim: use it.
- Screenplay marks every spoken line with an emotion (picks the reference) and an intensity (sets exaggeration). Proposed scale: calm 0.35, normal 0.5, heightened 0.7, intense 1.0; cfg 0.3 when exaggeration is 0.7 or more. Script tag form, backward compatible with storytime: `[RITA|excited|0.7] Oi!`; plain `[RITA]` = neutral, 0.5.
- Proposed new skill `voice-kit` (media): Inworld voice + emotion list -> reference WAVs + voice-kit.json (voice, model, script, steering per emotion), usable by storytime alone.
- Inworld terms on using its audio as cloning references: Tim to check before published work.

Resume here (2026-12-10, after compaction):
- Done and pushed: screenplay, voice-kit, storytime, story-panels, story-player, casting, character-sheet from the cast. Tim: "skill is generally in good shape".
- Next: the DCC run (`~/Downloads/dcc-sample.pdf`), private outputs only, in the scratchpad or `~/wrk/stories/dcc/` and never in this repo. Do it step by step with the skills by hand: pdf-to-text, cut front matter, screenplay, casting, character-sheet, voice-kit, storytime, story-panels (cinematic), story-player. Note each manual step as input for the graphic-novel orchestrator.
- Still to build: story-video (Ken Burns, 16:9 and 9:16), the graphic-novel orchestrator, per-skill fresh-agent evals.

DCC run log (story folder `~/wrk/stories/dcc/`, draft files in `~/wrk/stories/dcc-draft/`; inputs for the orchestrator):
- [x] pdf-to-text: 46 pages, 10,108 words. Front matter was 48 paragraphs (title, other books, copyright, dedication, epigraph); cut by paragraph index at the first story paragraph. No back matter (sample ends mid-scene). Orchestrator: show the first 60 paragraphs and ask the model for the start index.
- [x] screenplay: 21 scenes, 570 lines, 62 visual lines, 60.2 min (94%), 12 chapters, no warnings. Written as a compact scene file and converted by a scratch script (IDs and scene numbers assigned automatically, fact `where` found by searching the source). Orchestrator: worth shipping this converter in the screenplay skill; writing 570 lines as raw JSON is slow.
- [x] Fixed in screenplay: a bodiless voice (no outfits) could not speak, because every speaker had to be in the cast with an outfit. Builder now exempts speakers with no outfits; test added; story-format and SKILL updated; changeset.
- [x] casting: 8 characters (`--supporting`), 25 sheets, 21 voices, then round 2 replacing three failed sheets (one: "hooded" fur markings drew a hood; two: a helmet dropped in some panels). SKILL now warns about garment words in body text and items the model drops. Waiting on Tim's picks. Draft uses the first outfit; for the hero that was a bed outfit seen in two scenes, so I used his main one. Orchestrator: pick the outfit used in most scenes.
- [x] Picks recorded for all 8 (a second voice round for the first-person hero and narrator, who share one deeper, gravelly voice). The cat speaks in later books: cast her voice when a chapter gives her lines.
- [x] character-sheet: 7 characters (2 uncast minor characters by three-seed search), 21 calls, scripted from casting-options (identity, seed, casting sheet as turnaround, per-outfit turnaround, edit_image outfit variants, changes-head master for a character who loses his helmet). Orchestrator: this whole step is mechanical once casting is picked; worth a script in character-sheet.
- [x] voice-kit: 18 references, 7 voices, 10 to 16 s each.
- [x] Fixed in story-panels: a first name shared by several characters put all of them in every panel that used the word; an ID with an underscore never matched. Tests added; changeset.
- [x] Found: visual lines that describe a character ("the cat") instead of naming them get no identity in the panel. Rewrote 40 visual lines to name characters by ID. Orchestrator and screenplay SKILL: visual lines must name every cast character by ID.
- [x] storytime bug found: the first render hit the 2-hour background limit at 480 of 508 clips; the rerun deleted all 480 as changed, because the manifest was written only at the end. Fixed (hashes recorded before the batch; tts-voice writes clip then renames), test fails without the fix; changeset
- [x] storytime: 508 clips in 5135 s (about 10 s per line), 12 chapter MP3s, 52.8 min total; verify 499/508 heard as written. 6 likely real misses redone with new seeds: 503/508 after. Left after two tries: L0850 (a name heard as a rhyming word) and L5670 (two words heard as one); the other 3 are whisper spelling only (an abbreviation, a made-up word, a plural). Player rebuilt
- [x] story-panels cinematic: 62 panels drawn. Review: 22 failed (a held animal drawn twice from two layout boxes; "two people" in the count drew a second man beside an animal; unnamed "a cat" drew a random cat; floating game text lettered as gibberish; a neon sign in the setting lettered with character names)
- [x] Fixed in story-panels: count sentence names who is in the picture; touching characters share one prompt; `--accept` keeps checked panels after a wording change. Test and changeset. Story side: named the animal by ID, reworded floating text as blank light, sign in the setting made wordless
- [x] Redrew the 22: 12 passed. The other 10 still had one extra copy of a character after two seeds; 8 fixed with edit_image masks, 1 kept from the first draw (a stray fur patch), 1 keeps a faint ghost of a second cat. First mask pass missed because one-character panels are 1024x576 and layout panels 1344x768; noted in story-panels SKILL.md
- [ ] Orchestrator idea: after drawing, a review pass that lists panels with a doubled character before the human sees them; MOSS doubles figures often when one character is held by another
- [x] story-player: built, 12 chapter pages; headless screenshot of C01 checked
- [x] Human review of the player: chapters 2 to 4 wrong in 12 panels (an animal drawn man-sized or standing on the ground instead of up a tree; a shot out of a window drawn inside the room; a destroyed city drawn with a lit skyline because the setting said "city block" and "fire on the horizon"; the main event of a shot missing; one character's shoes on the animal)
- [x] Fixed in story-panels (not yet committed): a setting under a line ID wins over the scene's; an animal or a character placed apart (branch, window, roof) gets one prompt instead of two standing layout boxes. Tests added
- [x] Prompt experiment on those 12 panels, same seeds, judged against each shot. A, today's prompt with rewritten settings: 6/12. B, a shot description first (framing, who is where and how big, background said positively), short looks, setting last: 8/12. C, as B but each character described once, inside the shot where it is first named: 10/12. The two C misses: a building collapse with a person in the shot (failed in all three), and a held animal with a second face in its fur. Most A and B misses were a character drawn twice; B named each character twice (shot plus look sentence)
- [x] story-panels: build prompts the C way. The agent writes `panels/shots.json` (one frozen frame per visual line), each character gets a short look and short outfit text, the prompt reads style, shot with looks inline, count, background, style words, no-text rule. shots.json is a human review point before any drawing
- [x] Test C with two people in one shot: 5 shots (two goblins, a man and a goblin twice, a man and a rat-man, a man and a woman), no traits swapped; one prompt beat the two-box layout on one and tied on three. Layout boxes removed. Found: a short look that drops build and face words drifts the face (heavier, older), so looks keep every build and face word; a shot needs its own outfit when the moment changes a look (a helmet knocked off), now `{ shot, outfits }`
- [x] Rule for big events in SKILL.md: give the event its own shot, or the character small and from behind (untested; the collapse with a person failed in all three prompt versions)
- [x] Wrote shots for all 62 panels of the DCC story; the main character's look lengthened with his build and face words
- [ ] Human review of the DCC shots, then redraw all 62 panels (about 2 h on MOSS) and check them against the shots
- [ ] Automatic check after drawing: compare each panel with its shot (figure count, size, place, lettering) and list flagged panels first for the human

Build order:
- [x] Shared format: `skills/writing/screenplay/references/story-format.md` (story.json is the truth; scenes live inside it; line IDs in steps of 10; emotion + intensity; casting-options.json schema; project.json sketched)
- [x] screenplay: SKILL.md, build-screenplay.mjs (validate, Fountain, story.script, chapters.json), 16 tests, docs, READMEs, plugin.json, changeset
  - [x] Eval 1 (workflow, 3 Sonnet authors + 6 reviewers; a public-domain short story, fictional news, fictional blog): scores 4-5. Fixed: quote fidelity (builder now checks quotes against source.md, allowing speech tags and spelled-out numbers), digits and lower-case starts warn, silent visual lines warn, emotion budget warns, short last chapter merges, chapter bounds include visuals, look changes (`changes_head`), attribution and naming of real people, first-person sources, visual lines as one still moment
  - [x] Eval 2 (same 3 sources): scores 4-5; emotion budget and quotes held. Found: "within a quarter of the source" misread as 25% length (the story cut to 31%); quote excerpts unclear; reveal panels shown early; outfit sentences contradicted in-scene changes; dangling "One..." after cut setups; soft lines marked heightened. Fixed: 75-125% length rule with builder % and warning; quote = whole sentences; reveal and stand-alone visual rules; facts = body and face, outfits true for whole scene; sentence-count and neutral-heightened warnings (18 tests)
  - [x] Eval 3 (short story only): fidelity 5, downstream 4. Fixed: chapter breaks now balanced by a log-ratio cost (was a 0.9 min last chapter); warnings for lines under 12 characters, abbreviations, garments seen but missing from outfits, scenes longer than a chapter; rules for habitual-narration staging, indoor outfits, listing only real cuts (20 tests)
  - [x] PDF sources: `scripts/pdf-to-text.py` (PyMuPDF 2.1 via uv; drops running heads, page numbers, watermarks; fixes ligature splits and hyphenated breaks; 3 Python tests), "ff" splits joined by word ending or system word list; docling 2.158 tried on the DCC PDF (Dec 10) and kept the watermark 33 times, running heads 6 times and the "fi" splits, so PyMuPDF stays; front- and back-matter trimming, long-source part-by-part workflow, first-person fiction narrator, bodiless voices (game system, PA)
  - [ ] Commit (ask Tim)
- [x] character-sheet: support outfits with `changes_head` (new master from the identity block instead of masking below the chin); instructions only, not yet run
- [ ] Untested: exaggeration 0.35 and 0.7 (only 0.5 and 1.0 measured); test when storytime is extended
- [x] tts-voice: `--exaggeration`, `--cfg`, `--temperature`, `--seed`; `--batch` (JSON/JSONL jobs, model loaded once, skips finished, JSON line per job); ships its own `chatterbox-run.py`, so the external `generate.py` adapter is no longer needed. Tested live (whisper exact on 4 clips, resume, bad ref, default voice) and storytime regression passed
- [x] voice-kit (media, model-invoked): story.json emotions + casting-options.json chosen voice (or `--voice slug=Id`) -> `voices/<slug>/<emotion>.wav`, `voice-kit.json`, `voices/index.html`. 4 tests. Live on the test story: 11 refs, whisper exact, no steering read aloud; excited +38 Hz, sad 36% slower
  - [x] Tim listened (Dec 10): all moods good except warm, which sounds the same as neutral in every voice
  - [x] Warm fix: Tim picked C, "[say with deep warmth and kindness, as if comforting a dear old friend]", from 3 stronger steerings (Desmond, Luna, Ronald, each cloned by Chatterbox). STEERING and SKILL table updated; test-story warm refs remade
- [x] storytime: `scripts/render-story.mjs` voices a story folder (voice-kit reference by emotion, exaggeration/cfg from intensity, seed from line ID, one `tts-voice --batch`), reuses clips until a line changes, joins chapter MP3s sample-exact, writes `timeline.json` (lines and panel starts), `--verify` (whisper, numbers ignored) and `--redo`. 6 tests. Live on test-story C01: 52 lines in 563 s, 5.4 min MP3, 17 panels timed; verify 49/52 then 50/52 after one redo; the 2 left are whisper mishearing a name and homophones
  - [x] Tim listened (Dec 10) to test-story C01 with the new warm: "pretty good" (test story kept private, not committed)
- [ ] story-panels + story-player, thin end-to-end slice on one short story
  - [x] story-panels: `panels/identities.json` (picture-ready base per character, per-look bases for `changes_head`, per-scene settings; from character.md when present), prompt = style + setting + line + identities + outfit; 2 characters use a layout image; `--trial --scene` draws 5 styles + picker page; `--aspect 9:16`; redraws only changed prompts; gap warning over 60 s. 6 tests
  - [x] story-player: per-chapter static pages (scene, panel, lines), sticky audio bar, highlight + auto-follow, click to seek, Follow button after manual scroll, prev/next and index. 2 tests; headless screenshot at 1280 and 500 (no overflow)
  - [x] Test-story S01 style trial: first pass drew the lead twice (illustrated, comic, manga), lettered a garbled caption (comic) and coloured the manga. Fixed: people count placed before the action, stronger no-text line, comic worded without "comic book panel", manga made greyscale after drawing, `--reseed` and `--styles` for redraws. All 5 styles clean
  - [x] Tim picked cinematic (Dec 10)
  - [x] Drew test-story C01 cinematic: 17 panels; 15 right first time. Fixed: a surname shared by two characters put one into an empty-room panel (now only ID, full name, first name or an unshared name word count); "no signs with writing" dropped when a line says what a sign reads. Left: a too-modern car out of focus in L0460
  - [x] Player built with art and audio; headless screenshots of chapter and index pages
  - [ ] Tim to try the player in a browser (playback sync not yet tested by a person)
  - [ ] Found: a surname in a slug line read to the model as an adjective; identities copied from facts read as lists. Both handled by the agent editing identities.json (settings and bases)
- [x] casting (media, model-invoked): `scripts/casting.mjs` --plan (draft.json: 5 actor slots per main character, 3 voice slots per speaker, casting line), agent fills labels/identities/Inworld IDs, --render (round recorded first, Inworld samples, MOSS turnaround sheets, resumable by draft hash), --pick (label found in any round; chosen.round stays voice-kit compatible), --page (big labels, click builds the chat sentence, earlier rounds folded). 8 tests, docs, READMEs, plugin.json, changeset; schema in story-format.md
  - [x] Live on the test story (lead + narrator): 5 sheets at 17 s each, all one person in 6 panels, no text, clearly different actors; 6 voice samples. Misses: one small beauty mark not drawn, one pompadour weak
  - [x] Tim picked (Dec 10): narrator voice A (Desmond); lead actor Odette, voice Niamh (C). `--pick --voice` now also takes the Inworld name
- [x] character-sheet: take chosen actor (identity word for word, its seed, casting sheet as default turnaround), one turnaround per outfit; instructions only, not yet run
  - [x] Ran on the test story lead from Odette: master, casting sheet as home turnaround, street turnaround and street outfit edit (head unchanged), new masters and turnarounds for the 2 haircut looks; 9 MOSS calls at about 17 s. Found: dropping the hair sentence lost the actor's auburn colour; fixed by keeping the colour in the outfit sentence (rule added, redrawn, matches)
  - [ ] Test story: the lead's voice changed (Luna to Niamh), so her voice kit, C01 dialogue and panels (new face) are stale; remake on Tim's go
- [ ] story-video
- [ ] graphic-novel orchestrator
- [ ] Per skill: fresh-agent eval, docs page, READMEs, plugin.json, changeset, validate
- [ ] Run the whole pipeline on `~/Downloads/dcc-sample.pdf` (Dungeon Crawler Carl sample, copyrighted: private outputs only, never committed or published). Extraction checked: 46 pages, about 10,100 words (about 67 min read aloud), front matter to cut before the dedication; first-person narrator (Carl) and a game-system voice

# character-sheet skill

Source: AI Samson, "360 Character Reference Prompts", delightfuldesignstudio.com (GPT Image 2.5 + Seedance). Adapt the still-image steps to MOSS; rewrite in our own words.

- [x] Fetch source page (url-to-markdown failed: no Playwright; used web-fetch agent, paraphrase only)
- [x] MOSS tests: master, one-prompt sheet, labelled layout sheet, seed determinism, side words, outfit edit, fox, expressions, two-character scene
- [x] SKILL.md + references (prompt templates, character file)
- [x] End-to-end script route (624x944 master, outfit edit)
- [x] Sonnet eval on test story; fixed 5 gaps; side-view facing fix retested
- [x] agents/openai.yaml, bucket README, top README, plugin.json, docs page, changeset
- [x] Validate: plugin validate (same pre-existing CLAUDE.md warning as HEAD), em-dash check, link-skills.sh
- [x] Committed to main (Tim, 2026-12-10)

# explainer-video skill

Decisions (2026-11-20): Remotion + three.js only; no image/video models, no Seedance/Higgsfield, no license text. Styles from AI Samson's Claude Video Prompt Library, rewritten in our own words; image-keyframe styles rebuilt as code-drawn. Narration: kokoro-js; word timings: whisper.cpp via @remotion/install-whisper-cpp. No style given: ask user to pick one or more; several styles render side by side.

- [x] Transcript + prompt library captured (scratchpad)
- [x] Branch `add-explainer-video`
- [x] Remotion template (aspect/fps/duration props, timeline, captions, audio tracks)
- [x] scripts: new-project, narrate (TTS + word timings), synth (music + sfx WAV), compare (side-by-side)
- [x] Smoke test: scaffold, narrate, synth, render SVG + three.js + ShaderPass styles, compare (24 s for 3 films + compare)
  - found: @react-three/postprocessing EffectComposer renders black under Remotion -> wrote lib/FilmPass.tsx, dropped the deps
  - found: whisper token-level output is word pieces -> align script words to whisper letter stream
  - found: peak-normalised music sat ~11 dB under voice -> RMS-normalise music and voice to -18 dBFS
- [x] Re-test scaffold from clean template: 16:9, silent mode, estimate timings, tsc, compare (1920x596)
- [x] SKILL.md + references (script, kit, techniques, audio)
- [x] Style catalogue + 21 style files (2 by me, 19 by 3 subagents)
- [x] Review style files: sections, score vocabulary, anchors, fonts, banned names, 9-word overlap with source (spec fragments only)
- [x] agents/openai.yaml, bucket README, top README, plugin.json, docs page, changeset
- [x] Validate: plugin validate (same pre-existing failures as HEAD), em-dash check, link-skills.sh
- [x] Step 10: after every finished render, ask to delete node_modules (recommended); reinstall before changes
- [x] Committed to main and pushed (98339be), no PR
- [x] Behavioural eval: two subagents built cut-paper-collage and flat-vector-science from their style files (tire explainer); both passed still checks

# Tire-change explainer (2026-11-20)

Project: ~/wrk/explainers/change-a-tire, 9:16, medium (~45 s), styles cut-paper-collage + flat-vector-science.

- [x] Styles, aspect, length picked by Tim
- [x] Fact-check steps (AAA, Firestone, Michelin, KBB, The Drive, TrueCar, Progressive, O'Reilly)
- [x] Scaffold + install
- [x] script.json, shots.md, narrate
- [x] Build cut-paper-collage scene + score (subagent), stills checked
- [x] Build flat-vector-science scene + score (subagent), stills checked
- [x] Render films + compare, ffprobe checks, report

# Design skill from Ben AI video (2026-11-29)

Source: https://www.youtube.com/watch?v=6JkQlMufzGE ("Claude Design 2.0 is Unbelievably Good", Ben AI). Transcript + description in scratchpad.

- [x] Transcript (youtube-transcript-api; yt-dlp subs got 429) and description
- [x] Survey 11 linked sites (subagent); Refero checked by hand
- [x] Review links with Tim one by one (decisions below)
- [x] Scope: 4 separate skills (design system, landing page, product demo, social images); no motion/video-edit skill
- [x] Names, buckets, invocation: design-system + landing-page in new design/ bucket; social-images + product-demo in media/; all four user-invoked. Shared routing as gen-media (model-invoked, media/)
- [x] Extract narrate into media/narrate (model-invoked); explainer-video tools/narrate.mjs is now an adapter; template drops kokoro-js and install-whisper-cpp
  - tested: narrate setup + whisper run (35 s cold, 5 s warm), --silent, --estimate, bad voice; explainer-video scaffold, adapter narrate, tsc, stills, full render (aac, -20.2 LUFS)
  - found: loading transformers via require gave the CJS build, so env.cacheDir missed kokoro's ESM instance; loader now picks the ESM entry
- [ ] Test: Claude in Chrome gets past Cloudflare on Lapa Ninja and Product Hunt, and Refero search works in the browser (no browser tool in this session)

Link decisions (2026-11-29):
- Refero Styles: main reference source for design systems (shortlist 3-5, user picks, mix, write DESIGN.md)
- Fontshare: primary font source via api.fontshare.com/v2 (fonts + css); ban AI default fonts unless the brand uses them. ITF license text not read (JS page)
- Fontjoy: human link in docs only
- Lapa Ninja: agent uses it through a real browser (Cloudflare blocks curl)
- 21st.dev: Tim has a free account, logged in on Brave or Chrome; agent browses .md pages, copies code in the browser (2/day free)
- Impeccable: Tim installs the plugin; our skills write its DESIGN.md format and call its audit/critique
- Product Hunt: browser only (no MCP)
- Product Video Examples: browser, if Tim is signed in
- Meta Ad Library: human link in docs only
- Whisper: via the extracted narrate skill
- HyperFrames vs Remotion: user picks per run in product-demo
- Higgsfield: not used. Free first (moss-image) unless the user asks; then kie.ai (official skill, KIE_API_KEY) > poyo.ai (MCP api.poyo.ai/mcp, POYO_API_KEY) > fal.ai (MCP + fal-ai-community/skills). No spend guard
- [x] Write SKILL.md + references for design-system, landing-page, social-images, product-demo, gen-media, narrate
  - scripts tested: fontshare.mjs (list/css/embed; API serves one family per request), social.mjs (render exact sizes with Chrome, picker)
  - DESIGN.md skeleton lints clean with @google/design.md@0.4.0 (one expected orphaned-token warning)
- [x] agents/openai.yaml, design/README.md, media README, top README, plugin.json, CLAUDE.md bucket list, 6 docs pages, 2 changesets
- [x] Validate: plugin validate (only pre-existing DS_Store, icon, root CLAUDE.md findings), em-dash check, relative links, link-skills.sh
- [ ] Behavioural evals of the four user-invoked skills (not run)
- [ ] Commit / PR (not asked yet)

# story-coach skill from David Perell video (2026-11-29)

Source: https://www.youtube.com/watch?v=DqloN2XSs_g ("How To Become a Disgustingly Good Storyteller", Sweat Equity with David Perell). Transcript in scratchpad (youtube-transcript-api; yt-dlp subs got 429).

Decisions: model-invoked, writing bucket; coach mode before a draft, editor mode on a draft; uses: exec-team topic intros and blog posts.

- [x] Transcript and distillation (19 techniques), talked through with Tim
- [x] SKILL.md + references/techniques.md
- [x] agents/openai.yaml, bucket README, top README, plugin.json, docs page, changeset
- [x] Validate: plugin validate, em-dash check, link-skills.sh
  - plugin validate --strict: same failures as HEAD (.DS_Store files, 1 manifest warning)
- [x] Behavioural check: coach and editor runs on a sample exec memo
  - Sonnet editor run on a flat 251-word memo: 7 findings, quoted passages, no inventions. Haiku coach run on a topic: point first, 3 questions, no prose.
- [x] Committed to main (Tim, 2026-12-10)

# brave-browser skill (2026-11-29)

- [x] SKILL.md, agents/openai.yaml, docs page, READMEs, plugin.json, changeset, eval case
- [x] plugin validate (non-strict passes; strict fails only on pre-existing .DS_Store, root CLAUDE.md, icon), link-skills.sh
- [ ] Live check: "test in Brave" in a fresh session, after the Brave extension is named "Brave"

# inworld-tts v2 (2026-11-29)

Decisions: move the skill from `~/.agents/skills/inworld-tts` (plain folder, not in git) into `skills/media/inworld-tts`; default model `inworld-tts-2` (1.5 models are deprecated); key from `INWORLD_API_KEY`, never in a file.

- [x] Read TTS-2 request fields (deliveryMode, audioConfig, synthesisContext) and voice list paging
- [x] Copy skill into the repo; drop the hard-coded key
- [x] Rewrite script: env key, TTS-2 default, 2,000-char chunking that carries steering tags, `--refresh-voices` full cache, offline `--list-voices` filters
- [x] Refresh `references/inworld-voices.json` from the live API (411 voices)
- [x] Rewrite SKILL.md (Key Voices from live tags, steering, pricing, no dead skill links), EVAL.md, agents/openai.yaml
- [x] Bucket README, top README, plugin.json, docs page, changeset
- [x] Live test: short line, long text (chunked), wav, steering tag, missing key, bad voice
  - found: `--refresh-voices` stopped on the old list-format cache; it now reads the old file directly
  - checked: 2,096-char text in 2 chunks, 183 s MP3; whisper heard the last sentence and no tags
- [x] Validate: plugin validate, em-dash check; replace the old folder with a symlink via link-skills.sh
- [ ] Tim: put `INWORLD_API_KEY` in the shell environment (Keychain line suggested)

# filmmaker skill series (started 2026-12-10)

Goal: a general storytelling and AI-video prompt suite. Skills live in `media/` and compose with the media and writing skills (screenplay, character-sheet, casting, voice-kit, story-panels, gen-media). Do not edit those skills for this yet; note what they would need.

Source: AI Samson, Model Wife (prompt pack, production site, video 9oCppy1gZpo). Library: `skills/media/filmmaker-library/`. Local-only copies (video, captions, transcript, site text, reference images, films) in `~/wrk/filmmaker-sources/`.

Decisions (Tim, 2026-12-10):
- No `filmmaker/` bucket: skills go in `media/`; the library is `media/filmmaker-library/` (not a skill).
- Commit the prompt pack. The creator's video is his IP: learn the method and prompt structure, make original films; never reuse his characters, story, dialogue or look.
- First skill: `film-bible` (feeds character-sheet and casting). Then shot prompts and a cut review.
- Engines: MOSS (images) and Chatterbox (voices) for now; ComfyUI on Compy-z13 (Windows, 128 GB, Blender) for video; sometimes cloud video named at the time, so keep video generic. gen-media is the cloud start and could list local models too.

- [x] Fetch the prompt pack (site refuses curl; read from the DOM in the T3 incognito browser). 18 prompts, verbatim, SHA-256 checked against the live page
- [x] Video and the creator's captions via yt-dlp (first try 403; tv/web_safari/android clients worked); captions punctuated, so no local transcription; `transcript.md` by chapter
- [x] Production site found from a frame at 10:30 (`model-wife-v4/`, six pages); text and media saved locally
- [x] Palette hex codes from the frame at 4:42, checked by pixel sampling
- [x] Library: prompts.json, prompts.md (generated), process.md, README
- [x] Commit the library
- [x] film-bible (media, model-invoked): idea or notes -> `bible.json` (characters with want, fear, contradiction, locked details, outfits; world: location, light, colour with palette, objects, camera, never, influences kept out of prompts; story spine: want, obstacle, turn, cost, three sentences, care-first moment, moves, beats; production engines) -> `bible.md`, `world.txt`, `constants.txt`, `treatment.md` for screenplay
  - [x] SKILL.md, references/bible-format.md, original worked example (The Last Lamp), scripts/build-bible.mjs (writes bible.md, world.txt, constants.txt, playbook.txt, treatment.md, story-characters.json), 12 tests. Writing the example caught two world-rule breaks the builder cannot see (warm stove light on faces, a green shirt outdoors); the read-through checklist now names both
  - [x] openai.yaml, docs page, media README, top README, plugin.json, changeset, `npm run test:film-bible`; validate shows only the 6 warnings that were there before (CLAUDE.md at root, no icon, .DS_Store)
  - [x] Fresh-agent eval: Sonnet on a full idea (0 errors, 0 warnings, read-through clean; checked its files), Haiku on a thin idea (three premises, no files). Fixed: placeholder text warning (13 tests); premises never reuse the worked example. Recorded in .agents/skill-evaluation.md
  - [x] Committed (Tim, Dec 10): d69bad3 story-panels + story-player, 120c46f film-bible, on branch `filmmaker`
  - [x] Image route on Compy-z13 noted in SKILL and docs as untested (MOSS local MCP or ComfyUI; Tim installing MOSS there)
- [x] shot-prompts (media, model-invoked): bible.json (+ story.json) -> shots/shots.json -> per shot a start-frame prompt and a video prompt (form line, numbered beats, quoted dialogue with delivery, closing world line, sound line, cast constants led by look tags, six world rules), manifest.json (frame, reference sheets, earlier clips as voice refs), shots.md; stills-first, test-one-shot order; engine-neutral
  - [x] SKILL.md, references/shots-format.md, example story folder (The Last Lamp, 8 shots, 0 warnings), scripts/build-shots.mjs, 9 tests
  - [x] Found while writing the example: constants led by a name ("Mara:") mean nothing to a video model, so they now lead with the look tag; a push-in broke the example's own camera rule
  - [x] openai.yaml, docs page, READMEs, plugin.json, changeset, test script, validate (same 6 old warnings)
  - [x] gen-media: ComfyUI on the user's GPU machine listed as a free local engine for images and video; asks which workflow; untested
  - [x] Fresh-agent eval, Sonnet and Haiku on the Lit Window bible: both 0 errors, 0 warnings, nothing generated. Fixed: tags over 12 words now warn and actions must reuse the exact tag; the test shot must be medium or closer. Recorded in .agents/skill-evaluation.md
  - [x] Commit
- [x] cut-review (media, model-invoked): timecoded notes against the bible, four real notes, one top fix, the one-prompt fix list
  - [x] scripts/prepare-cut.mjs (frames every 2 s plus one after each cut, 3x3 contact sheets with a legend per sheet since local ffmpeg has no drawtext, cuts mapped to shots or by length, word-level whisper.cpp transcript matched to the script), scripts/build-review.mjs (notes.json and versions.json checks, fix-list.txt, notes.md, versions.md), example review (The Last Lamp v2), 14 tests
  - [x] SKILL.md, references/review-format.md, openai.yaml, docs page, READMEs, plugin.json, changeset, `npm run test:cut-review`; validate shows only the old warnings
  - [x] Live run: 20 s cut from 4 MOSS frames with planted faults; fresh Sonnet and Haiku agents both caught them. Fixed: lines for shots outside the cut, names in notes, several notes on one regenerated shot; whisper segment times (now word-level). Recorded in .agents/skill-evaluation.md
  - [x] Run on a real video cut (Dec 11): five MiniMax H3 clips and two Chatterbox lines, 26 s, at `~/wrk/film-tests-from-compy/video/last-lamp/`. 4 notes and the build worked; prepare-cut placed a line 2 s early when whisper stretched several words, fixed. Lip sync and music still need the human
- [x] gen-media lists ComfyUI on the user's GPU machine as a local engine (done with shot-prompts)
- [x] story-format.md (screenplay's shared format, writing bucket): add rows for `bible.json`, `bible.md`, `world.txt`, `constants.txt`, `playbook.txt`, `treatment.md`, `story-characters.json` (film-bible), `shots/` (shot-prompts) and `review/` (cut-review). Tim cleared it (Dec 10)
- [x] On Compy-z13, stills (Dec 10, delegated agent): ComfyUI 0.46 runs MOSS-Image natively (best, 4/4 frame and turnaround, about 3 min per image), Z-Image Turbo (about 35 s, 3/4), WAI-illustrious v8 and Illustrious-XL v2 (2/2, poor for film). API workflows and `run-workflow.mjs` in `C:\Users\butters\wrk\film-tests\2026-12-10\`. Tim saw the results Dec 11 (copies in `~/wrk/film-tests-from-compy/`)
- [x] Engines per job (Tim, Dec 11): no fixed engine for realistic work, compare MOSS and Z-Image; Illustrious only for manga and anime. Tested: MOSS beat Z-Image on all 8 blind-scored items (sheets 3.61 vs 3.17, frames 4.10 vs 3.45) at 5x the time; the distill LoRA hurt plain Z-Image (kept only for stacking); WAI v8 wins manga and anime, Z-Image wins western cartoon and the 3D animated look; Illustrious-XL v2 lost everything
- [x] gen-media: `scripts/comfyui-run.mjs` (titled nodes, upload, wait, save, media.jsonl; 4 tests), `comfyui/workflows/` (moss-image, moss-image-edit, z-image-turbo, z-image-turbo-distill-lora, illustrious-anime) and `comfyui/README.md`, each run with the runner on Compy-z13 (branch comfyui-workflows, merged); shot-prompts and film-bible point at it
- [x] Tim (Dec 11): Illustrious-XL v2.0 deleted from Compy-z13 (6.5 GB freed; WAI v8 is the only checkpoint now); no turnaround-wording retest; no more reference-image rounds
- [x] On Compy-z13: video through ComfyUI (Dec 11). `minimax-h3-i2v` (4-step LoRA, about 25 min per 5 s clip at 1344x768, 11 at 960x544, nearly all 128 GB) and `minimax-h3-i2v-20step` (less brightening) in gen-media. 2 of 5 clips good, 2 usable, 1 failed in its last second (light flare)
- [ ] Tim: watch `~/wrk/film-tests-from-compy/video/last-lamp/cut/last-lamp-v1.mp4` cold and add your notes (mouths, sound, pacing) before any regenerating

# Voice library: language subfolders (2026-12-14)

Tim: references in a voice's other languages go in `<source>/<voice>/<lang>/`, listed and resolved like any reference.
- [x] inworld-tts: `--reference V --language ja` uses a built-in script per language, writes `<V>/ja/`, passes the language to Inworld; top-level card language is the script's language, `native_language` the voice's
- [x] tts-voice voice_library.py: scan `<voice>/<lang>/`, list as `inworld/V/ja`, `path` takes `--lang` or SOURCE/VOICE/LANG; no `--lang` keeps the top-level folder
- [x] Tests for both; run all voice tests
- [x] Docs: voice-library.md, both SKILL.md files, docs/media pages, changeset
- [x] Move the four `script-324a83ae/` Japanese sets to `ja/`; check they read as library hits
- [x] boardfun docs/voices.md: new paths; commit docs/voices.md and docs/README.md
- [x] Commit skills repo

# Voice library: listening page and casting catalog (2026-12-14)

Tim: the one-off scripts that made `voices.html` and `inworld-voices.yaml` become skill commands.
- [x] tts-voice: `voice_library.py page` writes `<library>/voices.html` (every row, eight moods, filter box, grouped by `used_in`)
- [x] inworld-tts: `--catalog [PATH]` writes the casting catalog YAML (default `<library>/inworld-voices.yaml`), locales chosen with `--lang`, moods already in the library per voice
- [x] Tests for both; run the voice tests
- [x] Docs: both SKILL.md files, voice-library.md, docs/media pages, changeset (mention the cache refresh)
- [x] Regenerate both files with the new commands; compare with the one-off output
- [x] Commit skills repo

# Chatterbox short phrases (2026-12-15)

Tim: Chatterbox does badly on 1-2 word lines. Find what works; fall back to Inworld, or render a longer line and cut the phrase out.

- [x] Baseline: 14 short phrases at Inworld (Ashley, Alaric; neutral, angry). Whisper with 1 s padding hears 54/56.
- [x] Chatterbox round 1 (372 clips): raw 1 word 35/96, 2 words 42/72, 3-4 words 27/36; carrier before 111-112/112, after 61/64
- [x] Round 2 (136 clips): carrier on 3-4 words and comma phrases; raw 5-6 words 21/24
- [x] Cut rule: longest pause (173/176); the text-ratio rule failed on commas (53/64)
- [x] tts-voice: short_lines.py, carrier in chatterbox-run.py, --short auto|carrier|raw, tests
- [x] storytime: 4-word threshold, Inworld route (fallback and --short inworld), trimmed padding, verify pads clips and flags extra words, tests
- [x] Live: tts-voice single and batch, storytime story folder with carrier and with --short inworld (97 characters billed), all verified
- [x] Docs: tts-voice, storytime, voice-kit, inworld-tts SKILL.md and docs pages; changeset
- [ ] Tim: listen to the carrier cuts against raw and Inworld (listening page in the scratchpad); whisper cannot judge prosody
- [ ] Commit (only the short-line files; set-sheet and decepticon work in the tree belongs to another session)

# check-usage skill (2026-12-17)

- [x] Manual run in Ardia: Claude (usage + billing), ChatGPT (usage + billing), Gemini (usage + Google Play subscriptions)
- [x] SKILL.md, references/providers.md, agents/openai.yaml
- [x] Bucket README, top-level README, plugin.json, docs page, changeset
- [x] link-skills.sh, plugin validate, em-dash check
- [x] Fresh-agent dry run of the skill
- [x] Dry-run fixes: dates by command not mental arithmetic (Sonnet put a reset a day late), local time zone, leave out ChatGPT connected-app caps, Google One plan name spans lines
- [ ] Plans not seen yet: Claude Pro/Max meters, ChatGPT Plus/Free, Gemini free, app-store and Workspace billing

# Bloodshot skill and explainer engine (2026-12-27)

From the gistschool session (T3 thread 1844a4e1). Bloodshot as its own skill, as a fourth explainer-video engine, and Gist School's styles rebuilt in it. Test films in `~/wrk/bloodshot-styles/`, never in this repo. gistschool folder is read-only.

- [x] Engine facts: film source outside the clone, cwd for media, custom Metal kernels, grade bypass, fonts, 2D speed
- [x] Why captions fail lint, and a caption part that is clean; the 0.05 s early caption at a cut; the background-noise jumps in the audio check
- [x] `skills/media/bloodshot/`: SKILL.md, scripts (setup at the pinned commit, new, build, lint, stills, render, qa), kit, references, tests
- [x] Looks: Mono Motion Graphics, Ink and Toon, Painted, Tabletop miniature; each with a sample clip beside the original, and render speed
- [x] Optional: map-desk and toy-brick tested at 3 s (better light, 15 to 16 times slower than Remotion, so they stay there)
- [ ] cartoon-3d not built in Bloodshot: flat drawn characters on cards suit Remotion better
- [x] explainer-video: references/bloodshot.md, media script, engine in SKILL.md and styles/README.md, style files for ink-toon, painted, tabletop-miniature
- [x] One short film through the whole explainer route: narration, word-synced captions, sound, flash check passes
- [x] Fresh-agent run of the bloodshot skill alone
- [x] openai.yaml, docs pages, READMEs, plugin.json, changeset, link-skills, tests, validate, no em-dashes
- [x] Commit; report Changed, Found, Human Answers Needed
- [x] Speeds beside the Remotion originals on the same Mac: ink-toon 10 against 23 frames a second, painted 5 against 23, mono 238 against 56. ink-toon and painted therefore render in Remotion by default, with a Bloodshot look on request
- [x] Fixes from the fresh-agent run: shell function, `-o`, films with no voice, fonts, `Sky` fields, `on_frame`, `pop` speck, stills list
- [x] Default engines (Tim, 2026-12-27): ink-toon and painted stay in Remotion; mono-motion-graphics moves to Bloodshot, with Remotion off Apple silicon
- [ ] Tim: move the engine pin past `ee299a0` later (upstream fixed the 2D triangle limit in `b247f6b`)

# pick-browser skill (2026-12-30)

- [x] Find the current rules: only in `~/.claude/CLAUDE.md` under Browsers; Codex has none
- [x] Test blood-browser 0.1.13: static, scripted, 403, 404, sign-in and local pages; `--json` gives status and final URL
- [x] SKILL.md, agents/openai.yaml, docs page, READMEs, plugin.json, changeset, eval case, link-skills.sh, plugin validate
- [x] Dry runs in fresh Sonnet sessions: 403 case passes; scraping still goes to Ardia because of the global rule
- [x] ego lite and Brave removed from the choices (Tim, 2026-12-30); no fallback after Ardia, the agent stops and says so
- [x] T3 Code browser limited to testing the running web app being built in T3 (Tim, 2026-12-30)
- [x] Browsers section of `~/.claude/CLAUDE.md` now points at pick-browser (Tim approved, 2026-12-30); four fresh Sonnet runs passed, one of them a live scrape
- [x] Same Browsers section in `~/.codex/AGENTS.md` (Tim, 2026-12-30); three fresh Codex dry runs passed

# Remove Remotion, Cinetic Studio as the default (2026-12-31)

Tim: Cinetic Studio is the default for new videos; motionmaxxing is better than most of our other styles; take Remotion out of the skills (its licence is a problem) and rely on these two, Bloodshot and HyperFrames.

- [x] Scene kit for HyperFrames (story times, motion, captions, 2D, SVG, shaders, three.js with the film pass) in place of the Remotion template
- [x] Test the kit: one shader style, one SVG style, one three.js style, rendered to MP4
- [x] 18 styles to HyperFrames; ink-toon and painted to Bloodshot, which has both looks ready
- [x] explainer-video: no style named means Cinetic Studio, motionmaxxing second; notes on narration, sound and flashing for both
- [x] synth.mjs and compare.mjs out of the Remotion template; delete the template and new-project.mjs
- [x] narrate: build whisper.cpp from its own source, not through a Remotion package
- [x] product-demo: HyperFrames only
- [x] Docs, READMEs, plugin.json, changeset, memory; tests; routing check in fresh sessions (4 of 4 right)
- [x] Live test of the default route in a fresh session (QWERTY film); six instruction problems found and fixed
- [x] Commit
- [ ] 15 of the 18 moved styles have not been rendered on the scene kit yet: check each one the first time it is used

# viral-storytelling skill (2026-12-31)

Tim: writing and directing belong together and control the film; audio and video production can be left to other skills. Start with a new skill for viral stories, and break nothing we have.

- [x] Check the YouTube package (`yt-*`, gistschool): hooks, outlier research and retention; nothing on building a story or directing
- [x] SKILL.md, references/craft.md, openai.yaml, docs page, READMEs, plugin.json, CLAUDE.md, changeset
- [x] Test: bubble wrap, museum guard and shopping cart, beside versions made without the skill; first version lost on bubble wrap, rules changed, retested
- [x] Routing check in fresh sessions: 6 of 6 when descriptions are visible; 5 of 8 in the normal setup, which shows 138 skills by name only
- [ ] Tim: raise `skillListingBudgetFraction` or turn unused skills to name-only
- [x] Tim judged the test stories: "much better than the default" (2026-12-31)
- [x] Kallaway research (Tim's suggestion): 16 videos read, quotes checked, story techniques added, sales advice left out
- [x] Render both paperclip stories with the same look, voice and engine, so only the story differs: `~/wrk/paperclip-films/{old,new}/out/` (38 s and 45 s). Flash check ok, no black frames, about -14.6 LUFS. Nobody has listened to the sound
- [x] Tim's verdict on the two: the new one is better, but the story was squeezed. The trades were skipped and the fans online first appear when they are angry, so the snow globe costs nothing
- [x] `viral-storytelling`: map the climb before the beats (who carries the hope, every stage, a mood line), and let the stages set the length. `narrate`: a voice and speed for each line
- [x] Full paperclip film with the climb, the fans and the fall: `~/wrk/paperclip-films/full/out/paperclip-full.mp4` (2:38). Every comment in it checked against the blog's feed
- [x] Tim on the full paperclip film: "This is so much better". On @gistvids since 2026-12-31: https://www.instagram.com/gistvids/reel/DhoB2nMBo2K/ (captions raised to clear Instagram's account name)
- [ ] Tim: old and new dragon's dentist in `~/wrk/viral-story-tests/round-2`
- [ ] explainer-video: `hf render` finishes and reports success when the page throws, and the flash check passes black frames; add both checks to `references/directed-film.md` and `references/hyperframes.md`
- [ ] Sister skill for explaining: his seven outlines, four checks for a first line and guess-before-reveal are the starting material (`_Z11mjFh2zY`)
- [ ] Tim: decide on a sister skill for short factual explainers, and whether explainer-video later becomes production only (long factual films: `documentary-story`, next section)

# documentary-story skill (2026-12-31)

Tim approved it after the study of five documentary channels (`~/wrk/documentary-research`): add truth rules to `viral-storytelling`, build a sister skill for films of about 8 to 40 minutes, then delete the raw data.

- [x] SKILL.md, four references, checker with tests (plan, film, new times, reader texts, narrate export), openai.yaml, docs page, READMEs, plugin.json, CLAUDE.md, changeset
- [x] Five truth rules in `viral-storytelling`, tested on one true story
- [x] Fresh-agent runs: Halifax (script), traffic jams (plan, then script), claim check alone; faults fixed
- [x] Routing: 11 of 12
- [x] Raw research data deleted
- [ ] Run the final version once from start to end (the claim check was added after the last full run)
- [ ] Produce one chapter with explainer-video, as a trial for films of 8 minutes or more
- [x] The first three minutes of both test scripts as films (Tim asked for these first): `~/wrk/documentary-films/out`, Halifax 3:24 and traffic 3:00
- [ ] Tim: watch both openings and pick which goes on
- [ ] explainer-video, from these two: a camera that pans over printed lines, crates or barrels fails the flash check; cut or slow the pan. The scene kit has no steam whistle, sea, fire or pencil sounds (added in `~/wrk/documentary-films/shared/synth-film.mjs`)
- [ ] viral-storytelling, from the test: what to do when readers already know a famous story, when they prefer a story outside the named subject, and how moods work in an event of twenty minutes

# unslop-anything skill (2026-12-31)

Tim saw it in a YouTube Short and asked for it here, then for a scan of the whimlabs projects.

- [x] Vendor v4.1.0 with ORIGIN.md, LICENSE, docs page, READMEs, plugin.json, changeset; linked on this Mac
- [x] Scan whimlabs (20 projects, read-only); report kept on this Mac in `~/wrk/reviews/`
- [x] Tim: which whimlabs findings to fix. Phone Ichi only (done, merged into whimlabs `mobile/android-godot-builds` as 18c6483); the other findings are not to be started without asking him
- [ ] Run a full `review` once on a running app (only the detector and a code read have been tried)

# voice-kit on Compy (2027-01-01)

Tim wants the `voice-kit` skill working on Compy, and the story-folder tests passing there.

- [x] Survey: the voice library is already on Compy (86 Inworld entries); no Inworld key; plain `bash` is WSL's outside Git Bash; `python3` is the Store stub outside Git Bash
- [x] `run-script.mjs` in voice-kit, storytime and casting; Python lookup in `inworld-tts.sh`; `npm run test:*` starts Python on Windows
- [x] All tests pass on Compy from PowerShell; voice-kit and storytime from Git Bash too (skipped there: 3 in storytime, 19 in tts-voice)
- [x] A small story on Compy: voice kit from the library (8 references, nothing billed), 8 lines rendered by storytime in 101 s, all heard as written by whisper; changing one line rendered one clip. Copy in `~/wrk/voice-kit-compy`
- [x] Found there: `casting` and `story-player` wrote `\` in page links on Windows; fixed
- [x] Found there: 13 scripts did nothing and exited 0 when started through `~/.claude/skills`, on every machine; fixed, with `npm run test:links`
- [ ] Tim: listen to `C01.mp3` and `voices/index.html` (nobody has judged the sound)
- [ ] Tim: set `INWORLD_API_KEY` on Compy (only for voices or moods the library lacks)
