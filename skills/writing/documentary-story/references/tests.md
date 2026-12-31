# Tests with fresh readers

Each reader is a new subagent that has seen nothing else and opens no other file, except where a test says so. Paste only the text named here. Without subagents, do the tests yourself at the very end, and say so. Readers are models: they find confusion, gaps and boredom. They cannot say who will watch, and nobody here can hear the sound, so a person should listen to a reading.

`check-story.mjs <folder> --readers <dir>` writes the texts: `order.txt`, `reveals.txt`, `script.txt`, `pictures.txt`, and `cold/chapter-1.txt` and so on in a folder of their own.

## Contents

- [Claim check, in step 5](#claim-check-in-step-5)
- [Mixed order, after step 5](#mixed-order-after-step-5)
- [Fact reader, first in step 8](#fact-reader-first-in-step-8)
- [Cold read](#cold-read)
- [Second reading](#second-reading)
- [Pictures only](#pictures-only)

## Claim check, in step 5

A new reader who may open links, with the promise, the three tables and `facts.md`.

> This is the plan of a true film. Write down in one or two sentences what it says caused what, and what the title claims. Then open the sources and try to prove that wrong. Does the source explain it the same way, or does the plan draw its own conclusion from correct facts? What did the source's own author doubt? Who disagrees, and is that in the plan? Quote the passage each time. Check also that the order of events in the plan is the order in the sources.

It fails when the explanation is ours and the film would present it as the source's. Change the claim, not only the wording: a chapter may stand on it.

## Mixed order, after step 5

Give `order.txt`: what happens in each chapter, shuffled, without numbers or dates.

> These are the parts of one true film, in random order. Put them in the order you think they belong and say, for each, why it has to come after the one before. If two orders work equally well, say which parts could change places.

It fails when parts can change places, or the reasons are only dates. Names and "the same team" make the test easier: write the plan with roles ("the pilot", "the minister").

## Fact reader, first in step 8

A new reader who may open links, with `script.txt` and `facts.md`.

> Try to prove this script wrong. Open the sources. For each claim about who, when, how many, why and what was said, in the words and in the pictures: does the source say it? List what is wrong, what is stronger than the source, what stands on one source, and every dispute in facts.md that the voice does not mention. Quote the passage in the source.

Check each point the reader raises at the source before you change anything. If a source cannot be opened, the fact is not confirmed: say so in `facts.md`.

## Cold read

One reader for the whole film. Give the reader the paths of the chapter files and one rule: open `cold/chapter-1.txt`, write the answers to a file, and only then open the next. No going back to change an answer. This is the one reader who opens files.

> You are watching a film, written down as what you hear, see and what sounds. You see it once. After this part, tell me:
> 1. What happened, in two sentences?
> 2. What are you waiting to find out, and what do you guess?
> 3. Whom do you care about, and what do you think of each main person?
> 4. Where did you hope most, and where did you lose hope?
> 5. Where would you skip or stop, and why? What felt rushed or missing?
> Do not suggest rewrites.

After the last part, add: did the film give what its title promised, and where? What would you tell a friend, in two sentences? Did you know the story before?

It fails when nothing is awaited before the last chapter, the main person is forgotten, a reveal not marked `dread` is guessed, or the friend's version misses the turn.

## Second reading

A new reader, with `script.txt` and `reveals.txt`, which leaves out where we put the hints.

> For each reveal, quote the earlier line or picture that prepared it. Then list every sentence in which the narrator states something that the film later shows to be untrue. Then list everyone the film made you worry about, and quote the line that tells you how it ended for them.

It fails on a reveal with no hint, one false sentence, or a person with no end.

## Pictures only

A new reader, with `pictures.txt`: what is seen, with the labels and looks a viewer would see, and without our word for the kind of picture.

> For each picture say whether a viewer would take it for real footage or a real document of the event, a rebuilding, or something imagined. For charts, maps and diagrams: is it a measurement, or a drawing of an idea? Say what tells you.

It fails when something rebuilt or imagined is taken for real, or a drawing for a measurement.
