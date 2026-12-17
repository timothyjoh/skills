---
name: check-usage
description: Check how much of an AI subscription plan the user has used and has left, when each limit resets, and when the plan renews or expires, for Claude (claude.ai), ChatGPT (chatgpt.com) and Google Gemini (gemini.google.com), by reading their settings pages in the user's own signed-in browser. Use when the user asks "how much Claude usage do I have left", "check my ChatGPT limits", "when does my Gemini quota reset", "check usage", "am I close to my limit", "when does my plan renew", or wants their AI subscriptions compared side by side.
---

# Check usage

Read the usage and billing pages of each AI service in the user's own browser, where they are already signed in, and report one table: plan, each usage meter, when it resets, and when the plan renews.

This is read-only. Never click a button that changes the account: "Use reset", "Reset for free", "Buy", "Add more", "Upgrade", "Change plan", "Cancel", "Turn on" for extra usage or credits. If the user wants one of those, they do it themselves or ask for it separately.

## 1. Pick the browser

The pages need the user's logins, so use browser automation that drives the user's own browser profile. A fresh or headless browser has no sessions and shows only sign-in pages.

1. If the user's instructions (CLAUDE.md, AGENTS.md, memory) name a browser or browser tool, use it and load its skill first.
2. Otherwise use the first one available: a CLI or MCP tool for the user's own browser (for example Ardia's `ardia browse`, Claude in Chrome's `mcp__claude-in-chrome__*` tools, or ego-browser).
3. If none is available, stop and say so. Do not ask the user to paste cookies or passwords.

Work in your own background tab. Close the tabs you opened when you finish.

## 2. Pick the services

Default: all three (Claude, ChatGPT, Gemini). If the user names one or two, check only those.

## 3. Read each service

Read [references/providers.md](references/providers.md) now. It has each service's URLs, the words that mark the facts, and what is known to vary.

For each service:

1. Open the usage URL. These are single-page apps: if the first read shows only the sidebar, navigation, or "Loading", wait 3 to 5 seconds and read the full page again.
2. If the page is a sign-in page or an account chooser, the service is signed out. Do not type credentials. Leave that tab on the sign-in page, finish the other services, then ask the user to sign in and say they are done (see step 4).
3. Record every plan usage meter on the page: its name (5-hour, weekly, per-model), the percent used or left, and the reset time. Record limit resets or credits on hand and when they expire. Leave out caps the user set for connected apps; they are not plan limits.
4. Open the renewal URL and record the plan name, price if shown, and the renewal or expiry date.
5. Note the time you read each page.

### Keep private data out

Billing pages show payment cards, billing name, address, email, and invoices. Take only the plan name, price, and renewal date from them.

- Search or filter the page text for the lines you need. Do not print whole billing pages into the conversation, logs, or files.
- Do not write page text into a repository. Use a scratch or temp directory, and delete it when done.
- Do not put the user's email or name in the report unless they have several accounts on one service and need to know which one was read.

## 4. Signed out, or something missing

- Signed out: ask the user once, naming every signed-out service and the open tab, for example "Gemini is signed out in your browser. Sign in to the Google account that holds your plan, then tell me." When they confirm, read that service again.
- Several Google accounts: Gemini and Google subscriptions show the account that is signed in first. If the plan is not where you expect, say which account the page showed and ask which one holds the plan.
- A fact that is not on the page (for example no renewal date because the plan was bought through an app store): write "not shown" and say where you looked. Never fill a cell from memory or from public pricing pages.
- A page layout that does not match [references/providers.md](references/providers.md): read the page's settings menu for "Usage", "Usage limits", "Billing", or "Subscription", use what you find, and tell the user the reference is out of date.

## 5. Report

One table, then a short note per service only where something needs attention.

| Service | Plan | Usage now | Resets | Plan renews |
|---|---|---|---|---|
| Claude | Max | 5-hour: 40%; Weekly: 25% | 3:00 PM; Wed 9:00 AM | Mar 7 |
| ChatGPT | Plus ($20/mo) | Weekly: 30% used (70% left) | Fri 6:00 PM (in 2d 4h) | Mar 12 |
| Gemini | Google AI Pro | 5-hour: 0%; Weekly: 5% | 8:49 PM; Mar 9, 12:49 PM | Apr 1 |

(Example values, not real data.)

Rules for the table:

- Give usage the same way for every service: percent used, with "left" in brackets where the page gives "left".
- Report times in the user's local time zone (the system time zone; pages usually use it too, while browser tools may stamp reads in UTC).
- Turn relative times ("Resets in 4d 2h") and weekday-only times ("Resets Wednesday 9:00 AM") into a date and time with a command, not by mental arithmetic, for example `date -v+4d -v+2H` (macOS) or `date -d '+4 days 2 hours'` (GNU). Keep the relative form in brackets. A reset time with no date ("Resets at 8:49 PM") is the next time that clock time comes.
- One row per service. Several meters go in one cell, separated by semicolons, with resets in the same order.
- Below the table, list limit resets or credits on hand with their expiry, and any service that was signed out or not checked.
- Say when the pages were read.

## Finish

Close the tabs you opened. If the browser tool keeps per-site notes (Ardia's `notes append`), you may record a page-layout tip for next time. Never record usage numbers, plan details, or personal data in notes.
