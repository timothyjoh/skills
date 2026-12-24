---
title: Peak CI jobs
subtitle: How many build runners did we need at the busiest moment?
---

# Question

Our CI bill is too high, and finance wants to know how many build runners we actually need. A runner can do one job at a time, so the number we need is the largest number of jobs that were running at the same moment.

The CI system logs every job as an object with a `start` and an `end`, both in Unix seconds. A job holds its runner from `start` up to, but not including, `end`: a job that ends at second 600 frees its runner at second 600.

Write a function `peakConcurrency(jobs)` that takes the array of jobs and returns the largest number of jobs that were running at the same time.

```js
peakConcurrency([
  { start: 0,  end: 10 },
  { start: 5,  end: 15 },
  { start: 10, end: 20 },
  { start: 12, end: 13 },
]); // 3: at second 12, three jobs are running
```

The log covers a month and is not in any order. Jobs can run for seconds or for days.

# Gotchas

## Touching jobs

Try this log:

```js
[{ start: 10, end: 20 }, { start: 0, end: 10 }]
```

The first job starts at the second the other one ends, so one runner can do both. Does your function return 1?

## Nothing ran

What does your function return for an empty log? It should be 0.

## Nested jobs

Try this log:

```js
[{ start: 0, end: 100 }, { start: 10, end: 20 }, { start: 30, end: 40 }]
```

The long job overlaps both short ones, but the short ones never run together. The answer is 2. Does your function agree?

## The bar to clear

We can do this in [[O(n log n)|big-o]] time, where n is the number of jobs, however long the jobs run.

# Breakdown

## By hand

Draw the example on a timeline before you write any code. One bar per job:

```raw-html
<svg viewBox="0 0 460 120" width="100%" role="img" aria-label="Four jobs on a timeline from 0 to 20 seconds; at second 12 three bars overlap.">
  <g font-size="11" fill="currentColor">
    <line x1="40" y1="100" x2="440" y2="100" stroke="currentColor" stroke-opacity=".4"/>
    <text x="36" y="115">0</text><text x="136" y="115">5</text><text x="232" y="115">10</text><text x="332" y="115">15</text><text x="432" y="115">20</text>
    <rect x="40" y="10" width="200" height="14" rx="3" fill="#b4412f" fill-opacity=".75"/>
    <rect x="140" y="32" width="200" height="14" rx="3" fill="#b4412f" fill-opacity=".75"/>
    <rect x="240" y="54" width="200" height="14" rx="3" fill="#b4412f" fill-opacity=".75"/>
    <rect x="280" y="76" width="20" height="14" rx="3" fill="#b4412f" fill-opacity=".75"/>
    <line x1="290" y1="4" x2="290" y2="100" stroke="currentColor" stroke-dasharray="3 3"/>
  </g>
</svg>
```

Where is the stack of bars tallest? Watch what your eyes do while you look for it.

## {#two-ways} Two ways in

You probably swept your eyes from left to right and kept a count of how many bars you were inside. That count changes only when a bar starts or a bar ends.

There are a few ways to turn that into code. Which do you try first?

-> Count every second :: #per-second
-> Count each job's overlaps :: #pairs
-> Look only at starts and ends :: #events

## {#per-second dead-end} Count every second

Make one counter for every second from the earliest start to the latest end. For each job, add 1 to every second it covers. The answer is the biggest counter.

```js
function peakConcurrency(jobs) {
  if (!jobs.length) return 0;
  const first = Math.min(...jobs.map((j) => j.start));
  const last = Math.max(...jobs.map((j) => j.end));
  const running = new Array(last - first).fill(0);
  for (const job of jobs) {
    for (let t = job.start; t < job.end; t++) running[t - first]++;
  }
  return Math.max(...running);
}
```

Run it on the example and the gotchas. It gets every one right. So what does it cost?

## {#per-second-cost dead-end} What it costs

The work depends on how long the jobs run, not on how many there are. A month of log is 2.6 million seconds, so the array alone has 2.6 million counters. One job that runs for a week makes 604,800 increments by itself, and fifty thousand long jobs make billions.

It is correct, but it cannot meet the bar: the gotcha asked for a cost that does not depend on job length.

<- Back up and try another way :: #two-ways

## {#pairs dead-end} Count each job's overlaps

For each job, count how many other jobs overlap it. Two jobs overlap when each starts before the other ends. The answer is the biggest count plus one, for the job itself.

