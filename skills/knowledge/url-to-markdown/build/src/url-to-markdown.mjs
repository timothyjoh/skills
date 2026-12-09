// Open a URL in a real browser (Playwright), take the rendered DOM, and print Markdown.
// Built by Rollup into ../scripts/url-to-markdown.cjs. Readability and Turndown run
// inside the page (src/browser.mjs, embedded as a string). Playwright is not bundled:
// it is found at run time (see loadPlaywright), because it ships browser binaries.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import BROWSER_LIB from 'virtual:browser-lib';

const VERSION = '1.0.0';

const EXIT = { usage: 1, noPlaywright: 2, noBrowser: 3, failed: 4 };

const HELP = `url-to-markdown ${VERSION}

Usage: node url-to-markdown.cjs <url> [options]

Opens the URL in headless Chromium, waits for the page to render,
and prints the main content as Markdown.

Options:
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
  -v, --version         Print the version
  -h, --help            Print this help

Environment:
  URL_TO_MARKDOWN_PLAYWRIGHT  Path to a playwright or playwright-core package folder

Exit codes: 0 ok, 1 usage, 2 Playwright not found, 3 browser not installed, 4 page failed.`;

const INSTALL_HINT = `Install the Playwright CLI and its Chromium browser:

  npm install -g playwright
  playwright install chromium

Or set URL_TO_MARKDOWN_PLAYWRIGHT to a playwright package folder.`;

function fail(code, message) {
  process.stderr.write(`url-to-markdown: ${message}\n`);
  process.exit(code);
}

function parseArgs(argv) {
  const opts = { wait: 'networkidle', timeout: 30000, meta: true };
  const takesValue = {
    '-o': 'out', '--out': 'out', '--selector': 'selector', '--wait': 'wait',
    '--wait-for': 'waitFor', '--timeout': 'timeout', '--channel': 'channel', '--html': 'html',
  };
  for (let i = 0; i < argv.length; i++) {
    let arg = argv[i];
    let inline;
    if (arg.startsWith('--') && arg.includes('=')) [arg, inline] = [arg.slice(0, arg.indexOf('=')), arg.slice(arg.indexOf('=') + 1)];
    if (arg === '-h' || arg === '--help') { process.stdout.write(HELP + '\n'); process.exit(0); }
    if (arg === '-v' || arg === '--version') { process.stdout.write(VERSION + '\n'); process.exit(0); }
    if (arg === '--full') opts.full = true;
    else if (arg === '--scroll') opts.scroll = true;
    else if (arg === '--headed') opts.headed = true;
    else if (arg === '--no-meta') opts.meta = false;
    else if (takesValue[arg]) {
      const value = inline ?? argv[++i];
      if (value === undefined) fail(EXIT.usage, `${arg} needs a value`);
      opts[takesValue[arg]] = value;
    } else if (arg.startsWith('-')) fail(EXIT.usage, `unknown option ${arg} (see --help)`);
    else if (!opts.url) opts.url = arg;
    else fail(EXIT.usage, `unexpected argument ${arg}`);
  }
  if (!opts.url) fail(EXIT.usage, 'no URL given (see --help)');
  if (!/^[a-z][a-z0-9+.-]*:/i.test(opts.url)) opts.url = `https://${opts.url}`;
  if (!['load', 'domcontentloaded', 'networkidle'].includes(opts.wait)) fail(EXIT.usage, `--wait must be load, domcontentloaded or networkidle`);
  opts.timeout = Number(opts.timeout);
  if (!Number.isFinite(opts.timeout) || opts.timeout <= 0) fail(EXIT.usage, '--timeout must be a positive number of ms');
  return opts;
}

// ---------- Finding Playwright ----------

const PACKAGE_NAMES = ['playwright', 'playwright-core', '@playwright/test'];

function requireFrom(base) {
  const req = createRequire(path.join(base, 'noop.js'));
  for (const name of PACKAGE_NAMES) {
    let resolved;
    try { resolved = req.resolve(name); } catch { continue; }
    return req(resolved);
  }
  return null;
}

function requirePackageDir(dir) {
  const req = createRequire(path.join(dir, 'noop.js'));
  return req(dir);
}

// The `playwright` command on PATH is a symlink into its package; walk up to the package folder.
function packageDirFromCli() {
  const names = process.platform === 'win32' ? ['playwright.cmd', 'playwright.exe', 'playwright'] : ['playwright'];
  for (const dir of (process.env.PATH || '').split(path.delimiter)) {
    for (const name of names) {
      const bin = path.join(dir, name);
      let real;
      try { real = fs.realpathSync(bin); } catch { continue; }
      for (let d = path.dirname(real); d !== path.dirname(d); d = path.dirname(d)) {
        try {
          const pkg = JSON.parse(fs.readFileSync(path.join(d, 'package.json'), 'utf8'));
          if (PACKAGE_NAMES.includes(pkg.name)) return d;
        } catch { /* keep walking */ }
      }
    }
  }
  return null;
}

function globalRoot() {
  try {
    return execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['root', '-g'], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], shell: process.platform === 'win32',
    }).trim();
  } catch { return null; }
}

