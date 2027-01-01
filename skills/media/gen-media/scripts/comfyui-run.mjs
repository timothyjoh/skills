#!/usr/bin/env node
// Runs one ComfyUI API-format workflow with a new prompt, seed, size and optional
// reference image, waits for it, and saves the image or video.
// Usage: node comfyui-run.mjs <workflow.api.json> --prompt "..." --out out.png
//          [--negative "..."] [--seed N] [--width W --height H] [--frames N] [--image ref.png]
//          [--url http://127.0.0.1:8188] [--timeout 1800] [--log media.jsonl]
// Nodes are found by their title (_meta.title): POSITIVE, NEGATIVE, LATENT, SAMPLER,
// SAVE, and REFERENCE for a LoadImage node. A text node may be a string primitive (input
// "value"). --frames sets the LATENT node's "length" in a video workflow.
// The server URL can also come from COMFYUI_URL.
// It never interrupts or clears the server's queue.
import { appendFileSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

export const TITLES = ["POSITIVE", "NEGATIVE", "LATENT", "SAMPLER", "SAVE", "REFERENCE"];

export function findNode(workflow, title) {
  const hits = Object.entries(workflow).filter(([, n]) => n && n._meta && n._meta.title === title);
  if (hits.length > 1) throw new Error(`workflow has ${hits.length} nodes titled ${title}; keep one`);
  return hits.length ? { id: hits[0][0], node: hits[0][1] } : null;
}

function need(workflow, title, why) {
  const hit = findNode(workflow, title);
  if (!hit) throw new Error(`workflow has no node titled ${title}, needed for ${why}. Set the node's title in ComfyUI and save the API format again`);
  return hit.node;
}

function setText(node, text, title) {
  const key = ["text", "prompt", "positive", "negative", "value"].find((k) => typeof node.inputs[k] === "string");
  if (!key) throw new Error(`node ${title} has no text input to set`);
  node.inputs[key] = text;
}

// Returns a copy of the workflow with the caller's values put in.
export function applyInputs(workflow, o) {
  const wf = structuredClone(workflow);
  if (o.prompt !== undefined) setText(need(wf, "POSITIVE", "--prompt"), o.prompt, "POSITIVE");
  if (o.negative !== undefined) setText(need(wf, "NEGATIVE", "--negative"), o.negative, "NEGATIVE");
  if (o.width !== undefined || o.height !== undefined) {
    const n = need(wf, "LATENT", "--width and --height");
    if (o.width !== undefined) n.inputs.width = o.width;
    if (o.height !== undefined) n.inputs.height = o.height;
  }
  if (o.frames !== undefined) {
    const n = need(wf, "LATENT", "--frames");
    if (!("length" in n.inputs)) throw new Error("node LATENT has no length input, so it is not a video latent");
    n.inputs.length = o.frames;
  }
  if (o.seed !== undefined) {
    const n = need(wf, "SAMPLER", "--seed");
    const key = ["seed", "noise_seed"].find((k) => k in n.inputs);
    if (!key) throw new Error("node SAMPLER has no seed or noise_seed input");
    n.inputs[key] = o.seed;
  }
  if (o.image !== undefined) need(wf, "REFERENCE", "--image").inputs.image = o.image;
  if (o.prefix !== undefined) need(wf, "SAVE", "the output name").inputs.filename_prefix = o.prefix;
  return wf;
}

// The saved image of a finished history entry: the SAVE node's first image, else the first image of any node.
export function pickImage(entry, saveId) {
  const outputs = (entry && entry.outputs) || {};
  const pool = saveId && outputs[saveId] ? [outputs[saveId]] : Object.values(outputs);
  for (const out of pool) if (out.images && out.images.length) return out.images[0];
  return null;
}

export function parseArgs(argv) {
  const o = { url: process.env.COMFYUI_URL || "http://127.0.0.1:8188", timeout: 1800 };
  const nums = new Set(["seed", "width", "height", "frames", "timeout"]);
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) { pos.push(a); continue; }
    const k = a.slice(2);
    const v = argv[++i];
    if (v === undefined) throw new Error(`${a} needs a value`);
    if (nums.has(k)) { if (!/^\d+$/.test(v)) throw new Error(`${a} must be a whole number`); o[k] = Number(v); }
    else if (["prompt", "negative", "out", "image", "url", "log"].includes(k)) o[k] = v;
    else throw new Error(`unknown option ${a}`);
  }
  o.workflow = pos[0];
  if (!o.workflow || !o.out) throw new Error("usage: comfyui-run.mjs <workflow.api.json> --prompt \"...\" --out out.png [--negative ...] [--seed N] [--width W --height H] [--frames N] [--image ref.png] [--url ...] [--timeout s] [--log media.jsonl]");
  return o;
}

