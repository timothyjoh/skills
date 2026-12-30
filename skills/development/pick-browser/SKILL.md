---
name: pick-browser
description: Choose which of Tim's browsers to use for a web task, then hand over to it. blood-browser (headless) for scraping and reading public pages, Ardia for anything that needs a sign-in or a real browser, and the T3 Code browser only for testing the running web app being built in the current T3 session. Use before any browser work when the user has not named a browser, for example "scrape this site", "read this page", "get the links from", "screenshot this URL", "log in to", "check my account on", "fill in this form", "open this site", when a page came back empty, blocked or as a sign-in form, or when the user asks which browser to use. Not for a browser the user has already named, and not for native desktop apps.
---

# Pick a browser

Choose by one question first: **does the task need the user to be signed in?** If it does, a headless browser is the wrong tool, because it starts with no sessions.

If the user names a browser, use that one and skip the table.

| Task | Browser | How to start |
|---|---|---|
| Read, scrape, crawl, or take a screenshot or PDF of public pages | **blood-browser** | The commands below |
| Anything behind a sign-in, or on the page the user has open | **Ardia** | Call the Skill tool with `ardia` |
| Multi-step work on a live site: forms, clicking through an app, uploads | **Ardia** | Call the Skill tool with `ardia` |
| A public page that blood-browser could not read | **Ardia** | Call the Skill tool with `ardia` |
| Test the running web app that you are building in this T3 session | **T3 Code browser**, incognito profile | `preview_status`, then `preview_open` with the incognito `profileId` and `reuseExistingTab: false` |

Use the T3 Code browser for that one job only. Do not read, scrape or sign in to other sites with it.

Another skill that names its own browser keeps it: `browser-tour` uses Claude in Chrome, and `url-to-markdown` uses Playwright.

## blood-browser: public pages

It runs the page's JavaScript with no window and no saved logins. Check it with `blood-browser --version`. If it is missing, use Ardia for the task and tell the user; `npm install -g @context-dot-dev/blood-browser` installs it.

```bash
blood-browser markdown --main-only --json <url>            # one page
blood-browser markdown --json --urls-file urls.txt         # many pages, one JSON line each
blood-browser links <url>                                  # links as JSON
blood-browser extract <url> --spec '{"title":"h1"}'        # chosen fields by CSS selector
blood-browser screenshot <url> --full-page -o page.png
```

For other commands and flags, run `blood-browser --help`.

**Exit code 0 does not mean that the page was read.** A 403, a 404 and a sign-in form all exit 0 (checked with 0.1.13). Use `--json` and look at three fields before you use the content:

| Field | Move to Ardia when |
|---|---|
| `status` | It is 401, 403 or 429. A 404 is a wrong URL, so fix the URL instead. |
| `url` | It is now a sign-in address, such as `/login?return_to=...` |
| `content` | It is empty, or it is a sign-in form, a "verify you are human" page, or a shell without the text you need. For a shell, try `--wait-for <css>` once first. |

Move after one failed read. Do not change the user agent or use a proxy to get past a block.

Do not copy cookies or tokens from the user's browsers into blood-browser. Its authors say that it has had no security audit, and Ardia already has the sessions.

## Ardia: sign-ins and live sites

- Work in background tabs that you open, and close them with `ardia browse close` when done. Use the user's active tab only when they ask about the page they have open.
- For syntax, trust the installed skill and `ardia browse <command> --help` over the ardia.dev docs.
- Exit code 2 means that Ardia is not running or that control is off. Tell the user.
- If a page asks for a sign-in, ask the user to sign in there. Never ask for a password in chat.

## When Ardia fails

Stop and tell the user what failed, with the error text. Do not switch to another browser unless the user names one. This includes `ego-browser`, even though its own text says to use it by default.

When you move from blood-browser to Ardia, say so in the reply and give the reason.
