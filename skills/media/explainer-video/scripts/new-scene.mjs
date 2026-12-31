#!/usr/bin/env node
// Start or refresh one style's film on the scene kit (kit/): 2D canvas, SVG, shaders and three.js in HyperFrames.
//
//   node new-scene.mjs --dir <project>/hyperframes/<id> --narration <narrate out dir> [--aspect 9:16] [--short 1080]
//                      [--fps 30] [--fonts "Lora:700,Courier Prime:700"] [--title "T"]
//                      [--look dusk-poster]
//
// First run: a HyperFrames project (new-hyperframes.mjs), a local three.js, the kit in assets/kit/ and a stub
// assets/scene.js, which is yours. Run it again after the narration or the music (assets/bed.wav) changes: it
// replaces the voice, the film's length, assets/story.js and the kit, and leaves scene.js alone.
// --fonts takes Google Fonts families with their weights and can be given on any run. Poppins 700 is always there.
// --look starts from a ready-made look in place of the stub: its files go in assets/ on the first run and are then yours.
// The summary's "middles" are the seconds in the middle of each beat, for the first stills.

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { toFframesCaptions } from "./fframes-media.mjs";
import { page } from "./type-3d.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT = path.resolve(HERE, "../kit");
const THREE = "0.187.0";
// three.module.min.js of this version imports "./three.core.js", so the small core file is saved under that name.
const LIB = { "three.module.min.js": "build/three.module.min.js", "three.core.js": "build/three.core.min.js", "RoomEnvironment.js": "examples/jsm/environments/RoomEnvironment.js" };

// Looks that come with their own files, beside kit/.
export const LOOKS = { "dusk-poster": ["look.js", "figure.js", "scene.js"] };

const STUB = `// STUB: replace with the look in styles/<id>.md. The kit is described in references/kit.md.
// Everything on screen depends on the frame number alone: frames can render in any order.
import { beatAt, canvas2D, captions, show } from "./kit/kit.js";

const picture = canvas2D((ctx, frame, { width, height }) => {
  ctx.fillStyle = "#202020";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#888888";
  ctx.font = "700 48px Poppins";
  ctx.fillText(\`stub, beat \${beatAt(frame).index}\`, 80, 160);
});

show(picture, captions());
`;

async function get(url, as = "text") {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`could not download ${url} (${r.status})`);
  return as === "text" ? r.text() : Buffer.from(await r.arrayBuffer());
}

/** "Lora:700,Courier Prime:400:700" as [{ family, weights }]. */
export function parseFonts(list) {
  return list.split(",").map((s) => s.trim()).filter(Boolean).map((s) => {
    const [family, ...weights] = s.split(":").map((x) => x.trim());
    if (!/^[\w ]+$/.test(family) || weights.some((w) => !/^\d{3}i?$/.test(w))) throw new Error(`--fonts: cannot read "${s}"; write "Lora:700" or "Lora:700i" for italic`);
    return { family, weights: weights.length ? weights : ["400"] };
  });
}

// One file and one @font-face per family and weight, so a render never needs the network.
async function addFonts(dir, fonts) {
  const css = path.join(dir, "fonts.css");
  let text = fs.existsSync(css) ? fs.readFileSync(css, "utf8") : "";
  for (const { family, weights } of fonts) for (const w of weights) {
    const [weight, italic] = [w.slice(0, 3), w.endsWith("i")];
    const file = `${family.replace(/ /g, "")}-${w}.ttf`;
    if (text.includes(`url("${file}")`)) continue;
    const sheet = await get(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:ital,wght@${italic ? 1 : 0},${weight}`)
      .catch(() => (italic ? Promise.reject(new Error(`Google Fonts has no ${family} ${weight} italic`)) : get(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}`)));
    const url = /url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.ttf)\)/.exec(sheet)?.[1];
    if (!url) throw new Error(`Google Fonts gave no .ttf for ${family} ${w}`);
    fs.writeFileSync(path.join(dir, file), await get(url, "bytes"));
    text += `@font-face { font-family: "${family}"; font-weight: ${weight}; font-style: ${italic ? "italic" : "normal"}; src: url("${file}") format("truetype"); }\n`;
  }
  fs.writeFileSync(css, text);
}

