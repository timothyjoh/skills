// The starter film: a small figure in a bright coat walks toward a broken ring of stone at sunset, stops and looks up.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { figure } from "./figure.mjs";
import { bank, ring, sun } from "./models.mjs";

const round = (v) => Math.round(v * 1e4) / 1e4;

/** An object of the scene for a model whose own zero stands at `at`, turned by yaw degrees and scaled. */
function place(folder, name, file, made, { at, yaw = 0, scale = 1, ...rest }) {
  fs.writeFileSync(path.join(folder, "meshes", file), made.bytes);
  const a = yaw * Math.PI / 180, [x, y, z] = made.centre.map((v) => v * scale);
  return { name, size: made.size.map((v) => round(v * scale)), at: [at[0] + x * Math.cos(a) - y * Math.sin(a), at[1] + x * Math.sin(a) + y * Math.cos(a), at[2] + z].map(round), ...(yaw && { yaw }), ...rest, build: { kind: "mesh", file: `meshes/${file}`, digest: crypto.createHash("sha256").update(made.bytes).digest("hex"), ...rest.build } };
}

const plain = (colour, more = {}) => ({ kind: "material.plain", values: { colour, roughness: [0.95], ...more } });

/** Everything the film is made of, in `folder`. acts: see figure.mjs. */
export function writeStarter(folder, { seconds = 6, size = [1080, 1920], acts } = {}) {
  fs.mkdirSync(path.join(folder, "meshes"), { recursive: true });
  acts ??= { seconds, wind: 0.12, acts: [{ do: "walk", from: -0.8, steps: Math.max(1, Math.round((seconds * 0.62 + 0.8) * 1.8) - 1) }, { do: "look", from: round(seconds * 0.6), pitch: -18 }] };
  fs.writeFileSync(path.join(folder, "acts.json"), `${JSON.stringify(acts, null, 1)}\n`);
  const tall = size[1] > size[0], person = figure(acts);
  const scene = {
    schema: "rendom.scene/1", name: path.basename(path.resolve(folder)).replace(/[^a-z0-9_]+/gi, "_").toLowerCase() || "film", frame: size, seed: 11,
    film: { picture: "gouache", picture_values: {
      line: [0], grain: [0.35], paint: [0.9],
      sky_low: [0.98, 0.70, 0.34], sky_mid: [0.90, 0.38, 0.17], sky_high: [0.50, 0.14, 0.25], light_tint: [1.0, 0.62, 0.30], shadow_tint: [0.27, 0.13, 0.31],
      dark_shd: [0.09, 0.05, 0.13], dark_mid: [0.22, 0.12, 0.27], dark_lit: [0.86, 0.40, 0.18], air_shd: [0.46, 0.16, 0.27], air_lit: [0.93, 0.50, 0.25],
    } },
    objects: [
      { name: "ground", class: "stage", size: [2400, 2400, 0.2], at: [0, 600, -0.1], look: "land", into: ["ring", "bank", "figure"], build: { kind: "plane" } },
      place(folder, "ring", "ring.glb", ring(), { at: [3, 62, -1.2], class: "free", size_reason: "the giant", hangs: "sunk in the ground", look: "stone", into: ["ground"] }),
      place(folder, "sun", "sun.glb", sun(), { at: [6, 900, 150], scale: 130, class: "free", size_reason: "a flat sun far behind", hangs: "in the sky", look: "sun", build: { parts: { sun: "sun", ring_1: "ring_1", ring_2: "ring_2", ring_3: "ring_3", ring_4: "ring_4" } } }),
      place(folder, "bank", "bank.glb", bank(), { at: [0, -4.2, -0.35], scale: 9, class: "free", size_reason: "black land in front", hangs: "on the ground", look: "black", into: ["ground"] }),
      place(folder, "figure", "figure.glb", person, { at: [-0.4, 0, 0], yaw: 180, class: "person", hangs: "its feet are placed by figure.mjs", look: "coat", into: ["ground"], build: { parts: { coat: "coat", dark: "dark" } } }),
    ],
    looks: {
      land: plain([0.10, 0.045, 0.075]), stone: plain([0.075, 0.04, 0.10]), black: plain([0.006, 0.003, 0.009]), coat: plain([0.95, 0.52, 0.02]), dark: plain([0.012, 0.007, 0.02]),
      sun: plain([1, 0.86, 0.56], { glow: [3.2, 2.7, 1.7] }), ring_1: plain([1, 0.66, 0.28], { glow: [1.5, 0.85, 0.3] }), ring_2: plain([0.96, 0.46, 0.16], { glow: [1.0, 0.36, 0.09] }), ring_3: plain([0.82, 0.27, 0.12], { glow: [0.62, 0.15, 0.06] }), ring_4: plain([0.55, 0.13, 0.15], { glow: [0.3, 0.05, 0.06] }),
      light: { kind: "light.key", values: { direction: [-0.86, 0.34, 0.38], colour: [1, 0.52, 0.2], strength: [4.4], size: [0.8] } },
      sky: { kind: "light.sky", values: { low: [0.95, 0.5, 0.2], high: [0.24, 0.05, 0.13], fall: [0.5], fill: [0.05, 0.025, 0.08] } },
    },
    shots: [{ name: "s1", from: 0, to: seconds, shutter: 0, camera: [
      { at: 0, pos: tall ? [-2.2, -8.2, 1.9] : [-2.6, -9.5, 1.7], target: tall ? [0.4, 30, 9.5] : [2, 30, 6.4], vfov: tall ? 52 : 36, ease: "line" },
      { at: seconds, pos: tall ? [-2.0, -6.9, 2.1] : [-2.4, -8.2, 1.9], target: tall ? [0.4, 30, 10.2] : [2, 30, 6.8], vfov: tall ? 52 : 36 },
    ] }],
  };
  fs.writeFileSync(path.join(folder, "scene.json"), `${JSON.stringify(scene, null, 1)}\n`);
  fs.writeFileSync(path.join(folder, "time.json"), `${JSON.stringify({ rate: [24, 1], end: Math.round(seconds * 48000), strikes: {} })}\n`);
  fs.writeFileSync(path.join(folder, ".gitignore"), "out/\n");
  return { film: path.resolve(folder), scene: "scene.json", frames: Math.round(seconds * 24), size, walks_m: person.walks };
}
