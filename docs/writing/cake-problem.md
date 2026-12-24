## What it does

`cake-problem` turns a problem into one HTML page that teaches how to get to the answer, not just what the answer is. The reader sees the question and tries it. "I have an answer" opens the gotchas one at a time: inputs and facts that common wrong answers fail. "I need a hint" opens the breakdown one card at a time: the path a good problem solver takes, wrong turns included. At a fork the reader picks an approach, follows it to a dead end, and backs up to try another. The solution, its cost, follow-up questions and the lesson to reuse appear at the end.

The defining constraint: every claim on the page is run before it is written. The agent solves the problem first and keeps a check script that proves the example, every gotcha, and every number a card states ("it returns 4"). The pattern is modeled on the step-reveal question pages at interviewcake.com; the pages this skill makes are original and carry no Interview Cake text or branding.

## When to reach for it

Ask for a cake problem, a step-by-step or hint-by-hint problem page, or a choose-your-path walkthrough, or type `/cake-problem`. The agent also reaches for it when you want a practice or teaching page made from one of your own problems.

It suits anything with an answer that can be checked: an interview-style coding question, a bug you fixed, a SQL query, an incident investigation, an estimate. To explain something you already understand in a picture, use [show-me](./show-me.md); to re-explain an answer you did not follow, use [wat](./wat.md).

## Prerequisites

Node 20 or newer. A browser, for the agent to walk the finished page; the page opens from a file, with no server.

## The source and the page

You get two files per problem, by default in `cake-problems/<slug>/`: `problem.md`, the Markdown source with one `##` card per gotcha and per hint, and `index.html`, the built page. Edit the source and rebuild; never edit the page. The builder stops on broken links between cards and warns about cards nobody can reach, branches that run into each other and dead ends with no way back.

## Wrong turns

The breakdown is worth more than the solution because it shows ideas failing. A mistake nearly every reader makes is written into the main line: the card proposes it, asks "Will this work?", and the next card shows the input that breaks it. Where readers really split between approaches, the card becomes a fork, and each dead end fails on a concrete input or a cost with numbers before the reader backs up.

## It's working if

- Every hint card ends with a question you can try before you click, and the next card opens by answering it.
- At least one wrong turn fails on an input you can run yourself, not on "this is not ideal".
- The check script in the problem folder runs clean, and its numbers match the cards.
- Checking your answer and asking for hints can be mixed: each deck keeps its place.
- The page works when opened straight from disk.