async function call(url, init) {
  const r = await fetch(url, init);
  if (!r.ok) throw new Error(`${init && init.method ? init.method : "GET"} ${url} -> ${r.status} ${await r.text().catch(() => "")}`.trim());
  return r;
}

export async function run(o, log = console.log) {
  const base = o.url.replace(/\/$/, "");
  const workflow = JSON.parse(readFileSync(o.workflow, "utf8"));
  let image;
  if (o.image) {
    const form = new FormData();
    form.append("image", new Blob([readFileSync(o.image)]), basename(o.image));
    form.append("overwrite", "true");
    const up = await (await call(`${base}/upload/image`, { method: "POST", body: form })).json();
    image = up.subfolder ? `${up.subfolder}/${up.name}` : up.name;
  }
  const prefix = `gen-media/${basename(o.out).replace(/\.[^.]+$/, "")}`;
  const wf = applyInputs(workflow, { prompt: o.prompt, negative: o.negative, seed: o.seed, width: o.width, height: o.height, frames: o.frames, image, prefix: findNode(workflow, "SAVE") ? prefix : undefined });
  const started = Date.now();
  const queued = await (await call(`${base}/prompt`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt: wf, client_id: randomUUID() }) })).json();
  if (!queued.prompt_id) throw new Error(`ComfyUI did not queue the workflow: ${JSON.stringify(queued.node_errors || queued.error || queued)}`);
  const id = queued.prompt_id;
  for (;;) {
    if (Date.now() - started > o.timeout * 1000) throw new Error(`no result after ${o.timeout} s (prompt ${id} is still queued or running; it was not cancelled)`);
    const hist = await (await call(`${base}/history/${id}`)).json();
    const entry = hist[id];
    if (entry && entry.status && entry.status.status_str === "error") {
      const msg = (entry.status.messages || []).find((m) => m[0] === "execution_error");
      throw new Error(`ComfyUI failed: ${msg ? `${msg[1].node_type}: ${msg[1].exception_message}` : "execution error"}`);
    }
    if (entry && entry.status && entry.status.completed) {
      const save = findNode(wf, "SAVE");
      const img = pickImage(entry, save && save.id);
      if (!img) throw new Error("the workflow finished but saved no image or video");
      const q = new URLSearchParams({ filename: img.filename, subfolder: img.subfolder || "", type: img.type || "output" });
      const bytes = Buffer.from(await (await call(`${base}/view?${q}`)).arrayBuffer());
      writeFileSync(o.out, bytes);
      const seconds = Number(((Date.now() - started) / 1000).toFixed(1));
      const record = { file: o.out, engine: "comfyui", model: basename(o.workflow).replace(/\.api\.json$|\.json$/, ""), prompt: o.prompt ?? null, negative: o.negative ?? null, input_images: o.image ? [o.image] : [], seed: o.seed ?? null, width: o.width ?? null, height: o.height ?? null, frames: o.frames ?? null, seconds, cost: "local", at: new Date().toISOString() };
      if (o.log) appendFileSync(o.log, JSON.stringify(record) + "\n");
      log(JSON.stringify(record));
      return record;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let o;
  try { o = parseArgs(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(2); }
  run(o).catch((e) => { console.error(e.message); process.exit(1); });
}
