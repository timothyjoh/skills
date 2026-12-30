## What it does

Chooses which browser an agent uses for a web task when you have not named one, then hands the work to that browser. Public pages go to `blood-browser`, a headless browser. Anything that needs your sign-in goes to Ardia.

The defining constraint: `blood-browser` has none of your logins, and it reports success even when a site sends back a sign-in form or an error page. The skill checks the HTTP status, the final address and the content before it trusts a read, and moves to Ardia when one of them is wrong.

## When to reach for it

The agent reaches for it before browser work: "scrape this site", "read this page", "check my account on". It also applies when a page came back empty or blocked. If you name a browser, that browser is used. If you name Brave, [brave-browser](./brave-browser.md) takes over.

## Prerequisites

- `blood-browser` on the path: `npm install -g @context-dot-dev/blood-browser`. An npm global install belongs to one Node version under nvm, so install it again after you change Node.
- Ardia running, with its `ardia` skill installed.
- For the fallbacks, ego lite with its `ego-browser` skill, and Brave with the Claude in Chrome extension.

## The order

| Task | Browser |
|---|---|
| Read, scrape, or take a screenshot or PDF of public pages | `blood-browser` |
| Signed-in pages, forms, live web apps, pages that blocked `blood-browser` | Ardia |
| Ardia failed | ego lite |
| Ardia and ego lite failed, or you named Brave | Brave |
| A clean session with no cookies | T3 Code browser, incognito |

## Common questions

**Why not give `blood-browser` my cookies?** It can take them, but its authors say it has had no security audit. Ardia already has your sessions, so there is no need to copy them.

**Does it try to get past bot blocking?** No. `blood-browser` does not hide what it is. When a site refuses it, the skill moves to Ardia after one try.

**Which skills ignore this order?** `browser-tour` needs Claude in Chrome, and `url-to-markdown` uses Playwright.

## It's working if

- Reading a public page opens no tab in any of your browsers.
- A task on a signed-in site goes to Ardia without a headless try first.
- You never get a sign-in form reported as the page's content.
- When the agent leaves its first choice, the reply says which browser it used and why.
