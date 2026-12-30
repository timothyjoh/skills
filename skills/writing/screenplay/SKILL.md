---
name: screenplay
description: Adapt any written source (a short story, novel chapter, news article, blog post, essay or transcript) into a Hollywood-style screenplay stored as story.json, then generate a Fountain screenplay, a tagged script that storytime can voice, and chapters of about five minutes. Every spoken line gets a stable ID, an emotion and an intensity that pick the voice reference and energy of the spoken line later. Use when the user asks to turn a story or article into a screenplay, script, audio drama script or graphic novel script, to dramatize or adapt a text, to break a story into scenes, or when another skill (graphic-novel, storytime, story-panels) needs story.json.
---

# Screenplay

A written source goes in. A screenplay comes out as data (`story.json`), plus three files built from it: `screenplay.fountain` for people to read, `story.script` for storytime, and `chapters.json`. Later skills read `story.json`: storytime voices each line, story-panels draws the visual lines, and the player and video sync the two by line ID.

Read [references/story-format.md](references/story-format.md) before you write `story.json`. It defines every field and the rules the builder checks.

## Prerequisites

Node 20 or newer, for `scripts/build-screenplay.mjs` (no packages to install). For PDF sources, [uv](https://docs.astral.sh/uv/), which fetches PyMuPDF for `scripts/pdf-to-text.py` into its own cache. Resolve script paths from this skill folder.

## 1. Set up the story folder

Use the folder the user names. Otherwise make `stories/<slug>/` in the current project, where `<slug>` is the title in lower case with hyphens. Save the source text there as `source.md`, unchanged. Write `story.json` directly; keep any helper scripts you write outside the story folder. For a URL, fetch the page text with the host's web tool and save that; if the fetch returns a sign-in page or only part of the text, stop and ask the user for the text.

For a PDF, extract the text:

```bash
uv run -q --with pymupdf==2.1 python -I <skill-folder>/scripts/pdf-to-text.py book.pdf -o stories/<slug>/source.md
```

It drops running heads, page numbers and watermarks, rejoins split ligatures and hyphenated line breaks, and prints what it dropped. Then read the first and last thirty paragraphs of `source.md` and cut what is not the story: title pages, lists of other books, the copyright page, dedication and contents at the front; acknowledgements, adverts and sample chapters of other books at the back. Use `--pages 7-52` instead when the story starts and ends on known pages. A scanned PDF with no text layer gives almost no words; ask the user for a text copy. Books under copyright are for the user's private use: keep the story folder out of public repos and do not publish its output.

## 2. Choose the adaptation

Read the whole source first. Then choose:

- **Fiction** (`kind` fiction): `adaptation` dramatized. Characters speak in scenes. The narrator carries what a camera cannot show: thoughts, time passing, the author's voice.
  - First-person fiction ("I looked up at the doors"): the narrator is the main character telling the story afterwards, so keep the "I" in narration and write the narrator's summary as that character's voice. The character also has their own entry for on-screen dialogue; casting can give both the same voice.
  - A voice with no body (a ship's computer, a game system, a radio announcer) is a character with role `supporting` and no outfits, and speaks its words as `quote` dialogue. It needs no entry in a scene's `cast`, which lists only who is seen. Text that is only seen (a sign, a menu, a status screen) goes in a visual line, and in narration only when the listener needs it to follow the story.
- **Nonfiction** (news, blog, essay, transcript): `adaptation` documentary by default. The narrator carries the facts. Every named person is `real_person` true, private individuals included, and speaks only words the source quotes them as saying (`origin` quote). Put their unquoted views in narration, never in their mouth. Dramatize nonfiction only if the user asks, and even then real people speak only their quotes; invented scenes use invented, unnamed characters.
  - Keep the source's attribution. Where the source says "X said Y", the narrator says that X said it, not that Y is a fact.
  - Name each person in narration before their first quote ("Mayor Dana Oyelaran spoke outside City Hall."). A listener does not hear the visual lines, so an unnamed new voice is a stranger.
  - First-person sources (a blog post, a personal essay): the narrator speaks the author's "I", so write the narrator's summary as the author's own voice (age, gender, manner), and add the author as an on-screen character too, so panels can show them.

Tell the user which you chose in your report. Do not stop to ask.

## 3. Write the cast

List every speaker and every person seen on screen. For each, write `id`, `name`, `slug`, `role` and a one- or two-sentence `summary` that says how they sound (the casting step chooses voices from it).

Every character gets a name, because the name and ID tie them to their sheets, panels and voice:

- **Named later in the source:** use that name from the first scene, even where the text still calls them "a tall stranger in a grey coat". Read ahead to find it. The name only anchors the data; spoken lines still reveal it where the source does.
- **Never named:** invent a short name that appears nowhere in the source ("Wick", "Dace"), so it cannot match an unrelated word. A label such as "Guard Captain" is fine as a name when no other character shares any of its words; two guards named "Guard ..." match each other in every panel.
- Give each name a first word no other character uses, and never a common word ("The", "Old").

For `main` and `supporting` characters, collect `facts` about their body and face from the source (not clothes, history or belongings), each with a short `quote` that supports the whole fact, and `where`. Fill every gap a picture needs (age, gender, build, face, hair, eyes, skin) with choices that fit the setting and period, marked `"invented": true`.

Clothes go in outfits, not facts. Write each costume the story needs as one sentence naming top, bottom, shoes and accessories with colours (`She wears ...`); `character-sheet` makes one sheet per outfit. An outfit sentence must be true for every visual line of every scene it is used in: leave out a state that changes within a scene (a hat taken off, hair let down) and put it in the visual lines instead.

Before you finish the outfits, list every garment and accessory the scene's visual lines show on each character (a hat, gloves, an apron) and check that the outfit sentence names each one; the builder warns when a visual line names a garment that no outfit in the scene has. Outerwear belongs to outdoor outfits: when a character comes indoors and takes off a coat, split the scene or give the indoor part an indoor outfit.

When a character's head or body changes during the story (a haircut, an injury, years passing), write each state as its own outfit with the new look in its sentence, and set `"changes_head": true` on the outfit whose head differs from the first one. Map each scene to the state it shows.

People who are seen but never speak (a diver, a crowd's one face) still need an entry, role `minor`, with an outfit. Add the narrator (role `narrator`) whenever any line is narration. Most stories need one.

## 4. Write the scenes

A new scene starts when the place or the time changes, including a jump to another day, and when a character changes clothes or looks (split the scene at the change). Give each a slug line (`INT. VANCE BAKERY - NIGHT`), a one-sentence summary, and a `cast` that maps each character seen or heard in it to an outfit. A scene with nobody on screen has an empty cast.

Write the lines in story order, numbered in steps of 10 (`L0010`, `L0020`, ...). Keep each scene under one chapter's length (about five minutes, some 700 spoken words); split a longer scene where the moment changes (someone enters, a reveal, a new topic), so the chapters can break there.

**Visual lines** describe what a panel shows. They are never spoken.

- Start every scene with one. Add one wherever the picture changes, including when the narration turns to a different subject, person or place (add that person to the scene's cast).
- Each is one frozen moment: present tense with a verb, who, doing what, where, and one detail that tells the story ("Rosa pulls the last tray from the oven. Smoke curls off the loaves."). No "then", no sequence, no sound, nothing a still image cannot show.
- Name every character in the picture by their ID in capitals (`ROSA`, `HARBOR_MASTER`), never by a description ("the old woman", "the cat"). `story-panels` finds who is in a panel by these names; a character described but not named is drawn from the words alone, with no identity or outfit.
- Each stands alone: an illustrator who reads only this line can draw it. No "again", "the same", or references to earlier panels.
- A panel stays up while the spoken lines after it play, so it must not show an outcome before those lines tell it. Put the visual line for a reveal directly before the spoken line that reveals it.
- Light and time of day match the scene heading.
- Narration about what happens habitually or might happen ("whenever Theo came home", "she would have") does not put a character on screen at a time or place the plot rules out. Show the place or an object instead (the letter-box, the empty stair).
- Invented staging must not contradict the source (an object where the plot says it cannot be, a prop before the source brings it out) or settle what the source leaves open ("the wrong width" must not become "too wide").
- Follow every visual line with at least one spoken line before the next visual line; a panel is shown while the lines after it play, so a visual line with no speech after it is never seen.

**Dialogue** keeps the source's words where it has them.

- `origin` quote means every source word, in order, false starts and repetitions included: "You don't know what a nice, what a beautiful, nice gift". You may drop speech tags ("she said"), change punctuation, end a split quote with a full stop, and write numbers as words. A quote may be one or more whole sentences from a longer speech; dropping words inside a sentence makes it `adapted`. The builder checks quotes against `source.md` and warns on a mismatch.
- Keep the source's dialogue. Cut a spoken sentence only when the scene plays without it, and list every cut piece of dialogue in your report.
- Where the source reports speech, turn it into dialogue (`adapted`). Invent dialogue only to make a scene playable, and mark it `invented`. Use `direction` for a short performance note.

**Narration** keeps the author's best lines word for word, because the narrator is the source's voice. Cut or condense what the pictures and dialogue already show, but keep every setup the story later pays off, and never keep a line that points back ("One was...", "It", "This") to a sentence you cut.

**Length:** by default, the spoken running time is 75% to 125% of the time the source takes to read aloud (its word count divided by 150 gives minutes). A 2,000-word story reads in about 13 minutes, so its adaptation runs 10 to 17 minutes. The builder prints the percentage and warns outside that range. Follow the user if they ask for a shorter or longer cut.

**Every spoken line** is one or two whole sentences, starting with a capital letter, under 250 characters; each is voiced on its own, so a line that continues the previous one sounds broken. Split longer passages into several lines with the same emotion. A line under about 12 characters ("Oh, oh!") renders badly on its own: fold it into the speaker's next sentence ("Oh, oh! Theo, you'll have to look for it a hundred times a day now.") and keep it `normal` or `heightened`. Write numbers, years, times and abbreviations as they are spoken ("forty cents", "nineteen fifty-eight", "six in the morning", "Route Nine", "Mister Pell"); the voice has no text normaliser, and the builder warns on any digit.

**Long sources** (over about 4,000 words, a 25-minute read or more): write the cast first, then the scenes one source chapter or part at a time. Append each part's scenes to `story.json` and run the builder with `--check` before writing the next, so errors are caught while the part is fresh. Keep line IDs rising across parts. Note the cuts for each part as you go, for the report.

## 5. Mark emotion and intensity

Give every spoken line an `emotion` and an `intensity` (vocabulary and numbers in [references/story-format.md](references/story-format.md#emotion-and-intensity)). They set which voice reference is cloned and, with Chatterbox, how much energy it adds, so they decide how the audio sounds.

- Read the cues in the source: verbs ("she sobbed", "he snapped"), punctuation, and what just happened.
- Most lines are `normal`; give each character a normal baseline before raising any line. Use `heightened` for a clear feeling the emotion names, and `intense` only for the one or two moments that turn a scene. A neutral line is rarely heightened, and a scene marked intense throughout sounds shouted.
- Intensity adds energy, not a particular feeling. For quiet grief, use `sad` with `calm` or `normal`; `sad` with `intense` is sobbing. Soft deliveries (tender, sweet, hushed, wistful, deadpan) stay `normal` or `calm`; `heightened` is for feelings that push outward.
- Each emotion a character uses costs one voice reference. Budget: the narrator uses `neutral` and `warm` plus at most one more; any other character at most four. Before adding an emotion for one line, try the character's existing emotion at a higher intensity. The builder warns when a budget is exceeded or an emotion appears on only one line.
- Let the narrator rise only where the prose itself rises.

## 6. Build and check

```bash
node <skill-folder>/scripts/build-screenplay.mjs stories/<slug>/story.json
```

It checks `story.json` against the format and writes nothing when there is an error. Fix every error and run it again. Read each warning and fix it unless you have a reason not to.

A passing build does not prove a good screenplay. Then read `screenplay.fountain` from start to end and check:

- Every event, turn and ending of the source is there, in order, and nothing contradicts it, visual lines included.
- The source's dialogue is present, and every line marked `quote` passed the builder's quote check.
- Each scene starts with a visual line, and a panel could be drawn from each visual line as one still image.
- Every change of clothes or looks has its own outfit and its own scene.
- The emotions and intensities sound right when you imagine the lines read aloud.
- No real person says anything the source does not quote, and each is named in narration before they first speak.

Fix `story.json`, not the generated files, and build again.

Options: `--check` validates without writing. `--chapter-minutes N` changes the chapter target (default 5). `--plain-tags` writes `[SPEAKER]` tags for storytime versions that do not read emotion and exaggeration. `--renumber` renumbers all lines in steps of 10; use it only before any audio or panel exists, because they refer to line IDs.

## Report

Give the folder path, the adaptation you chose and why, the builder's summary (scenes, lines, running time and its percentage of the source, each character's line count and emotions, the chapters), the facts you invented, and every part of the source you cut, dialogue listed piece by piece. List only real cuts, not passages you kept; for a long source, group the cuts by part. Offer the next step: casting the characters, or rendering the audio with storytime.
