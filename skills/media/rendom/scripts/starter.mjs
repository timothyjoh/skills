// The starter film: a small figure in a bright coat walks toward a broken ring of stone at sunset, stops and looks up.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { figure } from "./figure.mjs";
import { bank, ring, sun } from "./models.mjs";

const round = (v) => Math.round(v * 1e4) / 1e4;

/** An object of the scene for a model whose own zero stands at `at`, turned by yaw degrees and scaled. */
function place(folder, name, file, made, { at, yaw = 0, scale = 1, ...rest }) {
  fs.writeFileSync(path.join(folder, "meshes", file), made.bytes);
  const a = yaw * Math.PI / 180, [x, y, z] = made.centre.map((v) => v * scale);
  return { name, size: made.size.map((v) => round(v * scale)), at: [at[0] + x * Math.cos(a) - y * Math.sin(a), at[1] + x * Math.sin(a) + y * Math.cos(a), at[2] + z].map(round), ...(yaw && { yaw }), ...rest, build: { kind: "mesh", file: `meshes/${file}`, digest: crypto.createHash("sha256").update(made.bytes).digest("hex"), ...rest.build } };
}

const ink = (hex) => [1, 3, 5].map((i) => round(parseInt(hex.slice(i, i + 2), 16) / 255));
/** A material in one colour, given as it will be seen. Its numbers in the scene are linear. */
const flat = (hex, more = {}) => ({ kind: "material.plain", values: { colour: ink(hex).map((v) => round(v ** 2.2)), roughness: [0.95], ...more } });
/** The same that the picture leaves flat and unshaded. */
const glow = (hex) => flat(hex, { glow: [1, 1, 1] });

/** Everything the film is made of, in `folder`. acts: see figure.mjs. */
export function writeStarter(folder, { seconds = 6, size = [1080, 1920], acts } = {}) {
  fs.mkdirSync(path.join(folder, "meshes"), { recursive: true });
  acts ??= { seconds, wind: 0.08, acts: [{ do: "walk", from: -0.8, steps: Math.max(1, Math.round((seconds * 0.62 + 0.8) * 1.8) - 1) }, { do: "look", from: round(seconds * 0.6), pitch: -18 }] };
  fs.writeFileSync(path.join(folder, "acts.json"), `${JSON.stringify(acts, null, 1)}\n`);
  const tall = size[1] > size[0], person = figure(acts);
  const scene = {
    schema: "rendom.scene/1", name: path.basename(path.resolve(folder)).replace(/[^a-z0-9_]+/gi, "_").toLowerCase() || "film", frame: size, seed: 11,
    film: { picture: "poster.slang", picture_values: {
      sky_1: ink("#f0a03c"), sky_2: ink("#d8542a"), sky_3: ink("#9c2238"), sky_4: ink("#4a1236"), sky_at: [6, 15, 25],
      deep: [0.50, 0.36, 0.46], shade: [0.78, 0.63, 0.66], mid: [0.92, 0.83, 0.80], haze: ink("#c8501e"), haze_from: [95], grain: [0.6],
    } },
    objects: [
      { name: "ground", class: "stage", size: [2400, 2400, 0.2], at: [0, 600, -0.1], look: "land", into: ["ring", "bank", "figure"], build: { kind: "plane" } },
      place(folder, "ring", "ring.glb", ring(), { at: [1.7, 62, -0.6], class: "free", size_reason: "the giant", hangs: "sunk in the ground", look: "stone", into: ["ground"], build: { parts: { stone: "stone", edge: "edge" } } }),
      place(folder, "sun", "sun.glb", sun(), { at: [18, 900, 128], scale: 107, class: "free", size_reason: "a flat sun far behind", hangs: "in the sky", look: "sun", build: { parts: { sun: "sun", ring_1: "ring_1", ring_2: "ring_2", ring_3: "ring_3", ring_4: "ring_4" } } }),
      place(folder, "bank", "bank.glb", bank({ high: tall ? 0.13 : 0.05 }), { at: tall ? [-1.3, -8, 1.2] : [-2.6, -11, 0.95], scale: tall ? 6 : 15, class: "free", size_reason: "black land in front", hangs: "on the ground", look: "black", into: ["ground"] }),
      place(folder, "figure", "figure.glb", person, { at: [-0.4, 0, 0], yaw: 180, class: "person", hangs: "its feet are placed by figure.mjs", look: "coat", into: ["ground"], build: { parts: { coat: "coat", dark: "dark" } } }),
    ],
    looks: {
      land: flat("#6e1c2a"), stone: flat("#4c2150"), edge: flat("#ff9440"), black: flat("#0b0410"), coat: flat("#ffcc22"), dark: flat("#1d0a20"),
      sun: glow("#ffd76a"), ring_1: glow("#fbb040"), ring_2: glow("#f2852e"), ring_3: glow("#dd5226"), ring_4: glow("#b52e30"),
      light: { kind: "light.key", values: { direction: [-0.86, -0.06, 0.42], colour: [1, 0.52, 0.2], strength: [4.4], size: [0.8] } },
      sky: { kind: "light.sky", values: { low: [0.95, 0.5, 0.2], high: [0.24, 0.05, 0.13], fall: [0.5], fill: [0.05, 0.025, 0.08] } },
    },
    shots: [{ name: "s1", from: 0, to: seconds, shutter: 0, camera: [
      { at: 0, pos: tall ? [-1.4, -14, 3.2] : [-2.8, -18, 2.4], target: tall ? [0.6, 31, 8.7] : [-1, 27, 8.7], vfov: tall ? 52 : 38, ease: "line" },
      { at: seconds, pos: tall ? [-1.3, -13.2, 3.3] : [-2.7, -17, 2.5], target: tall ? [0.6, 31, 9.1] : [-1, 27, 9.1], vfov: tall ? 52 : 38 },
    ] }],
  };
  fs.copyFileSync(fileURLToPath(new URL("./poster.slang", import.meta.url)), path.join(folder, "poster.slang"));
  fs.writeFileSync(path.join(folder, "scene.json"), `${JSON.stringify(scene, null, 1)}\n`);
  fs.writeFileSync(path.join(folder, "time.json"), `${JSON.stringify({ rate: [24, 1], end: Math.round(seconds * 48000), strikes: {} })}\n`);
  fs.writeFileSync(path.join(folder, ".gitignore"), "out/\n");
  return { film: path.resolve(folder), scene: "scene.json", frames: Math.round(seconds * 24), size, walks_m: person.walks };
}
