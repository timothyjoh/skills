## What it does

Tells you how much of your AI subscriptions you have used and have left. It reads the usage and billing pages of Claude, ChatGPT and Gemini in your own browser and gives you one table: plan, each usage meter (5-hour, weekly, per-model), when each meter resets, and when the plan renews.

The defining constraint: it uses your browser, where you are already signed in, and it only reads. It never types a password, and it never clicks a reset, buy, upgrade or cancel button. A signed-out service is left on its sign-in page for you, and the skill carries on with the others.

## When to reach for it

The agent reaches for it when you ask about plan usage or limits: "how much Claude usage do I have left", "when does my Gemini quota reset", "check usage", "when does my ChatGPT plan renew". Name one service to check only that one; otherwise it checks all three.

## Prerequisites

- Browser automation that drives your own browser profile, with your sign-ins. Examples: Ardia (`ardia browse`), the Claude in Chrome extension, ego-browser. If your agent instructions name a browser, the skill uses that one.
- You signed in to the services you want checked, in that browser.

## Where it looks

| Service | Usage | Renewal |
|---|---|---|
| Claude | `claude.ai/settings/usage` | `claude.ai/settings/billing` |
| ChatGPT | `chatgpt.com/settings/usage` | `chatgpt.com/settings/billing` |
| Gemini | `gemini.google.com/usage` | Google One home and Google Play subscriptions |

Billing pages also show your cards, billing name and address. The skill takes only the plan name, price and renewal date from them, and keeps page text out of the conversation and out of any repository.

## Common questions

**What if one service is signed out?** The skill finishes the others, then asks you once to sign in to the ones that were signed out, and reads them again when you say you are done.

**Why is the renewal date "not shown"?** Some plans are billed through an app store or an organization, so the web billing page has no date. The skill does not guess from public pricing pages.

**I have several Google accounts.** Gemini shows the first signed-in account. If the plan is not there, the skill says which account it saw and asks which one holds the plan.

## It's working if

- You get one table with a row per service, and usage given as percent used for every service.
- Relative resets ("in 4d 2h") also appear as a date and time.
- No card numbers, billing addresses or invoices appear in the reply.
- No reset, credit or upgrade was used on your account.
- The tabs the agent opened are closed when it replies.
