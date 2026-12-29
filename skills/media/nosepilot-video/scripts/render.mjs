#!/usr/bin/env node
// Render a Nosepilot film page (film.html) with headless Chrome. No npm packages; needs Node 22+, Chrome and ffmpeg.
//
//   node render.mjs film.html --stills 1,2.5,4 [--out stills.jpg] [--cols 4] [--width 480]
//   node render.mjs film.html --every 0.5 [--from 0 --to 10] [--out sheet.jpg]     one still every 0.5 s, and the last frame
//   node render.mjs film.html --out film.mp4 [--from S --to S] [--scale 0.5] [--workers 4]
//
// Set CHROME_PATH if Chrome is not found. Any page error stops the run and is printed.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const die = (m) => { console.error('error: ' + m); process.exit(1); };
const opt = {}; let page;
if (process.argv.some((a) => a === '--help' || a === '-h')) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 8).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(0); }
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a.startsWith('--')) { if (process.argv[i + 1] === undefined) die(`${a} needs a value`); opt[a.slice(2)] = process.argv[++i]; } else page = a;
}
for (const k of Object.keys(opt)) if (!['stills', 'every', 'from', 'to', 'out', 'cols', 'width', 'scale', 'workers'].includes(k)) die(`unknown option --${k}`);
if (!page || !fs.existsSync(page)) die('usage: render.mjs film.html --stills 1,2,3 | --every 0.5 | --out film.mp4');
const chrome = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'].find((p) => p && fs.existsSync(p));
if (!chrome) die('Chrome not found; set CHROME_PATH');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nosepilot-'));
const kids = []; let done = false;
const cleanup = () => { if (done) return; done = true; kids.forEach((k) => k.kill()); for (let i = 0; i < 20; i++) { try { fs.rmSync(tmp, { recursive: true, force: true }); return; } catch { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100); } } };
process.on('exit', cleanup); process.on('SIGINT', () => process.exit(130));

async function open(n, scale) {
  const dir = path.join(tmp, 'p' + n);
  const kid = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check',
    '--allow-file-access-from-files', '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
  kids.push(kid);
  const pf = path.join(dir, 'DevToolsActivePort');
  for (let i = 0; !fs.existsSync(pf) || !fs.readFileSync(pf, 'utf8').includes('\n'); i++) { if (i > 200) die('Chrome did not start'); await new Promise((r) => setTimeout(r, 50)); }
  const port = fs.readFileSync(pf, 'utf8').split('\n')[0];
  const tab = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.type === 'page');
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const wait = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails; die('page: ' + (d.exception?.description || d.text)); } const w = wait.get(m.id); if (w) { wait.delete(m.id); w(m); } };
  const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async (x) => { const m = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (m.error) die(m.error.message); if (m.result.exceptionDetails) die('page: ' + (m.result.exceptionDetails.exception?.description || m.result.exceptionDetails.text)); return m.result.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  const u = pathToFileURL(path.resolve(page)); u.searchParams.set('render', 1); u.searchParams.set('scale', scale);
  await send('Page.navigate', { url: u.href });
  for (let i = 0; !(await ev('!!(window.film && window.drawAt)')); i++) { if (i > 200) die('the page never called FILM()'); await new Promise((r) => setTimeout(r, 50)); }
  const grab = async (t, q = 0.95) => Buffer.from(await ev(`(async()=>{drawAt(${t});const b=await new Promise(r=>film.canvas.toBlob(r,'image/jpeg',${q}));const a=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(s)})()`), 'base64');
  return { grab, info: await ev('({W:film.W,H:film.H,fps:film.fps,duration:film.duration})'), close: () => { ws.close(); kid.kill(); } };
}
const t0 = Date.now(), from = +(opt.from ?? 0);