```js
function peakConcurrency(jobs) {
  let best = 0;
  for (const a of jobs) {
    let overlaps = 0;
    for (const b of jobs) {
      if (a !== b && a.start < b.end && b.start < a.end) overlaps++;
    }
    best = Math.max(best, overlaps + 1);
  }
  return best;
}
```

It is O(n²), which is slow, but is it at least right? Run it on the example.

## {#pairs-wrong dead-end} It says 4

The example's answer is 3, but this returns 4. The job from 5 to 15 overlaps three others: 0 to 10, 10 to 20 and 12 to 13. But the 0 to 10 job and the 10 to 20 job never run at the same moment.

Overlapping the same job is not the same as running together. This idea cannot be fixed by tuning; it measures the wrong thing.

<- Back up and try another way :: #two-ways

## {#events} Starts and ends

The count changes only at a start (one more job running) or at an end (one fewer). So split every job into two events:

```js
{ time: job.start, change: +1 }
{ time: job.end,   change: -1 }
```

If you visit the events in time order and keep a running total of `change`, what is the answer?

## The running total

The answer is the biggest the running total ever gets. Sorting 2n events costs O(n log n), and the walk is one pass. This is called a [[sweep line|sweep-line]].

```js
function peakConcurrency(jobs) {
  const events = [];
  for (const job of jobs) {
    events.push({ time: job.start, change: +1 });
    events.push({ time: job.end, change: -1 });
  }
  events.sort((a, b) => a.time - b.time);

  let running = 0;
  let peak = 0;
  for (const e of events) {
    running += e.change;
    peak = Math.max(peak, running);
  }
  return peak;
}
```

It returns 3 for the example. Now run it on the first gotcha, the touching jobs. What do you get?

## Two jobs at second 10

It returns 2. The right answer is 1.

Both jobs have an event at second 10: one ends and one starts. The sort compares only `time`, so it leaves those two events in the order they were pushed. In this log the job that starts at 10 is listed first, so its start comes first, and for a moment the total counts both jobs. List the jobs the other way round and you get 1, which is why this bug can hide in testing.

How do we make the order at a tie always right?

## Ends first

At the same second, take the ends before the starts: the runner is free at second 10, so the new job can use it. An end has `change` -1 and a start has +1, so sorting ties by `change` puts ends first:

```js
events.sort((a, b) => a.time - b.time || a.change - b.change);
```

Check the other gotchas. An empty log makes no events, so the function returns 0. The nested jobs give a running total of 1, 2, 1, 2, 1, 0, so the peak is 2.

# Solution

Split every job into a start event (+1) and an end event (-1). Sort the events by time, and at the same time put ends before starts, because a runner freed at a second can take a job that starts at that second. Walk the sorted events with a running total; the answer is the highest the total gets.

```js
function peakConcurrency(jobs) {
  const events = [];
  for (const job of jobs) {
    events.push({ time: job.start, change: +1 });
    events.push({ time: job.end, change: -1 });
  }
  // At the same second, ends go before starts.
  events.sort((a, b) => a.time - b.time || a.change - b.change);

  let running = 0;
  let peak = 0;
  for (const e of events) {
    running += e.change;
    peak = Math.max(peak, running);
  }
  return peak;
}
```

# Complexity

O(n log n) time and O(n) space, where n is the number of jobs. Making the events is O(n), sorting 2n events is O(n log n), and the walk is O(n). The events array holds 2n entries. How long the jobs run makes no difference.

# Bonus

- Finance will ask *when* the peak happened. Change the function to return the time window of the peak as well as its size.
- Some jobs need two runners. How does the event list change if each job has a `runners` count?
- The log is now a live stream of starts and ends. Can you keep the current count and the peak so far without sorting anything?

# What we learned

When an answer can only change at a few points (here, where a job starts or ends), stop looking at the whole range and look only at those points. Turn each interval into events, sort them, and walk them with a running total.

Next time you see intervals, ask: "Where can the answer change?" If the list of those points is short, sort it and sweep. Then check what happens when two points fall at the same moment, because that is where this kind of solution usually breaks.

# Concepts

## {#big-o} Big O notation

Big O describes how the work grows as the input grows, ignoring constant factors. O(n) means the work grows in step with n. O(n log n) grows a little faster than that and is what a good sort costs. O(n²) means doubling the input makes four times the work.

## {#sweep-line} Sweep line

A sweep line is an imaginary line that moves across the input in order, stopping only at the points where something changes. At each stop you update a small amount of state, such as a running count. It turns many interval problems into "sort the events, then walk them once".
