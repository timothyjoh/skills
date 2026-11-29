#!/usr/bin/env node
// Render code-drawn social images to PNG, and build a picker page for a set of images.
//
//   node social.mjs render <job-dir> [--size 1080x1350] [--only 01,02]
//   node social.mjs picker <image-dir> [--title "Thumbnails, round 1"] [--out <image-dir>/picker.html]
//
// render: every <job-dir>/src/*.html becomes <job-dir>/out/<name>.png. The size comes from
// <meta name="size" content="1280x720"> in the file, else --size, else 1080x1080. Uses a local
// Chrome, Brave, Chromium or Edge in headless mode; SOCIAL_CHROME overrides the browser path.
// picker: writes a page that shows every PNG, JPG or WebP in <image-dir> as a numbered card.
// Clicking cards selects them; the bar at the top shows the selection to paste back to the agent.
// Needs Node 18 or newer. Opens nothing and starts no server.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const [cmd, target, ...rest] = process.argv.slice(2);
const opt = (name) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 ? rest[i + 1] : undefined;
};

function findBrowser() {
  const env = process.env.SOCIAL_CHROME;
  if (env) {
    if (!fs.existsSync(env)) throw new Error(`SOCIAL_CHROME points to ${env}, which does not exist`);
    return env;
  }
  const home = os.homedir();
  const candidates = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/brave-browser",
    "/usr/bin/microsoft-edge",
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  for (const base of [path.join(home, "Library/Caches/ms-playwright"), path.join(home, ".cache/ms-playwright")]) {
    if (!fs.existsSync(base)) continue;
    const dirs = fs.readdirSync(base).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse();
    for (const d of dirs) {
      for (const rel of [
        "chrome-mac/Chromium.app/Contents/MacOS/Chromium",
        "chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium",
        "chrome-mac/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
        "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
        "chrome-linux/chrome",
        "chrome-linux64/chrome",
      ]) {
        const p = path.join(base, d, rel);
        if (fs.existsSync(p)) return p;
      }
    }
  }
  throw new Error("no Chrome, Brave, Chromium or Edge found; install one or set SOCIAL_CHROME to its binary");
}

function parseSize(s) {
  const m = /^(\d{2,5})x(\d{2,5})$/.exec(s ?? "");
  if (!m) throw new Error(`size "${s}" must look like 1080x1350`);
  return [+m[1], +m[2]];
}

function pngSize(file) {
  const b = fs.readFileSync(file);
  if (b.toString("ascii", 1, 4) !== "PNG") return null;
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

function render() {
  if (!target) throw new Error("render needs a job folder that holds src/*.html");
  const src = path.join(target, "src");
  if (!fs.existsSync(src)) throw new Error(`missing ${src}; write one HTML file per image there`);
  const only = opt("only")?.split(",").map((s) => s.trim());
  const files = fs
    .readdirSync(src)
    .filter((f) => f.endsWith(".html"))
    .filter((f) => !only || only.includes(f.replace(/\.html$/, "")))
    .sort();
  if (!files.length) throw new Error(`no matching .html files in ${src}`);
  const outDir = path.join(target, "out");
  fs.mkdirSync(outDir, { recursive: true });
  const browser = findBrowser();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "social-render-"));
  const results = [];
  try {
    for (const f of files) {
      const file = path.join(src, f);
      const html = fs.readFileSync(file, "utf8");
      const meta = /<meta\s+name=["']size["']\s+content=["'](\d+x\d+)["']/i.exec(html)?.[1];
      const [w, h] = parseSize(meta ?? opt("size") ?? "1080x1080");
      const out = path.join(outDir, f.replace(/\.html$/, ".png"));
      fs.rmSync(out, { force: true });
      execFileSync(
        browser,
        [
          "--headless=new",
          "--disable-gpu",
          "--hide-scrollbars",
          "--no-first-run",
          "--no-default-browser-check",
          `--user-data-dir=${profile}`,
          "--force-device-scale-factor=1",
          "--run-all-compositor-stages-before-draw",
          "--virtual-time-budget=4000",
          `--window-size=${w},${h}`,
          `--screenshot=${out}`,
          pathToFileURL(path.resolve(file)).href,
        ],
        { stdio: "pipe", timeout: 60000 },
      );
      const got = fs.existsSync(out) ? pngSize(out) : null;
      const ok = got && got[0] === w && got[1] === h;
      results.push({ file: path.relative(process.cwd(), out), size: `${w}x${h}`, ok: !!ok, got: got ? `${got[0]}x${got[1]}` : "missing" });
    }
  } finally {
    fs.rmSync(profile, { recursive: true, force: true });
  }
  console.log(JSON.stringify(results, null, 1));
  if (results.some((r) => !r.ok)) process.exit(1);
}

