---
"timothyjoh-skills": minor
---

Add `brave-browser`, a model-invoked development skill that sends browser work to Brave when the request names it ("do this in Brave", "test in Brave").

- Loads Anthropic's `chrome-browser` skill, then selects the Brave browser connected to the Claude in Chrome extension by name.
- When no connected browser is named Brave, checks the browser in use first, and asks you to click Connect in Brave only when that one is not Brave.
- Confirms Brave with `navigator.brave.isBrave()` on the first page before acting.
- Keeps the T3 Code built-in browser and desktop automation out of these tasks.
