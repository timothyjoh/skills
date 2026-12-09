## What it does

`url-to-markdown` opens a web page in a real browser, lets its JavaScript run, and saves the main content as Markdown. The defining constraint: it reads the DOM after the page has rendered, not the HTML the server sent. A single-page app or a client-rendered docs site that comes back as an empty `<div id="root">` to `curl` comes back as its actual text here.

The work is one bundled script, `scripts/url-to-markdown.cjs`, with no npm dependencies of its own. It opens the page with Playwright, then runs Mozilla Readability (to pick the article) and Turndown (to write Markdown) inside the page. Copy that one file to another machine with Playwright installed and it runs there.

## When to reach for it

You invoke this by typing `/url-to-markdown <url>`, and the agent won't reach for it on its own.

Reach for it when a page's content is built by JavaScript, or when you want a Markdown file of a page to keep, hand to an agent, or feed into another skill. For a quick question about a public static page, the agent's own web fetch is cheaper and needs no browser. Pages behind a sign-in are out of scope: the browser starts with no cookies. For those, use your own browser through Claude in Chrome.

## Prerequisites

The Playwright CLI and a Chromium for it, plus Node 20 or newer. If `playwright` is not on your PATH, the skill stops and asks whether to install it (`npm install -g playwright`, then `playwright install chromium`). If you already have Google Chrome and want to skip the Chromium download, say so: the skill then runs with `--channel chrome`.

The script also finds Playwright in a project's `node_modules`, or at a folder you name in `URL_TO_MARKDOWN_PLAYWRIGHT`.

## Choosing what gets converted

By default Readability picks the main content, the same way a browser's reader view does. That is right for articles and docs pages and wrong for apps, dashboards and lists. When Readability finds nothing, the whole page is converted. When it picks the wrong block, rerun with `--selector <css>` to convert one element, or `--full` for the whole body. `--wait-for <css>` and `--scroll` cover content that arrives late or on scroll.

Tables with a header row become Markdown tables. Layout tables, the kind old sites use for positioning, become plain lines instead of a wall of HTML.

## The bundle

The script is built with Rollup from `build/src/`. Readability and Turndown are compiled into a browser script and embedded as a string, so nothing else ships beside the one file. Playwright is left out on purpose: it downloads browser binaries per machine. The bundle ends with the license texts of the packages it carries (Readability is Apache-2.0; Turndown and its GFM plugin are MIT). To change the behavior, edit `build/src/` and run `npm ci && npm run build` in `build/`.

## It's working if

- The file starts with `# <page title>` and a `Source:` line holding the URL the browser ended on.
- A page whose content is built by JavaScript has that content in the file, not just the site's header and footer.
- Links and images are absolute URLs you can follow from the Markdown.
- When Playwright is missing, the agent asks you before installing anything.
- When the result is the wrong part of the page, the agent reruns with `--selector`, `--full`, `--wait-for` or `--scroll` instead of reporting success.
