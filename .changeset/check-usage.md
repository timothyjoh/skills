---
"timothyjoh-skills": minor
---

Add `check-usage`, a model-invoked development skill that reports how much of your Claude, ChatGPT and Gemini plans you have used and have left, when each limit resets, and when each plan renews.

- Reads `claude.ai/settings/usage` and `/settings/billing`, `chatgpt.com/settings/usage` and `/settings/billing`, `gemini.google.com/usage`, Google One and Google Play subscriptions, in the user's own signed-in browser (Ardia, Claude in Chrome or similar).
- Read-only: never types credentials and never clicks reset, buy, upgrade or cancel.
- Takes only plan name, price and renewal date from billing pages, which also show cards and addresses.
- Reports one table with every meter as percent used and relative resets turned into dates.