function picker() {
  if (!target || !fs.existsSync(target)) throw new Error("picker needs a folder of images");
  const imgs = fs.readdirSync(target).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort();
  if (!imgs.length) throw new Error(`no PNG, JPG or WebP files in ${target}`);
  const out = opt("out") ?? path.join(target, "picker.html");
  const rel = (f) => path.relative(path.dirname(path.resolve(out)), path.resolve(target, f)).split(path.sep).join("/");
  const title = (opt("title") ?? "Pick the ones to keep").replace(/[<>&"]/g, "");
  const cards = imgs
    .map((f, i) => `<figure data-n="${i + 1}" data-f="${f.replace(/"/g, "&quot;")}"><img src="${encodeURI(rel(f))}" loading="lazy" alt=""><figcaption><b>${i + 1}</b> ${f.replace(/[<>&]/g, "")}</figcaption></figure>`)
    .join("\n");
  const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
:root{--bg:#f4f3ef;--fg:#1a1a1a;--card:#fff;--line:#d8d5cc;--pick:#1f6feb}
@media (prefers-color-scheme:dark){:root{--bg:#141414;--fg:#eee;--card:#1e1e1e;--line:#333;--pick:#4c8dff}}
*{box-sizing:border-box}body{margin:0;font:15px/1.4 system-ui,sans-serif;background:var(--bg);color:var(--fg)}
header{position:sticky;top:0;z-index:2;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:12px 16px;background:var(--bg);border-bottom:1px solid var(--line)}
h1{font-size:17px;margin:0 12px 0 0}#sel{flex:1;min-width:200px;font-family:ui-monospace,monospace}
button{font:inherit;padding:6px 12px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--fg);cursor:pointer}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px;padding:16px}
figure{margin:0;background:var(--card);border:2px solid var(--line);border-radius:8px;overflow:hidden;cursor:pointer}
figure.on{border-color:var(--pick);box-shadow:0 0 0 3px var(--pick)}
img{display:block;width:100%;height:auto}figcaption{padding:6px 10px;font-size:13px;word-break:break-all}
figcaption b{display:inline-block;min-width:1.6em}
</style></head><body>
<header><h1>${title}</h1><span id="sel">Click images to select them.</span><button id="copy">Copy selection</button><button id="clear">Clear</button></header>
<main>
${cards}
</main>
<script>
const KEY = "picker:" + location.pathname;
let on = new Set();
try { on = new Set(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch {}
const figs = [...document.querySelectorAll("figure")];
const text = () => { const n = [...on].sort((a, b) => a - b); return n.length ? "Keep: " + n.join(", ") + " (" + n.map((k) => figs[k - 1].dataset.f).join(", ") + ")" : ""; };
const draw = () => { figs.forEach((f) => f.classList.toggle("on", on.has(+f.dataset.n))); document.getElementById("sel").textContent = text() || "Click images to select them."; try { localStorage.setItem(KEY, JSON.stringify([...on])); } catch {} };
figs.forEach((f) => f.addEventListener("click", () => { const n = +f.dataset.n; on.has(n) ? on.delete(n) : on.add(n); draw(); }));
document.getElementById("clear").onclick = () => { on.clear(); draw(); };
document.getElementById("copy").onclick = async () => { const t = text(); if (!t) return; try { await navigator.clipboard.writeText(t); } catch { prompt("Copy this:", t); } };
draw();
</script></body></html>
`;
  fs.writeFileSync(out, page);
  console.log(JSON.stringify({ out, images: imgs.length, url: pathToFileURL(path.resolve(out)).href }));
}

try {
  if (cmd === "render") render();
  else if (cmd === "picker") picker();
  else {
    console.error("usage: social.mjs render <job-dir> [--size WxH] [--only a,b] | picker <image-dir> [--title T] [--out file.html]");
    process.exit(2);
  }
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
