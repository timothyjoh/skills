#!/usr/bin/env node
// HappyWan video generation through the Venice API: quote, queue, poll, save.
// Node 18 or newer, no packages. The key comes from the environment variable VENICE_API_KEY only.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const API = "https://api.venice.ai/api/v1";
const POLL_MS = 10_000;

// Largest quote, in USD, that `run` pays without an explicit --max-cost.
const DEFAULT_MAX_COST = 2;

const MIME = {
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".mp4": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm",
  ".wav": "audio/wav", ".mp3": "audio/mpeg",
};

const USAGE = `usage:
  happywan.mjs check                                  key works, balance (free)
  happywan.mjs quote --prompt "..." [inputs] [options]  price only (free, no key)
  happywan.mjs run   --prompt "..." --out clip.mp4 [inputs] [options]
  happywan.mjs resume --out clip.mp4                  keep waiting for a queued job

inputs (a file path or an https URL; none means text to video):
  --image F  --last-frame F       exact first and last frame
  --ref-image F  --ref-video F  --ref-audio F   references, each repeatable
  --edit F                        change a clip (also takes --ref-image, --ref-audio)
  --extend F                      continue a clip

options:
  --prompt-file F   --duration 2..45 (5)   --resolution 480p|720p|1080p|4k (1080p)
  --aspect 16:9|9:16|1:1|4:3|3:4|21:9|adaptive   --no-audio   --prime   --hdr
  --max-cost USD (${DEFAULT_MAX_COST})   --timeout seconds (1800)`;

const VALUES = ["prompt", "prompt-file", "image", "last-frame", "edit", "extend", "duration", "resolution", "aspect", "out", "max-cost", "timeout"];
const LISTS = ["ref-image", "ref-video", "ref-audio"];
const SWITCHES = ["no-audio", "prime", "hdr"];

export function parseArgs(argv) {
  const [command, ...rest] = argv;
  if (!["check", "quote", "run", "resume"].includes(command)) throw new Error(USAGE);
  const o = { command, "ref-image": [], "ref-video": [], "ref-audio": [] };
  for (let i = 0; i < rest.length; i++) {
    const name = rest[i].replace(/^--/, "");
    if (!rest[i].startsWith("--") || ![...VALUES, ...LISTS, ...SWITCHES].includes(name)) throw new Error(`unknown argument ${rest[i]}\n${USAGE}`);
    if (SWITCHES.includes(name)) { o[name] = true; continue; }
    const value = rest[++i];
    if (value === undefined || value.startsWith("--")) throw new Error(`--${name} needs a value`);
    if (LISTS.includes(name)) o[name].push(value);
    else o[name] = value;
  }
  for (const name of ["max-cost", "timeout"]) {
    if (o[name] !== undefined && !(Number(o[name]) >= 0)) throw new Error(`--${name} must be a number`);
  }
  if (o["prompt-file"]) o.prompt = readFileSync(o["prompt-file"], "utf8").trim();
  return o;
}

const isUrl = (source) => /^https?:\/\//i.test(source);

function mediaUrl(source, kind) {
  if (isUrl(source)) return source;
  if (!existsSync(source)) throw new Error(`file not found: ${source}`);
  const mime = MIME[extname(source).toLowerCase()];
  if (!mime?.startsWith(`${kind}/`)) throw new Error(`${source} is not ${kind === "video" ? "a" : "an"} ${kind} type this script sends (${Object.keys(MIME).filter((e) => MIME[e].startsWith(kind)).join(", ")})`);
  return `data:${mime};base64,${readFileSync(source).toString("base64")}`;
}

function chooseMode(o) {
  const frames = Boolean(o.image || o["last-frame"]);
  const refs = o["ref-image"].length + o["ref-video"].length + o["ref-audio"].length > 0;
  const starts = [frames && "--image/--last-frame", o.edit && "--edit", o.extend && "--extend", refs && !o.edit && "--ref-*", o.edit && o["ref-video"].length && "--ref-video"].filter(Boolean);
  if (starts.length > 1) throw new Error(`${starts.join(" and ")} cannot be combined: each one is a different HappyWan model`);
  if (o.edit) return "video-to-video";
  if (o.extend) return "extend-video";
  if (frames) return "image-to-video";
  if (!refs) return "text-to-video";
  if (!o["ref-image"].length && !o["ref-video"].length) throw new Error("--ref-audio needs at least one --ref-image or --ref-video with it");
  return "reference-to-video";
}

