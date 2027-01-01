#!/usr/bin/env node
// Create or refresh one style's HyperFrames project from a narrate run.
//
//   node <skill>/scripts/new-hyperframes.mjs --dir <project>/hyperframes/<id> --narration <narrate out dir> [--aspect 9:16] [--short 1080] [--title "T"]
//
// First run: `hyperframes init`, a local GSAP, an index.html with a canvas scene, the captions and
// the sound, a stub assets/scene.js and `hf`, a wrapper that pins the version and turns telemetry
// off. Run it again after the narration or the music (assets/bed.wav) changes: it then replaces
// only the voice, words.json, the film's length and the part of index.html between the "story" marks.

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { toFframesCaptions } from "./fframes-media.mjs";

const VERSION = "0.10.67";
const GSAP = "3.15.0";
const START = "<!-- story:start (written by new-hyperframes.mjs; change the narration, not this block) -->";
const END = "<!-- story:end -->";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const r3 = (x) => +x.toFixed(3);

// The voice, the music and effects track, and one timed clip per caption page.
export function storyHtml({ pages, seconds, voice, bed }) {
  const out = [];
  const audio = (id, src, track) => out.push(`      <audio id="${id}" class="clip" src="assets/${src}" data-start="0" data-duration="${seconds}" data-track-index="${track}" data-volume="1"></audio>`);
  if (voice) audio("narration", "narration.wav", 1);
  if (bed) audio("bed", "bed.wav", 2);
  const { cues } = toFframesCaptions(pages);
  out.push('      <div id="captions" data-track-kind="captions" data-layout-allow-caption-zone>');
  cues.forEach((c, i) => {
    const end = Math.min(c.end, cues[i + 1]?.start ?? seconds, seconds);
    const words = c.words.map((w, k) => `<span class="word" id="c${i}w${k}" data-from="${w.start}" data-to="${r3(c.words[k + 1]?.start ?? end)}">${esc(w.text)}</span>`).join(" ");
    out.push(`        <div id="cap${i}" class="clip cap" data-start="${c.start}" data-duration="${r3(end - c.start)}" data-track-index="3"><p>${words}</p></div>`);
  });
  out.push("      </div>");
  return out.join("\n");
}

