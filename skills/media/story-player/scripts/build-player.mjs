#!/usr/bin/env node
// Build the story player: one HTML page per chapter that plays the chapter's audio and scrolls the
// panels and lines in step with it, plus an index page. Static files that open from disk (file://).
// Usage: node build-player.mjs <story-folder> --style cinematic [--out player]
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// A link for the page: / between folders on Windows too.
const link = (from, to) => relative(from, to).split(sep).join("/");

// The chapter's blocks in story order: scene headings, panels and spoken lines, with times.
export function chapterBlocks(story, chapter, timing) {
  const names = Object.fromEntries(story.characters.map((c) => [c.id, c.name]));
  const at = Object.fromEntries(timing.lines.map((l) => [l.id, l]));
  const shown = Object.fromEntries(timing.visuals.map((v) => [v.id, v.start]));
  const blocks = [];
  let inside = false;
  for (const s of story.scenes) {
    let headed = false;
    for (const l of s.lines) {
      if (l.id === chapter.first_line) inside = true;
      if (inside) {
        if (!headed) { blocks.push({ kind: "scene", id: s.id, heading: s.heading }); headed = true; }
        if (l.kind === "visual") blocks.push({ kind: "panel", id: l.id, text: l.text, start: shown[l.id] ?? null });
        else if (at[l.id]) blocks.push({ kind: l.kind, id: l.id, speaker: names[l.speaker] || l.speaker, text: l.text, start: at[l.id].start, end: at[l.id].end });
      }
      if (l.id === chapter.last_line) inside = false;
    }
  }
  return blocks;
}

const CSS = `:root{color-scheme:light dark;--bg:#f6f3ec;--fg:#1f1d1a;--mute:#6f6a60;--card:#fffdf8;--line:#e3ddd0;--accent:#b4441e;--hl:#fbe9c9}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#141311;--fg:#ece8df;--mute:#9b958a;--card:#1d1b18;--line:#2f2c27;--accent:#f08a5d;--hl:#3a2f1e}}
:root[data-theme="dark"]{--bg:#141311;--fg:#ece8df;--mute:#9b958a;--card:#1d1b18;--line:#2f2c27;--accent:#f08a5d;--hl:#3a2f1e}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:17px/1.55 Georgia,"Iowan Old Style",serif}
header{position:sticky;top:0;z-index:2;background:var(--bg);border-bottom:1px solid var(--line);padding:10px 16px;display:flex;gap:12px;align-items:center;justify-content:space-between;font:14px/1.3 system-ui,sans-serif}
header a{color:var(--accent);text-decoration:none}header .title{font-weight:600}main{max-width:860px;margin:0 auto;padding:16px 16px 140px}
.scene{font:600 13px/1.2 system-ui,sans-serif;letter-spacing:.08em;color:var(--mute);margin:40px 0 12px;text-transform:uppercase}
figure{margin:18px 0;background:var(--card);border:1px solid var(--line);border-radius:8px;overflow:hidden}figure img{display:block;width:100%;height:auto}
figure .missing{aspect-ratio:16/9;display:flex;align-items:center;justify-content:center;padding:24px;color:var(--mute);font-style:italic;text-align:center}
.line{margin:10px 0;padding:8px 12px;border-radius:6px;cursor:pointer;transition:background .25s}.line:hover{background:var(--card)}
.line.active{background:var(--hl)}.narration{font-style:italic}.who{display:block;font:600 12px/1.2 system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--accent);margin-bottom:2px}
footer{position:fixed;left:0;right:0;bottom:0;background:var(--bg);border-top:1px solid var(--line);padding:10px 16px;display:flex;gap:10px;align-items:center;font:14px system-ui,sans-serif}
footer audio{flex:1;min-width:0;width:100%}button{font:inherit;border:1px solid var(--line);background:var(--card);color:var(--fg);border-radius:6px;padding:6px 10px;cursor:pointer}
button[hidden]{display:none}.next{display:block;margin:40px auto;text-align:center;font:600 16px system-ui,sans-serif;color:var(--accent)}
ol.chapters{list-style:none;padding:0}ol.chapters li{margin:14px 0;background:var(--card);border:1px solid var(--line);border-radius:8px;overflow:hidden}
ol.chapters a{display:flex;gap:14px;align-items:center;color:inherit;text-decoration:none;padding:10px}ol.chapters img{width:160px;aspect-ratio:16/9;object-fit:cover;border-radius:4px}
@media (max-width:560px){body{font-size:16px}ol.chapters img{width:96px}}`;

const SCRIPT = `const audio=document.querySelector("audio");const lines=[...document.querySelectorAll(".line")];
const starts=lines.map(l=>+l.dataset.start);let current=-1,follow=true,lastAuto=0;const btn=document.getElementById("follow");
function find(t){let lo=0,hi=starts.length-1,ans=-1;while(lo<=hi){const m=(lo+hi)>>1;if(starts[m]<=t+0.05){ans=m;lo=m+1}else hi=m-1}return ans}
function tick(){const i=find(audio.currentTime);if(i!==current){if(current>=0)lines[current].classList.remove("active");current=i;
if(i>=0){lines[i].classList.add("active");if(follow){lastAuto=Date.now();lines[i].scrollIntoView({block:"center",behavior:"smooth"})}}}
if(!audio.paused)requestAnimationFrame(tick)}
audio.addEventListener("play",()=>requestAnimationFrame(tick));audio.addEventListener("seeked",tick);audio.addEventListener("timeupdate",tick);
lines.forEach((l,i)=>l.addEventListener("click",()=>{audio.currentTime=starts[i]+0.01;follow=true;btn.hidden=true;audio.play()}));
addEventListener("wheel",()=>{if(!audio.paused){follow=false;btn.hidden=false}},{passive:true});
addEventListener("touchmove",()=>{if(!audio.paused){follow=false;btn.hidden=false}},{passive:true});
btn.addEventListener("click",()=>{follow=true;btn.hidden=true;current=-1;tick()});
addEventListener("keydown",e=>{if(e.code==="Space"&&e.target===document.body){e.preventDefault();audio.paused?audio.play():audio.pause()}});
const next=document.querySelector("a.next");audio.addEventListener("ended",()=>{if(next)next.scrollIntoView({behavior:"smooth",block:"center"})});`;