export function buildRequest(o) {
  if (!o.prompt) throw new Error("--prompt or --prompt-file is required");
  const mode = chooseMode(o);
  const request = {
    model: `happywan-${o.prime ? "prime-" : ""}${mode}`,
    prompt: o.prompt,
    resolution: (o.resolution ?? "1080p").toLowerCase(),
    aspect_ratio: o.aspect ?? (["text-to-video", "reference-to-video"].includes(mode) ? "16:9" : "adaptive"),
    audio: !o["no-audio"],
  };
  if (mode === "video-to-video") {
    if (o.duration) throw new Error("--duration does not apply to --edit: the result is as long as the source clip");
  } else {
    request.duration = `${String(o.duration ?? 5).replace(/s$/, "")}s`;
  }
  if (o.hdr) request.hdr = true;
  if (o.image) request.image_url = mediaUrl(o.image, "image");
  if (o["last-frame"]) request.end_image_url = mediaUrl(o["last-frame"], "image");
  if (o.edit || o.extend) request.video_url = mediaUrl(o.edit ?? o.extend, "video");
  for (const kind of ["image", "video", "audio"]) {
    const list = o[`ref-${kind}`];
    if (list.length) request[`reference_${kind}_urls`] = list.map((s) => mediaUrl(s, kind));
  }
  // The files themselves, for measuring reference clips. Not sent.
  Object.defineProperty(request, "refVideos", { value: o["ref-video"], enumerable: false });
  return request;
}

function ffprobeSeconds(source) {
  try {
    return Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", source], { encoding: "utf8" }));
  } catch (e) {
    throw new Error(e.code === "ENOENT"
      ? "ffprobe (part of ffmpeg) is needed to price reference clips, and it is not on PATH"
      : `ffprobe could not read ${source}`);
  }
}

// Reference clips are billed by length, and /video/quote only counts them when told how long they are.
export function quoteBody(request, seconds = ffprobeSeconds) {
  const { model, duration, resolution, aspect_ratio, audio, hdr, video_url } = request;
  const body = { model, duration, resolution, aspect_ratio, audio, hdr, video_url };
  if (request.refVideos.length) body.reference_video_total_duration = Number(request.refVideos.reduce((sum, s) => sum + seconds(s), 0).toFixed(2));
  return JSON.parse(JSON.stringify(body));
}

function describe(status, body) {
  const parts = [`Venice ${status}: ${body.error?.message ?? body.error ?? "no message"}`];
  for (const issue of body.issues ?? []) parts.push(`  ${issue.path?.join(".") || "request"}: ${String(issue.message).slice(0, 300)}`);
  if (status === 401) parts.push("  Check VENICE_API_KEY (https://venice.ai/settings/api).");
  if (status === 402) parts.push("  Add credits at https://venice.ai/settings/api.");
  if (status === 413) parts.push("  Local files are sent inside the request, about 23 MB in total at most. Shrink them, or pass https URLs.");
  if (body.suggested_prompt) parts.push(`  Suggested prompt: ${body.suggested_prompt}`);
  if (body.credits_refunded !== undefined) parts.push(body.credits_refunded ? "  The charge was refunded." : "  The charge was NOT refunded.");
  return parts.join("\n");
}

// A process keeps the environment it started with, so an agent app that was already running
// never sees a key added later. On Windows, read the stored user variable directly.
function windowsUserKey() {
  if (process.platform !== "win32") return undefined;
  try {
    const out = execFileSync("reg.exe", ["query", "HKCU\\Environment", "/v", "VENICE_API_KEY"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], windowsHide: true });
    return out.match(/VENICE_API_KEY\s+REG_\w+\s+(\S+)/)?.[1];
  } catch {
    return undefined;
  }
}

const isVideo = (res) => (res.headers.get("content-type") ?? "").startsWith("video/");
const readJson = (res) => res.json().catch(() => ({}));

