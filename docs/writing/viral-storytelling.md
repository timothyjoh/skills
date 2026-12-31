## What it does

`viral-storytelling` writes and directs a story for a short video, and stops before production. You give it a topic, a true event or a loose idea. It looks for the people in it, writes several one-sentence stories, asks a reader who has seen nothing else which one they care about, and turns the pick into `story.md`: a table where every beat has its words, its picture, its sound and the question it leaves open.

Writing and directing happen in the same table because they change each other. A picture that says something takes words away; a silence needs a shot that can hold it. The file ends with a list of what production may not change, such as the first picture, what is held back, the turn and the last picture. How the film is drawn, voiced and rendered is left to other skills.

It does not promise views. It works on what a writer controls: whether a stranger stops, follows it, cares about somebody, and can retell it in one sentence.

## When to reach for it

The agent reaches for it when you ask for a viral story, a short people will share, a stronger story for a video, a twist or an ending, or say that a script is flat or just a list of facts. Type `/viral-storytelling` to force it.

- To make the video, use [explainer-video](../media/explainer-video.md) or, for characters filmed by a video model, [film-bible](../media/film-bible.md). Both take its `story.md`.
- To teach a subject accurately, use [explainer-video](../media/explainer-video.md).
- For a factual film of about 8 minutes or more, use [documentary-story](./documentary-story.md).
- To score one hook or script for a creator channel, use [illusion-of-novelty](./illusion-of-novelty.md).
- For an article, a talk or a memo, use [story-coach](./story-coach.md).

## How long the film gets

The story decides. Before any beat is written, the skill lists every stage between the opening and the end, and gives each one a mood from "lost" to "it is going to work". It also asks who on screen carries that hope: a friend, a crowd, the people online. They appear while they are happy, so that it means something when they turn.

Most stories come out at one to two minutes. If you need 30 seconds, say so, and it looks for a smaller story instead of squeezing a big one.

## True and invented stories

A true story keeps to its sources. Every fact in the film is listed beside a link, and pictures made up to show a fact are listed as made up. If the fact the story turns on is disputed, the voice says so, and the narrator never states something false to set up a surprise. When the story is about a private person who is alive, it asks you before production.

An invented story gets its own cast, with what each character wants and how each one talks. It never uses somebody else's characters unless you ask for a fan work.

## How it tests a story

Fresh readers are used twice. The first reads only the one-sentence stories. The next two read the finished film, one with the words and one with the sound off. When a reader cares about nobody, the skill goes back and changes the story. It does not polish the lines of a story that has nobody in it.

The readers are AI models. They are good at finding what is confusing or dull. They cannot tell you what people will share, so your own judgement of `story.md` counts for more.

## Where it comes from

The `but` and `so` links between beats are Trey Parker and Matt Stone's rule. Writing the end first, the unusual angle, testing each reveal against what the viewer would guess, and the beat that backs up the opening come from [Kallaway's](https://www.youtube.com/channel/UCg5WjzrwxRRUUDf7WHKPzsA) videos on storytelling and hooks. The rules on spoken doubt, made pictures and paying the title come from a study of 30 films by fern, Hoog, Abstract, Imperial and Cipher. Comparing a video with its own channel's median comes from Jake Schincariol's [youtube-agent-skill](https://github.com/jakeschincariol/youtube-agent-skill). The skill's `references/craft.md` says which advice has been measured and which is only practice.

## It's working if

- You see several one-sentence stories, and why one was picked, before any script.
- You can say who the story is about and what they want.
- No beat could change places with another.
- Nobody is angry, sorry or proud before you have met them.
- The words do not describe the picture.
- The film ends on the last beat, with no moral or summary after it.
- `story.md` lists what production may not change and what it may.