if (opt.stills || opt.every) {
  const w = +(opt.width || 480), first = await open(0, 1), sc = (w * 1.0) / first.info.W; first.close();
  const p = await open(1, sc), end = Math.min(+(opt.to ?? p.info.duration), p.info.duration), times = opt.stills ? opt.stills.split(',').map(Number) : [];
  if (opt.every) for (let t = from; t < end - 1e-6; t += +opt.every) times.push(+t.toFixed(3));
  if (opt.every) times.push(+(end - 1 / p.info.fps).toFixed(3));
  if (times.some((t) => !Number.isFinite(t))) die('--stills wants seconds, such as 1,2.5,4');
  const cols = Math.min(+(opt.cols || 4), times.length), gap = 6;
  const jpgs = []; for (const t of times) jpgs.push((await p.grab(Math.min(t, p.info.duration - 1 / p.info.fps), 0.9)).toString('base64'));
  // the sheet is put together in the page, with the time written on every still
  const html = path.join(tmp, 'sheet.html'); const H = p.info.H, W = p.info.W, rows = Math.ceil(times.length / cols);
  fs.writeFileSync(html, `<script>window.film={W:${W},H:${H}};window.drawAt=()=>{};window.sheet=(async()=>{const c=document.createElement('canvas');c.width=${cols * (W + gap)};c.height=${rows * (H + gap)};const x=c.getContext('2d');x.fillStyle='#777';x.fillRect(0,0,c.width,c.height);const J=${JSON.stringify(jpgs)},T=${JSON.stringify(times)};for(let i=0;i<J.length;i++){const im=new Image();im.src='data:image/jpeg;base64,'+J[i];await im.decode();const X=(i%${cols})*${W + gap},Y=Math.floor(i/${cols})*${H + gap};x.drawImage(im,X,Y);x.font='bold 15px system-ui';const s=T[i].toFixed(2);x.fillStyle='#000a';x.fillRect(X,Y,x.measureText(s).width+10,20);x.fillStyle='#fff';x.fillText(s,X+5,Y+15)}film.canvas=c})()</script>`);
  const keep = page; page = html; const s = await open(2, 1); page = keep;
  const out = opt.out || 'stills.jpg'; const buf = await (async () => { for (let i = 0; i < 200; i++) { try { return await s.grab('(await sheet,0)', 0.9); } catch { await new Promise((r) => setTimeout(r, 50)); } } })();
  fs.writeFileSync(out, buf); console.log(`${out}: ${times.length} stills, ${((Date.now() - t0) / 1000).toFixed(1)} s`); process.exit(0);
}

if (!opt.out) die('--out film.mp4 is missing');
const scale = +(opt.scale || 1), workers = Math.max(1, +(opt.workers || 4)), a = await open(0, scale);
if (a.info.W % 2 || a.info.H % 2) die(`the frame is ${a.info.W}x${a.info.H}; choose a --scale that gives even numbers`);
const { fps } = a.info, f0 = Math.round(from * fps), f1 = Math.round(Math.min(+(opt.to ?? a.info.duration), a.info.duration) * fps), total = f1 - f0; if (total <= 0) die('nothing to render: --from is after --to');
const tabs = [a, ...(await Promise.all(Array.from({ length: Math.min(workers, total) - 1 }, (_, i) => open(i + 1, scale))))];
let count = 0;
const parts = await Promise.all(tabs.map(async (tab, i) => {
  const s = f0 + Math.floor((total * i) / tabs.length), e = f0 + Math.floor((total * (i + 1)) / tabs.length), file = path.join(tmp, `part${i}.mp4`);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(fps), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'fast', '-crf', '15',
    '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const ended = new Promise((r) => ff.on('close', r)); ff.on('error', () => die('ffmpeg not found'));
  for (let f = s; f < e; f++) { if (!ff.stdin.write(await tab.grab(f / fps))) await new Promise((r) => ff.stdin.once('drain', r)); if (++count % 300 === 0) console.log(`${count}/${total} frames`); }
  ff.stdin.end(); if (await ended) die('ffmpeg failed'); return file;
}));
const list = path.join(tmp, 'list.txt'); fs.writeFileSync(list, parts.map((p) => `file '${p.replaceAll('\\', '/')}'`).join('\n'));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', opt.out]);
console.log(`${opt.out}: ${total} frames, ${a.info.W}x${a.info.H} at ${fps} fps, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(0);
