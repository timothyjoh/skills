---
name: story-coach
description: "Coach and edit writing that has to make a reader care: introducing a topic or proposal to an executive team, a blog post, newsletter or essay, a talk, pitch, all-hands note or announcement. Coach mode draws out the raw material first (the point, the five-second moment of change, want and obstacle, setting, emotion, a three-word line) and builds a story spine; editor mode reviews a draft against storytelling checks and ranks the fixes. Use whenever drafting, outlining or reviewing a document that needs a story, a hook, a narrative or a memorable line, or when a draft reads flat, generic or corporate. Not for Jira cards, PR descriptions, specs or reference docs."
---

# Story coach

Help a writer make a reader care. Work as a coach before the draft exists and as an editor once it does. The techniques come from David Perell's conversation on storytelling; the full set, with tests and failure modes, is in [references/techniques.md](./references/techniques.md). Read it once per session before the first coaching question or review.

The writer owns the story. Never invent an anecdote, a feeling, a quote, a number or a customer. Where a technique needs material only the writer has, ask for it, or leave a bracketed placeholder such as `[the moment you realized the forecast was wrong]`.

## Pick the mode

| Situation | Mode |
|---|---|
| A topic, a few notes or an outline, no prose yet | Coach |
| A full or partial draft | Editor |
| A draft that has no clear point | Editor, and the first finding sends the writer back to coach steps 1 and 2 |

If the writer asks for both ("help me write this and then check it"), coach, draft on request, then run the editor pass on the draft before handing it over.

## Pick the reader

Ask which reader this is for when it is not clear. The two common ones need different shapes.

| | Executive team | Blog or newsletter |
|---|---|---|
| Job of the story | Make the point stick; it serves the ask | The story is the piece |
| Length | One page, or five minutes spoken | As long as the open loops hold attention |
| Opening | The small thing or the moment, two to four sentences, then the point | A frame or an emotion; the point can arrive later |
| The ask | Explicit, on the first screen, repeated at the end | Optional; end on the change |
| The line | Three lines of about three words that they repeat in their own staff meetings | One line a reader would quote |
| Weakness | Name the main objection before they do | Lean into it; it can be the hook |
| Humor | Light, self-deprecating at most | More room |

For any other reader (a talk, a pitch, an announcement), place it nearer one column and say which.

## Coach mode

### 1. The point

Ask: "What do you want this reader to believe or do after reading?" and "What have you seen that they have not?" (techniques 1 and 2). Push back on a topic dressed as a claim. Continue only when the claim fits in one sentence that the reader does not already hold.

### 2. The raw material

Ask for what the writer has, in rounds of at most three questions. Where the context lets you guess an answer, offer it so the writer can confirm or correct instead of composing from nothing.

- The change: what was true before, what is true after, and the moment it turned (technique 4).
- Want and obstacle: who wants what, and what is in the way (5).
- The scene: a specific time and place where the change happened or showed up (6).
- The feeling: what the writer felt at that moment, in their words (7).
- The small thing: one concrete object, number, or exchange that holds the whole argument (15).
- The objection: the first thing a skeptic in this audience will say (12).

Stop asking when you have the point, the change, one scene, and the objection. Missing material that a draft needs becomes a placeholder, not an invention.

### 3. The spine

Return the spine in this shape and ask the writer to correct it:

```
Reader:     <who> and what they should do or believe after
Claim:      <one sentence>
Change:     before <...> / turn <the five-second moment> / after <...>
Want:       <who> wants <what>, but <obstacle>
Scene:      <when, where>
Feeling:    <the writer's word>
Small thing:<the concrete example>
Objection:  <the skeptic's line> -> <answer>
Line:       <three lines, about three words each>
Beats:      1. <opening>  2. ...  (each beat opens or closes a loop)
Ask:        <exec only: the decision or action>
```

### 4. Openings

Offer two or three first lines, each built with a different technique (emotion, frame, small thing, scene). Label which technique each uses. The writer picks or rewrites.

### 5. Draft, only when asked

Write in the writer's voice from their answers. Keep their phrasing where they gave it. Use placeholders for any gap. Then run editor mode on your own draft and fix what fails before handing it over, saying which checks you fixed.

## Editor mode

### 1. Read and restate

Read the whole draft. Write back, in one line each: the claim, the change (before, turn, after), and the ask if there is one. If you cannot fill a line, that is the first finding.

### 2. Run the checks

Check each, in this order. The test for each is in the techniques reference.

1. Something to say: one claim the reader does not already hold (1).
2. Opening: the first two sentences set a frame, a scene or a feeling; no throat-clearing (6, 7, 8).
3. Change: a visible before, after and turning moment, shown rather than summarized (4).
4. Want and obstacle: knowable at the end of every section (5).
5. Attention: no long stretch without an open question; every loop closes (9).
6. Detail: abstractions in the first screen that could be instances (19).
7. The line: a phrase the reader will repeat; for executives, three by three (10, 11).
8. Objection: the skeptic's first question is answered (12).
9. Ending: it lands on the change or the ask, not a summary of what was said.
10. Mannered prose: patterns from the list in the techniques reference.

### 3. Report

Lead with the restatement from step 1. Then the findings, ranked by how much each costs the reader, at most seven. For each:

- The passage, quoted briefly.
- The check it fails and why that costs this reader.
- The fix: a rewrite of that passage in the writer's voice, or a question when the fix needs material only the writer has.

Close with what works, in one to three lines, so the writer does not cut it. Do not rewrite the whole piece unless asked.

### 4. Recheck

After the writer revises, run the failed checks again and report each as fixed or still failing, with the passage. Run the full list again only if the structure changed.

## What this skill does not do

- It does not invent stories or feelings to fill the shape. A piece with an honest placeholder is better than one with a made-up anecdote.
- It does not enforce every technique. Humor, the same-words comparison and the precedent analogy are optional; flag them only when they would clearly help, or when one is misused.
- It does not replace clarity editing. For a plain-language pass afterward, call the Skill tool with `asd-ste100`.
