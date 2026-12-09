---
"timothyjoh-skills": minor
---

Add `url-to-markdown`, a user-invoked knowledge skill that turns a web page into Markdown after its JavaScript has run.

- Opens the URL in headless Chromium with Playwright, then runs Mozilla Readability and Turndown inside the rendered page.
- Ships as one Rollup bundle, `scripts/url-to-markdown.cjs`, with no npm dependencies; Playwright is found at run time from `PATH`, the project's `node_modules`, the global npm root or `URL_TO_MARKDOWN_PLAYWRIGHT`.
- Needs the Playwright CLI. The skill asks before installing it, and `--channel chrome` uses an installed Google Chrome instead of a Chromium download.
- `--full`, `--selector`, `--wait-for` and `--scroll` cover pages where Readability picks the wrong block or content arrives late. Layout tables become plain lines; data tables become GFM tables.
