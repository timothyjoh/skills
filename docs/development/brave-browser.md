## What it does

Sends browser work to your Brave browser when you name Brave. It loads Anthropic's `chrome-browser` skill, picks Brave from the browsers connected to the Claude in Chrome extension, checks that the picked browser really is Brave, and then does the task there.

The defining constraint: the extension can have several browsers connected at once, often with names like "Browser 1", so the last-used browser is not always Brave. The skill selects Brave by name, and confirms it with `navigator.brave` on the first page before it acts.

## When to reach for it

The agent reaches for it when you name Brave: "do this in Brave", "use the Brave browser", "test in Brave", "open it in Brave". A request that names no browser does not trigger it; the agent then uses its usual browser, which in T3 Code is the built-in preview browser.

## Prerequisites

- The Claude in Chrome extension installed in Brave and connected to your account.
- Anthropic's `chrome-browser` skill (it ships as `anthropic-skills:chrome-browser`). Without it, the skill applies the same basic rules itself.

## Naming Brave once

If no connected browser has "Brave" in its name, the skill first checks the browser already in use. If that one is Brave, it carries on. If not, it sends a connection request to every connected browser and asks you to click **Connect** in Brave and name it, for example `Brave on <machine>`.

A name typed at Connect showed in the Connect result but not in the browser list during the same session (seen 2026-11-29). So the skill trusts its Brave check, not the name.

## Common questions

**Why not just use whichever browser is in use?** The extension remembers the last browser picked, which can be a Chrome profile or another machine. Naming Brave in the request means Brave.

**What if the check says it is not Brave?** The skill stops before acting on the page, tells you which browser was selected, and asks you to connect Brave again.

## It's working if

- The new tab opens in Brave, not in T3's preview pane or another Chrome window.
- When Brave is already the browser in use, you get no Connect prompt.
- A "test in Brave" run reports console errors and failed requests with the lines it read.
- The tabs the agent opened are closed when it replies, unless you asked to keep them.
