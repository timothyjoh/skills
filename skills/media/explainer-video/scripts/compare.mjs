#!/usr/bin/env node
// Put finished films side by side: compare.mp4 (labelled grid, first film's sound) and
// compare.html (play, scrub, per-film sound; open it with a file:// URL, no server needed).
//
//   node compare.mjs --films out/a.mp4,out/b.mp4 [--sound narration.wav] [--title "T"]
//
// Works on films from any engine; only needs ffmpeg. The label is the file's name. Both files go
// beside the first film. --sound plays that file in compare.mp4 instead of the first film's sound.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

// 5x7 letters, one row per 5-bit number, so labels need no font support in ffmpeg.
const GLYPHS = {
  a: [0, 0, 14, 1, 15, 17, 15], b: [16, 16, 30, 17, 17, 17, 30], c: [0, 0, 14, 16, 16, 17, 14], d: [1, 1, 15, 17, 17, 17, 15],
  e: [0, 0, 14, 17, 31, 16, 14], f: [6, 9, 8, 28, 8, 8, 8], g: [0, 15, 17, 17, 15, 1, 14], h: [16, 16, 30, 17, 17, 17, 17],
  i: [4, 0, 12, 4, 4, 4, 14], j: [2, 0, 6, 2, 2, 18, 12], k: [16, 16, 18, 20, 24, 20, 18], l: [12, 4, 4, 4, 4, 4, 14],
  m: [0, 0, 26, 21, 21, 21, 21], n: [0, 0, 30, 17, 17, 17, 17], o: [0, 0, 14, 17, 17, 17, 14], p: [0, 30, 17, 17, 30, 16, 16],
  q: [0, 15, 17, 17, 15, 1, 1], r: [0, 0, 22, 25, 16, 16, 16], s: [0, 0, 15, 16, 14, 1, 30], t: [8, 8, 28, 8, 8, 9, 6],
  u: [0, 0, 17, 17, 17, 19, 13], v: [0, 0, 17, 17, 17, 10, 4], w: [0, 0, 17, 17, 21, 21, 10], x: [0, 0, 17, 10, 4, 10, 17],
  y: [0, 17, 17, 17, 15, 1, 14], z: [0, 0, 31, 2, 4, 8, 31], 0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14],
  2: [14, 17, 1, 2, 4, 8, 31], 3: [31, 2, 4, 2, 1, 17, 14], 4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14],
  6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
  "-": [0, 0, 0, 31, 0, 0, 0],
};
const LABEL = 56;
function labelImage(text, width) {
  const chars = [...text.toLowerCase().replace(/[^a-z0-9]+/g, "-")];
  const k = Math.max(1, Math.min(4, Math.floor((width - 16) / (chars.length * 6))));
  const px = Buffer.alloc(width * LABEL, 0x1c);
  const x0 = Math.max(0, Math.floor((width - (chars.length * 6 - 1) * k) / 2));
  const y0 = Math.floor((LABEL - 7 * k) / 2);
  chars.forEach((c, i) =>
    GLYPHS[c].forEach((row, r) => {
      for (let b = 0; b < 5; b++)
        if ((row >> (4 - b)) & 1)
          for (let y = 0; y < k; y++)
            for (let x = 0; x < k; x++) {
              const X = x0 + (i * 6 + b) * k + x;
              if (X < width) px[(y0 + r * k + y) * width + X] = 255;
            }
    }),
  );
  return Buffer.concat([Buffer.from(`P5\n${width} ${LABEL}\n255\n`), px]);
}

const probe = (f) => JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", f], { encoding: "utf8" }));

