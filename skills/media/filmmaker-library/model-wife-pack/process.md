# Model Wife: the process behind the prompts

AI Samson made the short film *Model Wife* with AI video and published the method in three places. This file maps that method stage by stage, in our words, and names the prompt in [prompts.json](./prompts.json) that each stage uses. It is working notes for the filmmaker skills in `media/`, not a skill. Use the method; do not reuse this film's characters, story, dialogue or look.

## Sources

| Source | What it holds | Where it is kept |
|---|---|---|
| [Prompt pack](https://ltx.aifilmmaker.academy/model-wife-pack/) | 18 prompts in four parts. Free to copy, says the page. | [prompts.json](./prompts.json), verbatim; [prompts.md](./prompts.md) is a generated view |
| [Production site](https://ltx.aifilmmaker.academy/model-wife-v4/pack.html) (run sheet, assets, asset pack, upload pack, versions, vertical) | The film bible the agents were briefed from: character and story fields, world references, every cut, what broke, the video-to-video test, YouTube packaging. Seen in the video at 10:30 as the creative brief link. Not linked from the pack. | Raw text, page JSON and 24 reference images in `~/wrk/filmmaker-sources/site/` (local only, not committed) |
| [Video](https://www.youtube.com/watch?v=9oCppy1gZpo), 21:49, 2026-09-21 | The method narrated, with the finished film at 15:18. Sponsored by invideo (Agent 2). | `~/wrk/filmmaker-sources/video/`: 360p MP4, the creator's own English captions, `transcript.md` with chapters (local only) |

Timecodes below (`v 4:17`) point into the video.

## The shape: five stages, each with one rule

The run sheet gives every stage the same shape: one rule, then the method, then what was built. The rules, quoted:

| Stage | Rule |
|---|---|
| Character | "A character is not what they look like. It is what they want, and what they are afraid of losing." |
| World | "Everything you put in the frame tells the audience something. Decide what you want it to say." |
| Story | "Somebody has to want something, and something has to be in the way." |
| Video | "Never describe a shot twice. Generate every frame from the same locked reference." |
| Refinement | "Do not regenerate the film. Find the weakest thing and fix that." |

Each stage also names the old problem and the AI problem (for example: old, design a character; AI, design a character that survives 30 generations). The method answers the AI problem.

## 1. Character (v 0:26 to 2:41)

What to decide first:
- What the character wants and what they fear losing. Then one contradiction. Claudia: "built to be trusted, and can never prove that she is."
- For the other lead, what they want in one line. Samson: certainty that she is safe.
- A minor character gets a job in the story, not only a look. The dog has no lines and carries the ending.

How the look is locked:
- Cast a real person. Photograph them; attach one photo as the likeness reference. The "where the likenesses came from" section shows the source photo beside each sheet.
- Make one master reference sheet per character. Every shot is generated from the sheet, never from another shot.
- Prompts: `character-sheet-original` (the template on screen at v 2:10, 6 panels), `character-sheet-claudia`, `character-sheet-samson`, `character-sheet-robot-dog` (5 panels in a row: face close up, then front, back, left, right).
- `character-constants`: one line per character plus world and sound lines, pasted under every scene prompt.

What went wrong, and the lesson (asset pack, rejected takes):
- Chrome plating read as a costume, not a body.
- A face from text alone was "not anybody in particular". A man with no photo behind him came out generic.
- Describing her body as a linen dress gave a woman in a dress. Clothing also helped her pass a safety filter, but it broke the premise. The fix was to write the body as explicitly robotic: "She wears no clothing. The armour is the body."
- A reference picture that looks like a real animal gives a real animal. Say "clearly a machine and never a real animal".
- Close-up takes were judged on one quality: "softer" read as pleading, "colder" read as nothing. The kept take is "calm, not pleading".

## 2. World (v 2:41 to 5:14)

A world is five things that agree with each other: location, light, colour, objects, camera. Plus one list of things that never appear.

- Write each as one or two sentences. Paste all six, word for word, into every generation. Prompts: `world-all` and the six single rules `world-location` to `world-never`.
- Fix the palette as named colours with hex codes (on screen at v 4:42, values checked by pixel sampling): Dark Forest Green `#1D4A35` ("the wet jungle, every frame"), Papaya Orange `#F0701E` ("the one accent, cut fruit"), Concrete Grey `#BDBAB1` ("the house, washed and matte"). One accent colour, once per frame.
- Pick recurring objects as motifs (orange flowers, cut fruit, standing water). They carry meaning between shots.
- Name the films borrowed from and what was taken from each: Ex Machina, Blade Runner, Enter the Void, Wes Anderson (the cage, the water, the corridor, the symmetry).
- Make reference images for each of the five ingredients (four images each) and a grade reference with film grain. These become the visual half of the world; the sentences are the written half.
- The asset pack lists an earlier world version (single window light, 35mm grain, timber, "no screens except his workstation"). The prompt pack has the later one (rain, open walkways, no glass). Worlds are revised too.

## 3. Story (v 5:14 to 8:16)

- Premise: somebody wants something and something is in the way.
- The asset pack fills in four fields. Want: certainty that she is good. Obstacle: any behaviour she performs could be strategy. Turn: she offers the one proof he did not expect, her own deletion. Cost: he gets certainty at the moment it becomes useless.
- The whole film in three sentences: "A man asks his android to prove she is safe. She says the only proof is to delete herself. She does it."
- Five moves: he builds her; he cannot tell if she is safe; he tests her; something tries to hurt him; she passes, and that is the horror.
- Make us care before the stakes ("save the cat"). Here: Claudia playing gently with the dog. The run sheet says this is one technique for the principle, not the rule itself.
- Eight storyboard beats, each a still with a two-word name and a line: she works, he tests, the question, the demand, the answer, he refuses, she touches him, the proof.
- Size it: version three ran 1:49 with ten lines of dialogue. Iterate the story from rough blocks to detail ("refining our story out of marble", v 7:03).

## 4. Video (v 8:16 to 13:43)

Working order, five steps:
1. Lock the world and the cast into the project before asking for any frame (world sentences, character sheets, story).
2. Stills for every beat. Put them in order and watch them as a slideshow: "look at the film before it exists". A broken story is cheap to fix here.
3. Animate one shot only. Check that the look and the likeness survive motion (his test shot did not look enough like him, so the sheet went back for changes).
4. Generate the rest, each shot from the same references. "The prompt changes, the reference never does."
5. Transform instead of regenerating: regrade, swap the room, replace an object, extend a shot.

Production rules as a playbook (`playbook`): standing rules for every generation, including the video model (Seedance 2.5), format (1080p, 16:9, 24 fps), the character and world locks, and the bans. A playbook is standing rules, not a saved prompt.

Agents (the video uses invideo Agent 2; the roles carry over to any agent setup): a director agent that holds the creative brief (the production site link), a storyboard agent (stills per beat), a music agent (score), a titles agent (title card, credits, the in-film UI for the alignment tests), a continuity agent that checks output against the rules. "An agent is not a prompt box. It is a worker that already knows the project and can check its own output."

How the scene prompts are built (`scene-snake`, `scene-final-test`, `scene-countdown`):
- First line sets the form: one continuous piece, length, number of beats, no cuts, no music.
- Characters are named by their constant description ("the woman with the olive-green android body"), not only by name.
- One paragraph per beat, physical and specific (three unhurried steps, hand closes just behind the head).
- Dialogue is quoted on its own line with a delivery cue before it ("She says, evenly and without any fear:").
- Inner state is written as what the camera can see ("Nothing in her face tells you what she is thinking").
- A closing line repeats the world constants (light, colour, depth of field, camera), then the voices, then a sound line listing every sound and ending "No music. No score."
- References: a still of a recurring creature; earlier clips of both characters as video references so the voices carry over.
- Lengths used: 15, 20 and 25 seconds in one shot.
- Filter: a version that described killing the snake was refused. Write the action so the outcome is not violent.

## 5. Refinement (v 13:43 to 15:18)

- Four steps: leave it a day, watch it cold, name what broke, fix only that.
- Write every change into one prompt with a timecode, the fault, and the wanted result (`refinement-fix-list`).
- Give the review pass to one agent that only watches and reports (`refinement-agent`, called Refinement Ruth on the site): timecoded notes, checked against the rules, four real notes not twenty soft ones, one most important fix, never blame the prompt.
- The three things that always break: the face drifts, continuity slips, the mouth is wrong.
- What broke on this build: the score came back looped; a generation was refused with no reason; screen text would not spell; the reference picture beat the prompt.

Seven cuts, one lesson each (versions page; the gallery shows six):

| Version | Length | Lesson |
|---|---|---|
| 1 | 2:37 | No reference at all. Nothing matches anything. |
| 2 | 1:14 | Cut back. World written once and pasted: the world holds, the people still drift. |
| 3 | 1:49 | Character sheets in. Faces hold. The dog appears. The score loops audibly. |
| 4 | 3:26 | Locked sheets for all three, a score written for the film. It becomes a film. |
| 5 | 3:16 | Cut down, not extended. The snake and the dog ending. |
| 6 | 3:52 | Every note answered: 14 new shots, glass screens, beard gone, snake regraded to the palette, the dog's entrance, the shutdown built as a sequence. |

## Video to video (vertical page)

The same four jobs ran on two engines (Artlist with Kling and Luma at 16:9; Top View with Seedance 2.5 at 9:16), from one 5 second clip of real footage: change only the grade; keep the person and replace the room; keep the room and turn the person into the machine; extend past the last frame. Both engines failed in the same place: the room transfers, the face does not. Rule: "Restyle the room, the light and the colour with it. Generate the face from a locked reference instead." Cost note: 55 attempts on one engine (about 11,000 credits) against 55 credits on the other; the failures were the cost.

## After the film: packaging (upload pack)

Four titles with four different promises (completeness, proof, missing skill, realism), one thumbnail per title checked at feed and TV size, the description with the pack link, a community poll, a pinned comment posted in the first hour, chapters written from the final edit only, and three shorts taken from inside the video, never from the hook. Possibly useful later; outside the film itself.

## What this repo already has

| Stage | Existing skill | Overlap |
|---|---|---|
| Character | `media/character-sheet` | Same author's 360 method, adapted to local MOSS (no image references). This pack adds casting from a photo and the want, fear and contradiction fields. |
| Story | `writing/screenplay`, `writing/story-coach` | `story.json` with scenes, line IDs, emotion and intensity; story-coach covers "make them care first". |
| Storyboard | `media/story-panels`, `media/story-player` | Stills per line and a player; close to steps 2 and 3 of the video stage. |
| Voices | `media/voice-kit`, `media/storytime` | Separate TTS audio. Here the video model speaks the lines, with clips as voice references. |
| Generation | `media/gen-media` | Routes paid image and video calls (kie.ai, poyo.ai, fal.ai). |

Nothing in the repo yet covers: the world bible (five ingredients, palette, bans, motifs), the constants block appended to every prompt, scene prompts for a video model, the playbook, and the timecoded refinement pass.
