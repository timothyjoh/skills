---
name: cake-problem
description: Turn a problem to solve (a coding or interview question, an algorithm, a bug, a SQL query, an incident, an estimate) into a single interactive HTML page that reveals the way to the answer one step at a time. The reader tries first, then presses "I have an answer" to check their answer against gotchas one at a time, or "I need a hint" to get the next breakdown card; forks let the reader pick an approach, follow it to a dead end and back up. Use when the user asks for a cake problem, a step-by-step or progressive-reveal problem page, a hint-by-hint walkthrough, a choose-your-own-path puzzle, an Interview Cake style question, or a practice problem or teaching page made from their own problem.
---

# Cake problem

A problem goes in. One HTML page comes out that teaches how to get to the answer: the question, then two hidden decks the reader opens one card at a time (gotchas that check an answer, breakdown cards that hint toward one), then the solution. The breakdown includes the wrong turns a good problem solver takes, and can fork so the reader picks an approach, hits a dead end and backs up.

You write the problem as `problem.md`. `scripts/build.mjs` checks it and builds the page. Most of the work is the writing: read [references/writing-the-cards.md](references/writing-the-cards.md) before you plan the breakdown, and [references/format.md](references/format.md) before you write `problem.md`. [examples/peak-ci-jobs/problem.md](examples/peak-ci-jobs/problem.md) is a complete example with one fork, two dead ends and a scripted bug.

## Prerequisites

Node 20 or newer for `scripts/build.mjs` (no packages). Resolve script paths from this skill folder. A browser tool, to walk the page at the end; without one, say that the page was not walked.

## 1. Get the problem

Use the problem the user gives: a statement, code with a bug, an incident, a question from their work. If they give only a topic ("a sliding-window problem"), write an original problem on it. Never copy a problem's text from Interview Cake, LeetCode or any other site; a well-known problem is fine when every word of the page is new.

Ask the user only when the problem cannot be pinned down: an unclear input or output, or two readings that lead to different answers. Otherwise choose, and say what you chose in the report.

Use the folder the user names. Otherwise use `cake-problems/<slug>/` in the current project, where `<slug>` is the title in lower case with hyphens.

## 2. Solve it and prove it

Solve the problem before you write any card. For code, keep a check script in the problem folder (`check.mjs`, `check.py`) that runs every approach the page shows (the obvious one, each dead end, the buggy first version, the solution), and run it:

- the example in the question gives the stated output;
- each gotcha input gives the right output with the final solution and a wrong output with at least one plausible wrong answer. That wrong answer can be one the breakdown shows, or one that lives only in the check script (a version with no guard for empty input). The last gotcha, the bar to clear, has no input and is exempt;
- every number a card claims ("it returns 4", "604,800 increments") comes from a run.

Make the check script run the code the page shows, not a copy. `node <skill-folder>/scripts/build.mjs problem.md --code` prints every fenced block as JSON with its section and card title; a JavaScript check can import `codeBlocks` from `scripts/build.mjs` instead, as [examples/peak-ci-jobs/check.mjs](examples/peak-ci-jobs/check.mjs) does. Draft the approaches in the check script first if that is easier, then move them into `problem.md` and load them back from there.

When the problem has a slow but obviously correct answer, compare the final solution with it on random inputs. Do not write a card about behaviour you have not run. For a problem that is not code, check each claim against its source instead, and mark any you could not confirm.

## 3. Map the thinking

Write the map from [writing-the-cards.md](references/writing-the-cards.md#map-the-thinking-first) in your own working notes (it is not saved or shown): the by-hand insight, the obvious approach and why it falls short, the wrong turns with the input or cost that breaks each, the key insight, the bug, the edge cases. Then decide, for each wrong turn, whether it is scripted on the main line (nearly everyone makes it) or a dead-end branch of a fork (readers really split). Keep to one or two forks.

## 4. Write problem.md

Write the sections in this order: Question, Gotchas, Breakdown, Solution, Complexity, Bonus, What we learned, Concepts. Rules that matter most:

- Every breakdown card ends with a question the reader can try, and the next card opens by answering it. Two kinds of card are exempt: the last card of the main line, and a dead-end card that ends with a `<-` back-up line (it ends on the lesson instead).
- Gotchas are checks with concrete inputs; the bar to clear (a target complexity) comes last.
- Each dead end fails on a concrete input or a cost with numbers, and ends with `<- Back up ... :: #fork`.
- Code grows card by card, and each block runs as shown. The check script loads the blocks from `problem.md` (step 2).

## 5. Build

```bash
node <skill-folder>/scripts/build.mjs cake-problems/<slug>/problem.md -o cake-problems/<slug>/index.html
```

It prints a summary (gotchas, cards, forks, dead-end cards, concepts) or the errors. Fix every error and every warning, then build again. `--check` validates without writing the page.

## 6. Walk the page

Open the page from its `file://` URL; it needs no server. Walk:

1. "I need a hint" to the end, taking every choice at every fork and every back-up, until "Show the solution".
2. Start over, then "I have an answer" through every gotcha to "Check my answer". Check that the unseen main-line cards and dead ends appear at the end.
3. Open and close each concept chip.

At each card, read the question it ends with and check that the next card answers it. Fix `problem.md`, rebuild and walk again until both walks are clean. Close any tab you opened.

## 7. Report

Give the page path and the source path, the counts from the build, the wrong turns and how each is shown (scripted or fork), what the check script ran and its result, and anything you chose or could not confirm.
