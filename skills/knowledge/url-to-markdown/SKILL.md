---
name: url-to-markdown
description: Open a URL in headless Chromium with Playwright, let the page's JavaScript render, and save the main content as clean Markdown. Needs the Playwright CLI.
argument-hint: "<url> [--full] [--selector <css>] [--scroll] [--wait-for <css>] [-o <file>]"
disable-model-invocation: true
---

# URL To Markdown

Turn a web page into Markdown an agent can read. The page loads in a real browser, so content that JavaScript builds after load (single-page apps, client-rendered docs, lazy lists) is in the DOM when it is converted. A plain HTTP fetch of the same URL often returns an empty shell.

The work happens in one bundled script, [scripts/url-to-markdown.cjs](scripts/url-to-markdown.cjs). It opens the page with Playwright, then runs Mozilla Readability and Turndown inside the rendered page to pick the main content and convert it. The script has no npm dependencies of its own. Playwright is the one thing it needs from the machine.

## Prerequisites

This skill does not run without the Playwright CLI and a Chromium browser for it. Check before the first run:

```bash
node --version
playwright --version
```

Node must be 20 or newer. If `playwright` is not found, stop and tell the user that this skill needs the Playwright CLI. Ask whether they want it installed. Install only after they agree:

```bash
npm install -g playwright
playwright install chromium
```

Chromium and its headless shell take about 580 MB on disk (measured on macOS arm64, Playwright 1.65). If the user already has Google Chrome and does not want the download, skip `playwright install chromium` and pass `--channel chrome` on every run.

The script also finds Playwright in a project's `node_modules` (run it from that project folder) or at a path in `URL_TO_MARKDOWN_PLAYWRIGHT`. The `playwright` package, `playwright-core` and `@playwright/test` all work.

## Run it

Resolve the script path from this file's folder, then run:

```bash
node <skill-folder>/scripts/url-to-markdown.cjs "<url>" -o <file>.md
```

Pick the output file this way:

1. If the user named a file or folder, use it.
2. Otherwise, write to the host's scratch or temp folder, with a name from the URL (`example-com-docs-intro.md`).

Write to a file rather than stdout: a long page can be tens of thousands of characters. The script prints the character count and the mode it used (`readability`, `full` or `selector`) on stderr.

Output starts with the page title as `# Title`, then a `Source: <final URL>` line, then the content. `--no-meta` leaves out both.

## Check the result

Read the top of the file before you report success. A zero exit status does not prove the right content came out. Look for these problems and rerun with the matching option:

| What you see | Cause | Rerun with |
| --- | --- | --- |
| A sidebar, a promo or one comment instead of the main text | Readability picked the wrong block | `--selector main` (or the page's content selector), or `--full` |
| Most of the page is missing | Content renders after load or on scroll | `--wait-for <css of the content>`, `--scroll` |
| "Readability found no article" on stderr | Not an article page (a dashboard, a list, an app) | Nothing; the script already converted the whole page. Add `--selector` to trim it |
| A sign-in form, a cookie wall or "verify you are human" | The page needs a session, or it blocks headless browsers | Stop. Tell the user; this skill uses a fresh browser with no cookies |
| "network did not go idle" on stderr | The site keeps polling | Usually harmless. Check the content; add `--wait-for` if parts are missing |

Exit codes: 1 bad arguments, 2 Playwright not found, 3 browser not installed, 4 the page failed to load or convert. For 2 and 3, the error text gives the install commands; go back to Prerequisites and ask the user before installing.

## Options

```
-o, --out <file>      Write Markdown to a file instead of stdout
--full                Convert the whole page body (skip Readability)
--selector <css>      Convert only the first element that matches <css>
--wait <state>        load | domcontentloaded | networkidle (default: networkidle)
--wait-for <css>      Also wait until an element matching <css> appears
--timeout <ms>        Navigation timeout in ms (default: 30000)
--scroll              Scroll to the bottom first, for lazy-loaded content
--channel <name>      Use an installed browser: chrome, msedge, chrome-beta
--headed              Show the browser window
--html <file>         Also save the rendered HTML to <file>
--no-meta             Leave out the title and Source line at the top
```

The default `networkidle` wait gives up after 15 seconds and converts what has rendered, so pages that never go quiet still finish.

## What the conversion does

- Readability chooses the main content unless `--full` or `--selector` is given. If it finds nothing, the whole body is converted.
- Open shadow roots are copied into the page copy, so web-component content is kept.
- Scripts, styles, iframes, SVG, `hidden` and `aria-hidden` elements are removed. Hidden tab panels are dropped with them.
- Links and image sources become absolute URLs. Lazy images that keep their URL in `data-src` get it as `src`. Links with no text are dropped.
- Tables with a header row become GFM tables. Simple tables without one get their first row as the header. Layout tables (nested, spanned or uneven rows) become plain lines.
- The conversion runs on a copy of the document. The live page does not change.

## Rebuilding the bundle

Edit the sources in `build/src/`, never the bundle. Then:

```bash
cd <skill-folder>/build
npm ci
npm run build
```

Rollup builds `build/src/browser.mjs` (Readability, Turndown and its GFM plugin) as a browser script, embeds it as a string in `build/src/url-to-markdown.mjs`, and writes the result to `scripts/url-to-markdown.cjs` with the bundled packages' license texts at the end. Playwright stays outside the bundle on purpose: it ships browser binaries that must be installed per machine.