export async function main(argv, deps = {}) {
  const { fetch = globalThis.fetch, env = process.env, storedKey = windowsUserKey, seconds = ffprobeSeconds, log = console.log, note = console.error,
    sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = deps;
  const o = parseArgs(argv);

  const key = () => {
    const value = env.VENICE_API_KEY?.trim() || storedKey();
    if (!value) throw new Error("VENICE_API_KEY is not set. Create a key at https://venice.ai/settings/api and set it as an environment variable.");
    return value;
  };
  const post = (path, body, auth = true) => fetch(API + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(auth ? { Authorization: `Bearer ${key()}` } : {}) },
    body: JSON.stringify(body),
  });

  if (o.command === "check") {
    const res = await fetch(`${API}/api_keys/rate_limits`, { headers: { Authorization: `Bearer ${key()}` } });
    const body = await readJson(res);
    if (!res.ok) throw new Error(describe(res.status, body));
    log(JSON.stringify({ key: "ok", can_generate: body.data?.accessPermitted, balances: body.data?.balances, expires: body.data?.keyExpiration ?? null }));
    return;
  }

  if (o.command !== "quote" && !o.out) throw new Error("--out is required");
  const out = o.out && resolve(o.out);
  const recordPath = `${out}.json`;
  const saveRecord = (record) => writeFileSync(recordPath, JSON.stringify(record, null, 2) + "\n");

  async function wait(record) {
    const deadline = Date.now() + Number(o.timeout ?? 1800) * 1000;
    const job = { model: record.model, queue_id: record.queue_id };
    for (let lastNote = 0; ;) {
      let res = null;
      try {
        res = await post("/video/retrieve", job);
        if (res.ok && !isVideo(res)) {
          const body = await readJson(res);
          if (body.status === "COMPLETED" && record.download_url) res = await fetch(record.download_url);
          else if (Date.now() - lastNote > 60_000) {
            note(`${body.status ?? "waiting"}: ${Math.round((body.execution_duration ?? 0) / 1000)}s so far, usually up to ${Math.round((body.average_execution_time ?? 0) / 1000)}s`);
            lastNote = Date.now();
          }
        }
        if (res.ok && isVideo(res)) {
          writeFileSync(`${out}.part`, Buffer.from(await res.arrayBuffer()));
          renameSync(`${out}.part`, out);
          break;
        }
      } catch (e) {
        if (!(e instanceof TypeError) && e.name !== "AbortError") throw e; // fetch reports network trouble as TypeError
        note(`network: ${e.message}, trying again`);
        res = null;
      }
      if (res && !res.ok) {
        const body = await readJson(res);
        const temporary = [429, 502, 503].includes(res.status) && body.credits_refunded === undefined;
        if ([401, 402, 403].includes(res.status)) throw new Error(`${describe(res.status, body)}\nThe job is still queued. Fix the key, then: happywan.mjs resume --out "${o.out}"`);
        if (!temporary) {
          saveRecord({ ...record, status: "failed", error: body.error ?? null, credits_refunded: body.credits_refunded ?? null });
          throw new Error(describe(res.status, body));
        }
      }
      if (Date.now() >= deadline) throw new Error(`Still generating, already paid for. Keep waiting with: happywan.mjs resume --out "${o.out}"`);
      await sleep(POLL_MS);
    }
    const { download_url, ...kept } = record;
    saveRecord({ ...kept, status: "done", finished_at: new Date().toISOString() });
    // Venice keeps its copy until told otherwise. Ours is saved, so a failure here only costs privacy.
    const done = await post("/video/complete", job).catch(() => null);
    if (!done?.ok) note("Venice did not confirm deleting its copy; it expires by itself.");
    log(out);
  }

  if (o.command === "resume") {
    if (!existsSync(recordPath)) throw new Error(`no job record at ${recordPath}`);
    const record = JSON.parse(readFileSync(recordPath, "utf8"));
    if (record.status !== "queued") throw new Error(`this job is already ${record.status}`);
    return wait(record);
  }

  if (o.command === "run") {
    key();
    if (existsSync(out)) throw new Error(`${o.out} already exists; choose another --out`);
    if (existsSync(recordPath) && JSON.parse(readFileSync(recordPath, "utf8")).status === "queued") {
      throw new Error(`a paid job for ${o.out} is already queued. Fetch it with: happywan.mjs resume --out "${o.out}"`);
    }
  }

  const request = buildRequest(o);
  const res = await post("/video/quote", quoteBody(request, seconds), false);
  const priced = await readJson(res);
  if (!res.ok || typeof priced.quote !== "number") throw new Error(describe(res.status, priced));
  const price = `$${priced.quote.toFixed(2)}`;
  const summary = `${request.model}, ${request.duration ?? "source length"}, ${request.resolution}, ${request.aspect_ratio}: ${price}`;
  if (o.command === "quote") return log(summary);
  note(summary);

  const limit = Number(o["max-cost"] ?? DEFAULT_MAX_COST);
  if (priced.quote > limit) throw new Error(`Not queued: ${price} is over the $${limit.toFixed(2)} limit. Once the user agrees to the price, run again with --max-cost ${priced.quote}`);

  mkdirSync(dirname(out), { recursive: true });
  let queued;
  try {
    queued = await post("/video/queue", request);
  } catch (e) {
    // Queueing charges the account, so an unanswered call must not be sent twice.
    throw new Error(`Venice did not answer the queue call (${e.message}). The job may have been charged; check usage at https://venice.ai/settings/api before trying again.`);
  }
  const job = await readJson(queued);
  if (!queued.ok) throw new Error(describe(queued.status, job));
  if (!job.queue_id) throw new Error("Venice accepted the job but sent no queue_id. It may have been charged; check usage at https://venice.ai/settings/api.");

  const inputs = Object.fromEntries(["image", "last-frame", "edit", "extend", ...LISTS].filter((k) => o[k]?.length).map((k) => [k, o[k]]));
  const { model, prompt, duration, resolution, aspect_ratio, audio, hdr } = request;
  const record = { status: "queued", queue_id: job.queue_id, model: job.model ?? model, prompt, inputs, duration, resolution, aspect_ratio, audio, hdr, quote_usd: priced.quote, queued_at: new Date().toISOString(), download_url: job.download_url };
  saveRecord(record);
  note(`queued ${job.queue_id}`);
  return wait(record);
}

// realpath, because installed skills are symlinks and import.meta.url is already resolved.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exitCode = 1; });
}
