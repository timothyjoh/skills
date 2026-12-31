## What it does

`unslop-anything` reviews the screens of an app or website you already have and finds what makes them look AI-made or slow people down. Asked to fix them, it changes the code and checks its own work. It was written by [Erkam Yaman](https://github.com/erkamyaman/unslop-anything) and is vendored here unchanged.

The defining constraint: looks come second. It checks moved controls, false labels, missing error states and blocked tasks first, because those are what low-rated app reviews complain about.

## When to reach for it

The agent reaches for it when you ask to review, audit, polish or "unslop" an app, a site or a screen, or say that it looks generic. You can also type `/unslop-anything` with a command. For a new landing page, use [landing-page](./landing-page.md). For text that reads as AI-made, use a writing skill; this one is only for screens.

## Prerequisites

Node 18 or later for the detector. Screenshots need a way to run the app: a browser, a simulator or a device. Without one it reviews from the code and marks what it could not see.

## The commands

- `review` gives a score out of 24 and a list of problems with file and line.
- `treat` does a review, fixes the problems and compares before and after. It waits for your answer first when the change is big.
- `scan` runs only the code detector and sorts its hits. It is the quick one.
- `style` restyles screens as Material, iOS native, monochrome or editorial, and always asks first.
- `chart` writes down your brand decisions so it stops flagging them, and `follow-up` compares with the last visit.

## Common questions

**Does a review change my project?** Not the code. It does save its report in `.unslop-anything/visits/` in that project. Ask for no saved report if you do not want the folder.

**How far can I trust the detector?** Treat a hit as a place to look. On two of our web projects, about 2 of its 18 "noticeable" hits were worth fixing. The skill tells the agent to check each one before reporting it.

**Does it work on games?** On web, SwiftUI and Compose games, yes. The detector cannot read Godot or Unity files, so those need a review from screenshots and code. Neon, glow and heavy type are often the look you chose; record that with `chart`.

## It's working if

- The first problems listed are about using the product, not about gradients.
- Every problem names a file and line, and says what to do.
- The report has a list of what was not checked.