function loadPlaywright() {
  const override = process.env.URL_TO_MARKDOWN_PLAYWRIGHT;
  if (override) {
    try { return requirePackageDir(path.resolve(override)); } catch (err) {
      fail(EXIT.noPlaywright, `URL_TO_MARKDOWN_PLAYWRIGHT=${override} could not be loaded: ${err.message}`);
    }
  }
  const scriptDir = typeof __dirname === 'string' ? __dirname : process.cwd();
  for (const base of [process.cwd(), scriptDir]) {
    const pw = requireFrom(base);
    if (pw) return pw;
  }
  const cliDir = packageDirFromCli();
  if (cliDir) {
    try { return requirePackageDir(cliDir); } catch { /* fall through */ }
  }
  const root = globalRoot();
  if (root) {
    for (const name of PACKAGE_NAMES) {
      const dir = path.join(root, name);
      if (fs.existsSync(path.join(dir, 'package.json'))) {
        try { return requirePackageDir(dir); } catch { /* try next */ }
      }
    }
  }
  fail(EXIT.noPlaywright, `Playwright was not found.\n\n${INSTALL_HINT}`);
}

// ---------- Rendering ----------

async function autoScroll(page) {
  await page.evaluate(async () => {
    const step = Math.max(window.innerHeight * 0.8, 400);
    for (let i = 0; i < 60; i++) {
      const before = document.scrollingElement.scrollTop;
      window.scrollBy(0, step);
      await new Promise((r) => setTimeout(r, 150));
      if (document.scrollingElement.scrollTop === before) break;
    }
    window.scrollTo(0, 0);
  });
}

async function render(playwright, opts) {
  const chromium = playwright.chromium;
  if (!chromium) fail(EXIT.noPlaywright, 'the Playwright package that was found has no chromium export.');
  let browser;
  try {
    browser = await chromium.launch({ headless: !opts.headed, channel: opts.channel });
  } catch (err) {
    const msg = String(err.message || err);
    if (/Executable doesn't exist|browserType\.launch: .*(install|not found)|Chromium distribution .* is not found/i.test(msg)) {
      fail(EXIT.noBrowser, `the browser is not installed.\n\n${opts.channel ? `Install ${opts.channel}, or drop --channel to use Playwright's Chromium.` : 'Run: playwright install chromium\n(or pass --channel chrome to use an installed Google Chrome)'}\n\n${msg.split('\n')[0]}`);
    }
    throw err;
  }
  try {
    // bypassCSP lets the converter run on pages with strict CSP or Trusted Types.
    const context = await browser.newContext({ bypassCSP: true });
    const page = await context.newPage();
    const response = await page.goto(opts.url, {
      waitUntil: opts.wait === 'networkidle' ? 'load' : opts.wait,
      timeout: opts.timeout,
    });
    if (opts.wait === 'networkidle') {
      // Some sites never go idle (polling, analytics). Wait a bounded time, then take what is there.
      await page.waitForLoadState('networkidle', { timeout: Math.min(opts.timeout, 15000) }).catch(() => {
        process.stderr.write('url-to-markdown: network did not go idle; using the page as rendered so far.\n');
      });
    }
    if (opts.waitFor) await page.waitForSelector(opts.waitFor, { timeout: opts.timeout });
    if (opts.scroll) {
      await autoScroll(page);
      await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
    }
    const status = response ? response.status() : 0;
    if (status >= 400) process.stderr.write(`url-to-markdown: the server answered HTTP ${status}.\n`);
    const html = opts.html ? await page.content() : null;
    const args = JSON.stringify({ full: !!opts.full, selector: opts.selector || null });
    const result = await page.evaluate(`(() => { ${BROWSER_LIB}\n return __urlToMarkdown.run(${args}); })()`);
    return { result, html, finalUrl: page.url() };
  } finally {
    await browser.close();
  }
}

// ---------- Converting ----------

function formatMarkdown(result, finalUrl, opts) {
  const header = [];
  if (opts.meta) {
    if (result.title && !result.markdown.startsWith('# ')) header.push(`# ${result.title}`, '');
    header.push(`Source: ${finalUrl}`, '');
  }
  return header.join('\n') + (header.length ? '\n' : '') + result.markdown + '\n';
}

// ---------- Main ----------

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const playwright = loadPlaywright();
  let rendered;
  try {
    rendered = await render(playwright, opts);
  } catch (err) {
    fail(EXIT.failed, `could not convert ${opts.url}: ${String(err.message || err).split('\n')[0]}`);
  }
  const { result, html, finalUrl } = rendered;
  if (opts.html) fs.writeFileSync(opts.html, html);
  if (result.error) fail(EXIT.failed, result.error);
  for (const note of result.notes || []) process.stderr.write(`url-to-markdown: ${note}\n`);
  if (!result.markdown) fail(EXIT.failed, `the page rendered no text (mode: ${result.mode}). Try --full, --scroll or --wait-for <css>.`);
  const markdown = formatMarkdown(result, finalUrl, opts);
  if (opts.out) {
    fs.writeFileSync(opts.out, markdown);
    process.stderr.write(`url-to-markdown: wrote ${markdown.length} characters to ${opts.out} (mode: ${result.mode})\n`);
  } else {
    process.stdout.write(markdown);
  }
}

main().catch((err) => fail(EXIT.failed, String(err && err.stack ? err.stack : err)));
