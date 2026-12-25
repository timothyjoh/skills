#!/usr/bin/env node
// Render stills, films and the side-by-side comparison.
//
//   node tools/render.mjs --stills                   # one still per beat, every style
//   node tools/render.mjs --stills --frames 0,45,300 --styles cartoon-3d
//   node tools/render.mjs                            # every style to out/<id>.mp4, then compare
//   node tools/render.mjs --styles a,b --no-compare
//
// Bundles once, then renders in headless Chrome with ANGLE so three.js has WebGL.
// Stills go to out/stills/<id>/f<frame>.png and films to out/<id>.mp4. With two or more films,
// tools/compare.mjs writes out/compare.mp4 and out/compare.html.

import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { compare } from "./compare.mjs";

const root = process.cwd();
const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : d;
};

const proj = JSON.parse(fs.readFileSync(path.join(root, "src/data/project.json"), "utf8"));
const beats = JSON.parse(fs.readFileSync(path.join(root, "src/data/beats.json"), "utf8"));
const ids = opt("styles") ? opt("styles").split(",") : proj.styles;
const unknown = ids.filter((id) => !proj.styles.includes(id));
if (unknown.length) {
  console.error(`not in project.json styles: ${unknown.join(", ")} (run new-project.mjs --styles to add them)`);
  process.exit(2);
}
const chromiumOptions = { gl: "angle" };
const concurrency = opt("concurrency") ? Number(opt("concurrency")) : null;

console.log("bundling...");
const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts"), publicDir: path.join(root, "public") });
const out = path.join(root, "out");
fs.mkdirSync(out, { recursive: true });

if (flag("stills")) {
  const fps = proj.fps;
  const frames = opt("frames")
    ? opt("frames").split(",").map(Number)
    : beats.length
      ? beats.map((b) => Math.min(proj.durationInFrames - 1, Math.round(((b.start + b.end) / 2) * fps)))
      : [0, Math.floor(proj.durationInFrames / 2), proj.durationInFrames - 1];
  const written = [];
  for (const id of ids) {
    const composition = await selectComposition({ serveUrl, id, chromiumOptions });
    for (const frame of frames) {
      const output = path.join(out, "stills", id, `f${String(frame).padStart(5, "0")}.png`);
      await renderStill({ composition, serveUrl, output, frame, chromiumOptions, imageFormat: "png" });
      written.push(output);
    }
    console.log(`${id}: ${frames.length} stills`);
  }
  console.log(JSON.stringify({ stills: written }, null, 2));
  process.exit(0);
}

const films = [];
for (const id of ids) {
  const composition = await selectComposition({ serveUrl, id, chromiumOptions });
  const output = path.join(out, `${id}.mp4`);
  let last = -1;
  await renderMedia({
    composition, serveUrl, codec: "h264", crf: 18, outputLocation: output, chromiumOptions, concurrency,
    onProgress: ({ progress }) => {
      const p = Math.floor(progress * 10);
      if (p !== last) { last = p; process.stdout.write(`\r${id}: ${p * 10}%`); }
    },
  });
  process.stdout.write("\n");
  films.push(output);
}

const result = { films };
// Every finished film of this project's Remotion styles. For films from several engines, run
// tools/compare.mjs with the list of files.
const all = proj.styles.map((id) => path.join(out, `${id}.mp4`)).filter((f) => fs.existsSync(f));
if (!flag("no-compare") && all.length > 1) {
  const voice = path.join(root, "public/audio/narration.wav");
  Object.assign(result, compare({ films: all, sound: proj.narration && fs.existsSync(voice) ? voice : undefined, title: proj.title }));
}
console.log(JSON.stringify(result, null, 2));