/** The page of new-hyperframes.mjs, without its canvas and captions: the kit draws both. */
export function kitPage(html, fps = 30) {
  return page(html, fps)
    .replace(/<canvas id="stage"[^>]*><\/canvas>/, '<div id="scene" data-layout-ignore></div>')
    .replace('data-composition-id="main"', `data-composition-id="main" data-fps="${fps}"`)
    .replace(/ *#stage \{[^}]*\}\n/, "      #scene { position: absolute; inset: 0; }\n")
    .replace(/ *\.cap(?: p)? \{[^}]*\}\n/g, "")
    .replace("    <style>", `    <link rel="stylesheet" href="assets/fonts/fonts.css" />\n    <script type="importmap">{ "imports": { "three": "./assets/three.module.min.js", "three/RoomEnvironment": "./assets/RoomEnvironment.js" } }</script>\n    <style>`);
}

async function main() {
  const args = process.argv.slice(2);
  const opt = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
  if (!opt("dir") || !opt("narration")) {
    console.error('usage: new-scene.mjs --dir <project>/hyperframes/<id> --narration <narrate out dir> [--aspect 9:16] [--short 1080] [--fps 30] [--fonts "Lora:700"] [--title "T"] [--look dusk-poster]');
    process.exit(2);
  }
  const dir = path.resolve(opt("dir"));
  const narration = path.resolve(opt("narration"));
  const fps = Number(opt("fps") ?? 30);
  if (![24, 25, 30, 50, 60].includes(fps)) throw new Error("--fps takes 24, 25, 30, 50 or 60");
  const look = opt("look");
  if (args.includes("--look") && !Object.hasOwn(LOOKS, look ?? "")) throw new Error(`--look takes ${Object.keys(LOOKS).join(", ")}`);
  const fonts = parseFonts(`Poppins:700,${opt("fonts") ?? ""}`);
  const [assets, index] = [path.join(dir, "assets"), path.join(dir, "index.html")];
  const first = !fs.existsSync(path.join(dir, "hf"));
  if (!first && !fs.existsSync(path.join(assets, "kit"))) throw new Error(`${dir} is a HyperFrames project without the scene kit`);
  const lib = first ? await Promise.all(Object.entries(LIB).map(async ([f, from]) => [f, await get(`https://cdn.jsdelivr.net/npm/three@${THREE}/${from}`)])) : [];

  const pass = ["aspect", "short", "title"].flatMap((n) => (opt(n) ? [`--${n}`, opt(n)] : []));
  const made = spawnSync(process.execPath, [path.join(HERE, "new-hyperframes.mjs"), "--dir", dir, "--narration", narration, ...pass], { encoding: "utf8" });
  if (made.status !== 0) throw new Error((made.stderr || made.stdout).trim());
  if (first) {
    for (const [f, text] of lib) fs.writeFileSync(path.join(assets, f), text);
    if (look) for (const f of LOOKS[look]) fs.copyFileSync(path.resolve(HERE, "..", look, f), path.join(assets, f));
    else fs.writeFileSync(path.join(assets, "scene.js"), STUB);
    fs.writeFileSync(index, kitPage(fs.readFileSync(index, "utf8"), fps));
  }
  fs.cpSync(KIT, path.join(assets, "kit"), { recursive: true });
  await addFonts(path.join(assets, "fonts"), fonts);
  const html = fs.readFileSync(index, "utf8").replace(/\n *<div id="captions"[\s\S]*?\n {6}<\/div>/, "");
  fs.writeFileSync(index, html);

  const size = (k) => Number(new RegExp(`<div id="root"[^>]*data-${k}="([\\d.]+)"`).exec(html)[1]);
  const read = (f) => JSON.parse(fs.readFileSync(path.join(narration, f), "utf8"));
  const story = { width: size("width"), height: size("height"), fps: size("fps"), seconds: size("duration"), words: read("words.json"), beats: read("beats.json"), captions: toFframesCaptions(read("captions.json")).cues };
  fs.writeFileSync(path.join(assets, "story.js"), `// Written by new-scene.mjs. Do not edit.\nexport const STORY = ${JSON.stringify(story)};\n`);
  console.log(JSON.stringify({ dir, created: first, edit: path.join(assets, "scene.js"), size: `${story.width}x${story.height}`, fps: story.fps, seconds: story.seconds, words: story.words.length, bed: fs.existsSync(path.join(assets, "bed.wav")), middles: story.beats.map((b) => +((b.start + b.end) / 2).toFixed(2)).join(",") }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  main().catch((e) => {
    console.error(`new-scene: ${e.message}`);
    process.exit(1);
  });
}