export function compare({ films, sound, title = "Style comparison" }) {
  const info = films.map((f) => {
    const p = probe(f);
    const v = p.streams.find((s) => s.codec_type === "video");
    return { id: path.basename(f, path.extname(f)), w: v.width, h: v.height, audio: p.streams.some((s) => s.codec_type === "audio"), seconds: Number(p.format.duration) };
  });
  const { w, h } = info[0];
  const odd = info.filter((x) => x.w * h !== x.h * w);
  if (odd.length) throw new Error(`these films have another shape than ${info[0].id} (${w}x${h}): ${odd.map((x) => `${x.id} ${x.w}x${x.h}`).join(", ")}`);
  const dir = path.dirname(path.resolve(films[0]));
  const n = films.length;
  const tall = h > w;
  const cols = tall ? Math.min(n, 4) : n <= 4 ? Math.min(n, 2) : 3;
  const even = (x) => Math.round(x / 2) * 2;
  const cw = even(tall ? (w * 960) / h : 960);
  const ch = even(tall ? 960 : (h * 960) / w);
  const longest = Math.max(...info.map((x) => x.seconds));
  const mp4 = path.join(dir, "compare.mp4");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "compare-"));
  try {
    const labels = info.map((x, i) => {
      const f = path.join(tmp, `${i}.pgm`);
      fs.writeFileSync(f, labelImage(x.id, cw));
      return f;
    });
    // Each cell is the film on a dark strip with its label; the last frame holds if a film is shorter.
    const cells = info.map((_, i) => `[${i}:v]fps=30,scale=${cw}:${ch},setsar=1,pad=${cw}:${ch + LABEL}:0:${LABEL}:0x1c1c1c,tpad=stop_mode=clone:stop_duration=${longest}[v${i}];[v${i}][${n + i}:v]overlay=0:0:eof_action=repeat[c${i}]`);
    const layout = info.map((_, i) => `${(i % cols) * cw}_${Math.floor(i / cols) * (ch + LABEL)}`).join("|");
    const grid = n > 1 ? `${info.map((_, i) => `[c${i}]`).join("")}xstack=inputs=${n}:layout=${layout}:fill=0x111111,format=yuv420p[out]` : "[c0]format=yuv420p[out]";
    const audio = sound ? ["-map", `${2 * n}:a`] : info[0].audio ? ["-map", "0:a:0"] : [];
    execFileSync("ffmpeg", [
      "-y", "-loglevel", "error",
      ...films.flatMap((f) => ["-i", f]), ...labels.flatMap((f) => ["-i", f]), ...(sound ? ["-i", sound] : []),
      "-filter_complex", [...cells, grid].join(";"), "-map", "[out]", ...audio,
      "-t", String(longest), "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", mp4,
    ], { stdio: ["ignore", "inherit", "inherit"] });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const src = (f) => esc(path.relative(dir, path.resolve(f)).split(path.sep).map(encodeURIComponent).join("/"));
  const cards = films.map((f, i) => `<figure><figcaption>${esc(info[i].id)} <button>sound</button></figcaption><video src="${src(f)}" playsinline muted preload="auto"></video></figure>`).join("\n");
  const html = path.join(dir, "compare.html");
  fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}: style comparison</title>
<style>
:root{color-scheme:dark}body{margin:0;background:#111;color:#eee;font:15px system-ui,sans-serif;padding:16px}
.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,${tall ? 220 : 420}px),1fr))}
figure{margin:0;background:#1c1c1c;border-radius:8px;overflow:hidden}figcaption{display:flex;justify-content:space-between;align-items:center;padding:8px 10px;font-weight:600}
video{display:block;width:100%;height:auto}button{background:#333;color:#eee;border:0;border-radius:4px;padding:4px 10px;cursor:pointer}button.on{background:#E3E302;color:#000}
.bar{display:flex;gap:10px;align-items:center;margin-bottom:12px}input[type=range]{flex:1}
</style>
<div class="bar"><button id="play">Play all</button><input id="scrub" type="range" min="0" max="1000" value="0" aria-label="Position"><span id="time">0.0 s</span></div>
<div class="grid">${cards}</div>
<script>
const vids=[...document.querySelectorAll('video')],lead=vids[0],play=document.getElementById('play'),snd=[...document.querySelectorAll('figcaption button')];
play.onclick=()=>{const go=lead.paused;vids.forEach(v=>go?v.play():v.pause())};
lead.onplay=lead.onpause=()=>{play.textContent=lead.paused?'Play all':'Pause all'};
snd.forEach((b,i)=>b.onclick=()=>{vids.forEach((v,j)=>{v.muted=j!==i||!v.muted});snd.forEach((x,j)=>x.classList.toggle('on',!vids[j].muted))});
const scrub=document.getElementById('scrub');scrub.oninput=()=>{const t=scrub.value/1000*(lead.duration||0);vids.forEach(v=>v.currentTime=t)};
setInterval(()=>{if(!lead.duration)return;scrub.value=Math.round(lead.currentTime/lead.duration*1000);document.getElementById('time').textContent=lead.currentTime.toFixed(1)+' s';vids.forEach(v=>{if(v!==lead&&Math.abs(v.currentTime-lead.currentTime)>0.15)v.currentTime=lead.currentTime})},250);
</script>`);
  return { compare: mp4, compareHtml: pathToFileURL(html).href };
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const opt = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
  const films = opt("films")?.split(",").filter(Boolean) ?? [];
  if (films.length < 2) {
    console.error('usage: compare.mjs --films a.mp4,b.mp4 [--sound narration.wav] [--title "T"]');
    process.exit(2);
  }
  try {
    console.log(JSON.stringify(compare({ films, sound: opt("sound"), title: opt("title") }), null, 2));
  } catch (e) {
    console.error(`compare: ${e.message}`);
    process.exit(1);
  }
}
