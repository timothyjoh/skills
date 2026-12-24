# Writing the cards

How to write a problem that teaches the thinking and not just the answer. Distilled from a study of the step-reveal question pages on interviewcake.com (stock prices, merging meeting times, the cake thief, reversing words, finding a rotation point). The examples here are original; never copy text from those pages or any other source.

## Contents

- [The idea](#the-idea)
- [Map the thinking first](#map-the-thinking-first)
- [Question](#question)
- [Gotchas](#gotchas)
- [Breakdown](#breakdown)
- [Wrong turns](#wrong-turns)
- [The end sections](#the-end-sections)
- [Concepts](#concepts)
- [Problems that are not code](#problems-that-are-not-code)
- [Review checklist](#review-checklist)

## The idea

The reader tries the problem first. The page gives help only when asked, one small piece at a time, so the reader does as much of the thinking as they can. There are two kinds of help:

- **Gotchas** check an answer the reader already has. Each one is an input or a fact that common wrong answers fail.
- **Breakdown** cards are hints toward an answer the reader does not have yet. Read in order, they retell how a good problem solver gets from the question to the solution, wrong turns included.

The solution is the reward at the end, not the main content. The breakdown is.

## Map the thinking first

Solve the problem yourself before you write a card, and run the solution against the example and every gotcha input. Then write a short map in your working notes (it is not saved or shown on the page):

1. How would a person do this by hand? What do their eyes or hands do?
2. What is the obvious approach, and why is it not good enough (too slow, or wrong on some input)?
3. Which wrong turns would a capable reader take? For each, the smallest input or the cost that shows it fails.
4. What is the one insight that unlocks the solution?
5. Which bug would a reader write on the way, and what input exposes it?
6. Which edge cases matter?

Each line of the map becomes one to three cards.

## Question

- Open with a reason to care: a small story with a person who needs the answer ("finance wants to know how many runners we need").
- Define every term the answer depends on, exactly. If an end time is exclusive, say so.
- Give one worked example with the expected output.
- State the constraints that rule out the easy answer (input size, no ordering, the range of values).
- Never hint at the method.

## Gotchas

Two to five cards. Each is something the reader can check against their own answer in under a minute.

- A concrete input with its right output: "Try this log: ... Does your function return 1?"
- An edge case: empty input, one item, all the same, negative, zero, ties.
- A misreading of the problem: "You cannot just subtract the lowest price from the highest, because the highest might come first."
- The bar to clear, always last: "We can do this in O(n log n) time." It tells a reader with a slow answer that a better one exists, without saying how.

Put the gotcha that most wrong answers fail first. Pick inputs that expose real bugs: in the example, the touching jobs are listed in the order that breaks a sort with no tie rule.

## Breakdown

### The arc

Most good breakdowns follow this order. Skip steps the problem does not need.

1. **Make it concrete.** Work an example by hand, draw it, or solve a smaller version ("what if there were only two meetings?").
2. **Name the obvious approach.** Write it, give its cost, and show where it falls short. "Can we do better?"
3. **Set the target.** If we are to beat O(n²), we probably need O(n log n) (sorting, halving) or O(n) (one pass). Which fits here?
4. **Find the insight.** Usually by asking the reader a question that points at it ("the count changes only when...").
5. **Build the solution in steps.** Code grows card by card; each version can run.
6. **"Are we done?"** Edge cases, then the bug they expose, its cause, and the fix.

### One card

- One idea per card, in one to four short paragraphs.
- **End with a question** the reader can try before the next click: "What does it cost?", "Will this work?", "What do you get?". This question is the point of the card. A card that ends on a statement wastes the reader's click. Two exceptions: the last card of the main line, and the last card of a dead end, which ends on its lesson and the back-up button.
- **Open the next card by answering it,** in a few words: "It returns 2.", "Nope.", "The biggest the running total ever gets."
- Show code only after the idea that needs it. Every code block must run as shown.
- Use "we" for the shared work and "you" when asking the reader to do something.
- Say "Try thinking small" or "Draw it" as a hint in its own right: teaching the move matters more than the answer.

Long breakdowns are fine (some good ones run to thirty cards) when every card moves one step. A breakdown of one or two big cards is not a breakdown.

## Wrong turns

Wrong turns are what make the page teach. A reader who sees why a plausible idea fails learns more than one who only sees the right idea. There are two ways to include them.

### Scripted on the main line

The card proposes the plausible idea as if it were the plan and asks "Will this work?" or "Does that work?". The next card says no, shows the smallest input or cost that breaks it, and says why. Then the breakdown moves on.

Use this when almost every reader would make the mistake, so everyone should see it. A bug in the reader's own first solution (the tie at second 10 in the example) belongs here.

### A fork

A fork card ends with two to four `->` choices. Use one when readers really do split between approaches. Each dead-end branch:

1. states the approach in the reader's own terms, with code if the reader would write it;
2. lets the reader run into the failure: "Run it on the example." Then the next card: "It says 4."
3. says what the failure teaches ("it measures the wrong thing", "the cost depends on job length, not job count"), and what the approach got right;
4. ends with `<- Back up and try another way :: #fork`.

Rules:

- One or two forks per problem. More turns the page into a maze.
- Label choices with the approach, in the reader's words: "Count every second", not "Option A" and not "The fast way".
- Order the choices the way a reader would think of them: the most obvious idea first. Do not move the right choice to the end so that it reads as the answer.
- Do not make the dead ends straw men: each must be something a capable reader would try.
- A dead end needs a concrete failure: an input with the wrong output, or a cost with numbers. "This is not ideal" is not a failure.

## The end sections

- **Solution:** a paragraph that states the method, then the final code with a comment on the line that fixes the bug.
- **Complexity:** time and space, with one sentence on where each comes from.
- **Bonus:** two or three follow-up questions with no answers: a variant, a new constraint, a streaming or memory-limited version.
- **What we learned:** name the technique, then turn it into a question the reader can ask on the next problem ("Where can the answer change?"). Add the warning that goes with it (ties, empty input).

## Concepts

Add a concept for a term some readers will not know (a data structure, Big O, a named technique). Two to five sentences and a small example. Reference it at its first use in each section that uses it. Do not make a concept for the idea the problem is testing; that belongs in the breakdown.

## Problems that are not code

The same shape works for any problem with an answer that can be checked: a production incident, a SQL query, an estimate, a design decision.

- Gotchas are scenarios the answer must survive ("What happens when the cache is cold?").
- Breakdown cards retell the investigation, including the theory that turned out wrong.
- Leave out Complexity, or use it for cost.
- For an incident from your own work, keep names, hosts and data the reader should not see out of the page.

## Review checklist

- [ ] The solution and every code block run, and give the outputs the cards claim.
- [ ] Every gotcha input (not the bar) was run against the final solution and against at least one wrong answer it catches.
- [ ] The check script loads the page's own code blocks, not copies.
- [ ] Every breakdown card ends with a question, except the last main-line card and dead-end cards that end with `<-`; every next card opens by answering it.
- [ ] At least one wrong turn, with a concrete failure.
- [ ] Each fork's dead ends are plausible, and each ends with `<-`.
- [ ] The question gives no hint of the method; the gotchas give none beyond the bar.
- [ ] What we learned gives a question to reuse, not a summary of this problem.
- [ ] `build.mjs` reports no errors and no warnings.