export function replaceStory(html, story, seconds) {
  const a = html.indexOf(START);
  const b = html.indexOf(END);
  if (a < 0 || b < a) throw new Error(`index.html has lost its story marks; put these two lines back inside #root and run again:\n${START}\n${END}`);
  return (html.slice(0, a) + START + "\n" + story + "\n      " + html.slice(b)).replace(/(<div id="root"[^>]*data-duration=")[^"]*"/, `$1${seconds}"`);
}

export function frameSize(aspect, short) {
  const m = /^(\d+(?:\.\d+)?)[:x](\d+(?:\.\d+)?)$/.exec(aspect);
  if (!m) throw new Error(`--aspect must look like 16:9, 9:16, 1:1 or 4:5 (got "${aspect}")`);
  const [w, h] = [Number(m[1]), Number(m[2])];
  const even = (x) => Math.round(x / 2) * 2;
  return w >= h ? [even((short * w) / h), even(short)] : [even(short), even((short * h) / w)];
}

const page = ({ w, h, title }) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${w}, height=${h}" />
    <title>${esc(title)}</title>
    <script src="assets/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: ${w}px; height: ${h}px; overflow: hidden; background: #000; }
      #root { position: relative; width: ${w}px; height: ${h}px; overflow: hidden; --caption: #ffffff; --spoken: #ffb547; }
      #stage { position: absolute; inset: 0; width: ${w}px; height: ${h}px; }
      .cap { position: absolute; left: 0; bottom: ${Math.round(h * (h > w ? 0.14 : 0.07))}px; width: ${w}px; text-align: center; z-index: 5; }
      .cap p { font: 700 ${Math.round(Math.min(w, h) * 0.078)}px/1.15 Poppins, sans-serif; color: var(--caption); white-space: nowrap; -webkit-text-stroke: 10px #000; paint-order: stroke fill; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="0" data-width="${w}" data-height="${h}">
      <canvas id="stage" width="${w}" height="${h}" data-layout-ignore></canvas>
      ${START}
      ${END}
    </div>
    <script src="assets/scene.js"></script>
    <script>
      const root = document.getElementById("root");
      const css = getComputedStyle(root);
      const tl = gsap.timeline({ paused: true });
      document.querySelectorAll(".word").forEach((el) => {
        tl.set(el, { color: css.getPropertyValue("--spoken").trim() }, +el.dataset.from);
        tl.set(el, { color: css.getPropertyValue("--caption").trim() }, +el.dataset.to);
      });
      tl.set({}, {}, +root.dataset.duration);
      // willReadFrequently keeps the canvas on the CPU, so two renders give the same pixels.
      const g = document.getElementById("stage").getContext("2d", { willReadFrequently: true });
      let now = 0;
      const paint = (t) => {
        now = t;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalAlpha = 1;
        g.clearRect(0, 0, ${w}, ${h});
        drawScene(g, Math.round(t * 30) / 30, ${w}, ${h});
      };
      window.addEventListener("hf-seek", (e) => paint(e.detail.time));
      // Canvas text needs its fonts loaded before the first frame: list each one the scene draws with.
      window.__hf = window.__hf || {};
      window.__hf.buildReady = window.__hf.buildReady || {};
      window.__hf.buildReady.fonts = Promise.all([document.fonts.load("700 80px Poppins")]).then(() => paint(now));
      paint(0);
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`;

const STUB = `// STUB: draw the whole picture for time t (seconds). It must depend on nothing but t: frames can
// render in any order, so no counters that carry over, no Date.now(), no unseeded Math.random().
function drawScene(g, t, W, H) {
  g.fillStyle = "#202020";
  g.fillRect(0, 0, W, H);
}
`;

async function main() {
  const args = process.argv.slice(2);
  const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
  const dir = opt("dir") && path.resolve(opt("dir"));
  const narration = opt("narration") && path.resolve(opt("narration"));
  if (!dir || !narration) {
    console.error('usage: new-hyperframes.mjs --dir <project>/hyperframes/<id> --narration <narrate out dir> [--aspect 9:16] [--short 1080] [--title "T"]');
    process.exit(2);
  }
  const read = (f) => {
    const p = path.join(narration, f);
    if (!fs.existsSync(p)) throw new Error(`missing ${p}: run narrate first`);
    return JSON.parse(fs.readFileSync(p, "utf8"));
  };
  const { seconds } = read("narration.json");
  const pages = read("captions.json");
  const index = path.join(dir, "index.html");
  const assets = path.join(dir, "assets");
  const fresh = !fs.existsSync(path.join(dir, "hf"));
  if (fresh) {
    if (fs.existsSync(dir) && fs.readdirSync(dir).length) throw new Error(`${dir} is not empty and was not made by this script`);
    const [w, h] = frameSize(opt("aspect", "9:16"), Number(opt("short", "1080")));
    const gsap = await fetch(`https://cdn.jsdelivr.net/npm/gsap@${GSAP}/dist/gsap.min.js`);
    if (!gsap.ok) throw new Error(`could not download GSAP (${gsap.status})`);
    const gsapText = await gsap.text();
    fs.mkdirSync(path.dirname(dir), { recursive: true });
    const env = { ...process.env, HYPERFRAMES_NO_TELEMETRY: "1", DO_NOT_TRACK: "1" };
    execFileSync("npx", ["-y", `hyperframes@${VERSION}`, "init", process.platform === "win32" ? `"${dir}"` : dir, "--example", "blank", "--non-interactive", "--skip-skills"], { cwd: path.dirname(dir), env, stdio: ["ignore", "ignore", "inherit"], shell: process.platform === "win32" });
    fs.mkdirSync(path.join(assets, "fonts"), { recursive: true });
    fs.writeFileSync(path.join(assets, "gsap.min.js"), gsapText);
    fs.writeFileSync(path.join(assets, "scene.js"), STUB);
    fs.writeFileSync(index, page({ w, h, title: opt("title", path.basename(dir)) }));
    fs.writeFileSync(path.join(dir, "hf"), `#!/bin/sh\nexport HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1\nexec npx -y hyperframes@${VERSION} "$@"\n`, { mode: 0o755 });
  }
  const voice = path.join(narration, "narration.wav");
  const hasVoice = fs.existsSync(voice);
  if (hasVoice) fs.copyFileSync(voice, path.join(assets, "narration.wav"));
  fs.copyFileSync(path.join(narration, "words.json"), path.join(assets, "words.json"));
  const bed = fs.existsSync(path.join(assets, "bed.wav"));
  fs.writeFileSync(index, replaceStory(fs.readFileSync(index, "utf8"), storyHtml({ pages, seconds, voice: hasVoice, bed }), seconds));
  console.log(JSON.stringify({ dir, created: fresh, seconds, captions: pages.length, voice: hasVoice, bed }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  main().catch((e) => {
    console.error(`new-hyperframes: ${e.message}`);
    process.exit(1);
  });
}