export function chapterPage({ story, chapter, timing, blocks, panelSrc, audioSrc, prev, next }) {
  const body = blocks.map((b) => {
    if (b.kind === "scene") return `<h2 class="scene">${esc(b.heading)}</h2>`;
    if (b.kind === "panel") {
      const src = panelSrc(b.id);
      return `<figure id="${b.id}">${src ? `<img src="${esc(src)}" alt="${esc(b.text)}" loading="lazy">` : `<div class="missing">${esc(b.text)}</div>`}</figure>`;
    }
    const who = b.kind === "dialogue" ? `<span class="who">${esc(b.speaker)}</span>` : "";
    return `<p class="line ${b.kind}" id="${b.id}" data-start="${b.start}">${who}${esc(b.text)}</p>`;
  }).join("\n");
  const num = Number(chapter.id.replace(/\D/g, ""));
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(story.title)}: chapter ${num}</title><style>${CSS}</style></head><body>
<header><a href="index.html">All chapters</a><span class="title">${esc(story.title)} · Chapter ${num}</span><span>${prev ? `<a href="${prev}.html">Previous</a>` : ""}${prev && next ? " · " : ""}${next ? `<a href="${next}.html">Next</a>` : ""}</span></header>
<main>${body}
${next ? `<a class="next" href="${next}.html">Next chapter</a>` : `<p class="next">The end</p>`}</main>
<footer><audio controls preload="metadata" src="${esc(audioSrc)}"></audio><button id="follow" hidden>Follow</button></footer>
<script>${SCRIPT}</script></body></html>`;
}

function indexPage(story, items) {
  const rows = items.map((c) => `<li><a href="${c.id}.html">${c.thumb ? `<img src="${esc(c.thumb)}" alt="">` : ""}<span><b>Chapter ${Number(c.id.replace(/\D/g, ""))}</b><br><small>${esc(c.headings)} · ${Math.round(c.seconds / 60)} min</small></span></a></li>`).join("\n");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(story.title)}</title><style>${CSS}</style></head><body>
<main><h1>${esc(story.title)}</h1>${story.source?.author ? `<p>${esc(story.source.author)}</p>` : ""}<ol class="chapters">${rows}</ol></main></body></html>`;
}

function main() {
  const argv = process.argv.slice(2);
  const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
  const folderArg = argv.find((x, i) => !x.startsWith("--") && !["--style", "--out"].includes(argv[i - 1]));
  const style = opt("--style");
  if (!folderArg || argv.includes("--help")) {
    console.log("Usage: node build-player.mjs <story-folder> --style cinematic [--out player]");
    process.exit(folderArg ? 0 : 2);
  }
  const folder = resolve(folderArg);
  const story = JSON.parse(readFileSync(join(folder, "story.json"), "utf8"));
  const tlFile = join(folder, "timeline.json");
  if (!existsSync(tlFile)) { console.error("error: no timeline.json; voice the story with storytime first"); process.exit(2); }
  const timeline = JSON.parse(readFileSync(tlFile, "utf8"));
  const chapters = JSON.parse(readFileSync(join(folder, "chapters.json"), "utf8")).chapters;
  const out = join(folder, opt("--out", "player"));
  mkdirSync(out, { recursive: true });
  const panelDir = style ? join(folder, "panels", style) : null;
  if (style && !existsSync(panelDir)) console.error(`warning: no panels in ${panelDir}; pages show each panel's text instead`);
  const panelSrc = (id) => (panelDir && existsSync(join(panelDir, `${id}.png`)) ? link(out, join(panelDir, `${id}.png`)) : null);
  const voiced = chapters.filter((c) => timeline.chapters.some((t) => t.id === c.id));
  const items = [];
  let missing = 0;
  voiced.forEach((c, i) => {
    const timing = timeline.chapters.find((t) => t.id === c.id);
    const blocks = chapterBlocks(story, c, timing);
    missing += blocks.filter((b) => b.kind === "panel" && !panelSrc(b.id)).length;
    const html = chapterPage({ story, chapter: c, timing, blocks, panelSrc, audioSrc: link(out, join(folder, timing.file)),
      prev: voiced[i - 1]?.id, next: voiced[i + 1]?.id });
    writeFileSync(join(out, `${c.id}.html`), html);
    const firstPanel = blocks.find((b) => b.kind === "panel");
    items.push({ id: c.id, seconds: timing.seconds, thumb: firstPanel && panelSrc(firstPanel.id),
      headings: [...new Set(blocks.filter((b) => b.kind === "scene").map((b) => b.heading.replace(/^(INT\.|EXT\.)\s*/, "").replace(/\s*-.*$/, "").toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase())))].join(", ") });
  });
  writeFileSync(join(out, "index.html"), indexPage(story, items));
  const skipped = chapters.length - voiced.length;
  console.log(`wrote ${voiced.length} chapter page(s) and index.html in ${out}${skipped ? `; ${skipped} chapter(s) have no audio yet` : ""}${missing ? `; ${missing} panel(s) not drawn yet, shown as text` : ""}`);
  console.log(`open ${pathToFileURL(join(out, "index.html")).href}`);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
