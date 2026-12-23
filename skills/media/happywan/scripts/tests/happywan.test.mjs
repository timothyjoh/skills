import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildRequest, main, parseArgs, quoteBody } from "../happywan.mjs";

const dir = mkdtempSync(join(tmpdir(), "happywan-"));
const media = (name) => { const p = join(dir, name); writeFileSync(p, name); return p; };
const png = media("a.png"), jpg = media("b.jpg"), clip = media("c.mp4"), wav = media("d.wav");
const build = (...argv) => buildRequest(parseArgs(["run", "--prompt", "p", ...argv]));
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const video = () => new Response("MP4DATA", { status: 200, headers: { "content-type": "video/mp4" } });

// A fake Venice: each endpoint answers from its own list, the last answer repeating.
function venice(answers) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    const path = url.replace("https://api.venice.ai/api/v1", "");
    calls.push({ path, headers: init.headers ?? {}, body: init.body ? JSON.parse(init.body) : null });
    const list = answers[path];
    if (!list) throw new Error(`unexpected call to ${path}`);
    const next = list.length > 1 ? list.shift() : list[0];
    return typeof next === "function" ? next() : next;
  };
  const lines = [];
  const go = (argv, env = { VENICE_API_KEY: "secret-key" }, storedKey = () => undefined) =>
    main(argv, { fetch, env, storedKey, sleep: async () => {}, seconds: () => 4.2, log: (l) => lines.push(l), note: (l) => lines.push(l) });
  return { calls, lines, go, count: (p) => calls.filter((c) => c.path === p).length };
}

test("the inputs choose the model", () => {
  assert.equal(build().model, "happywan-text-to-video");
  assert.equal(build("--image", png).model, "happywan-image-to-video");
  assert.equal(build("--last-frame", png).model, "happywan-image-to-video");
  assert.equal(build("--ref-image", png, "--ref-video", clip).model, "happywan-reference-to-video");
  assert.equal(build("--edit", clip, "--ref-image", png).model, "happywan-video-to-video");
  assert.equal(build("--extend", clip).model, "happywan-extend-video");
  assert.equal(build("--extend", clip, "--prime").model, "happywan-prime-extend-video");
});

test("local files become data URLs in order, and web URLs pass through", () => {
  const r = build("--ref-image", png, "--ref-image", "https://x.test/k.webp", "--ref-image", jpg, "--ref-video", clip, "--ref-audio", wav);
  assert.equal(r.reference_image_urls[0], `data:image/png;base64,${Buffer.from("a.png").toString("base64")}`);
  assert.equal(r.reference_image_urls[1], "https://x.test/k.webp");
  assert.match(r.reference_image_urls[2], /^data:image\/jpeg;/);
  assert.match(r.reference_video_urls[0], /^data:video\/mp4;/);
  assert.match(r.reference_audio_urls[0], /^data:audio\/wav;/);
});

test("duration and aspect ratio follow what each model takes", () => {
  assert.equal(build().duration, "5s");
  assert.equal(build("--duration", "12").duration, "12s");
  assert.equal(build("--duration", "12s").duration, "12s");
  assert.equal(build().aspect_ratio, "16:9");
  assert.equal(build("--image", png).aspect_ratio, "adaptive");
  assert.equal(build("--extend", clip).aspect_ratio, "adaptive");
  assert.equal("duration" in build("--edit", clip), false);
  assert.throws(() => build("--edit", clip, "--duration", "5"), /source clip/);
});

test("inputs that no single model takes are refused", () => {
  assert.throws(() => build("--image", png, "--ref-image", jpg), /cannot be combined/);
  assert.throws(() => build("--edit", clip, "--extend", clip), /cannot be combined/);
  assert.throws(() => build("--extend", clip, "--ref-image", png), /cannot be combined/);
  assert.throws(() => build("--edit", clip, "--ref-video", clip), /cannot be combined/);
  assert.throws(() => build("--ref-audio", wav), /at least one --ref-image or --ref-video/);
  assert.throws(() => build("--image", join(dir, "gone.png")), /gone\.png/);
  assert.throws(() => build("--image", clip), /not an image/);
  assert.throws(() => parseArgs(["run", "--promt", "x"]), /--promt/);
});

test("the quote counts reference clips, sends the source clip, and never sends the prompt", () => {
  const refs = quoteBody(build("--ref-video", clip, "--ref-video", clip), () => 4.2);
  assert.equal(refs.reference_video_total_duration, 8.4);
  assert.equal("prompt" in refs, false);
  assert.match(quoteBody(build("--extend", clip), () => 1).video_url, /^data:video/);
});

test("quote needs no key and queues nothing", async () => {
  const v = venice({ "/video/quote": [json(200, { quote: 1.3 })] });
  await v.go(["quote", "--prompt", "p"], {});
  assert.equal(v.count("/video/queue"), 0);
  assert.match(v.lines.join("\n"), /\$1\.30/);
});

test("run quotes, queues once, polls past a hiccup, saves, then cleans up", async () => {
  const out = join(dir, "ok.mp4");
  const v = venice({
    "/video/quote": [json(200, { quote: 1.3 })],
    "/video/queue": [json(200, { model: "happywan-text-to-video", queue_id: "q1" })],
    "/video/retrieve": [json(200, { status: "PROCESSING" }), json(503, { error: "busy" }), () => { throw new TypeError("fetch failed"); }, video],
    "/video/complete": [json(200, { success: true })],
  });
  await v.go(["run", "--prompt", "p", "--out", out]);
  assert.equal(readFileSync(out, "utf8"), "MP4DATA");
  assert.equal(v.count("/video/queue"), 1);
  assert.equal(v.count("/video/complete"), 1);
  const record = JSON.parse(readFileSync(`${out}.json`, "utf8"));
  assert.deepEqual([record.status, record.queue_id, record.quote_usd, record.prompt], ["done", "q1", 1.3, "p"]);
  assert.equal(readFileSync(`${out}.json`, "utf8").includes("secret-key"), false);
  await assert.rejects(v.go(["run", "--prompt", "p", "--out", out]), /already exists/);
  assert.equal(v.count("/video/queue"), 1);
});

test("a quote over the limit stops before anything is charged", async () => {
  const v = venice({ "/video/quote": [json(200, { quote: 11.7 })] });
  await assert.rejects(v.go(["run", "--prompt", "p", "--duration", "45", "--out", join(dir, "big.mp4")]), /\$11\.70.*--max-cost/s);
  assert.equal(v.count("/video/queue"), 0);
});

test("a missing key is named before anything is sent", async () => {
  const v = venice({});
  await assert.rejects(v.go(["run", "--prompt", "p", "--out", join(dir, "nokey.mp4")], {}), /VENICE_API_KEY is not set/);
  assert.equal(v.calls.length, 0);
});

test("a key stored after the session started is used, and the session's own key wins", async () => {
  const answers = () => ({ "/api_keys/rate_limits": [json(200, { data: { accessPermitted: true } })] });
  const late = venice(answers());
  await late.go(["check"], {}, () => "stored-key");
  assert.equal(late.calls[0].headers.Authorization, "Bearer stored-key");
  const both = venice(answers());
  await both.go(["check"], { VENICE_API_KEY: "session-key" }, () => "stored-key");
  assert.equal(both.calls[0].headers.Authorization, "Bearer session-key");
});

test("a queue call that never answers is not repeated", async () => {
  const v = venice({ "/video/quote": [json(200, { quote: 1 })], "/video/queue": [() => { throw new TypeError("fetch failed"); }] });
  await assert.rejects(v.go(["run", "--prompt", "p", "--out", join(dir, "lost.mp4")]), /may have been charged/);
  assert.equal(v.count("/video/queue"), 1);
});

test("a rejected request shows which field was wrong", async () => {
  const v = venice({
    "/video/quote": [json(200, { quote: 1 })],
    "/video/queue": [json(400, { error: "Invalid request parameters", issues: [{ path: ["aspect_ratio"], message: "Required" }] })],
  });
  await assert.rejects(v.go(["run", "--prompt", "p", "--out", join(dir, "bad.mp4")]), /aspect_ratio: Required/);
  assert.equal(existsSync(join(dir, "bad.mp4.json")), false);
});

test("a final failure stops polling and records the refund, even as a 503", async () => {
  const out = join(dir, "fail.mp4");
  const v = venice({
    "/video/quote": [json(200, { quote: 1 })],
    "/video/queue": [json(200, { model: "m", queue_id: "q2" })],
    "/video/retrieve": [json(503, { error: "provider refused", credits_refunded: true })],
  });
  await assert.rejects(v.go(["run", "--prompt", "p", "--out", out]), /provider refused.*refunded/s);
  assert.equal(v.count("/video/retrieve"), 1);
  assert.equal(JSON.parse(readFileSync(`${out}.json`, "utf8")).status, "failed");
});

test("a job that outlives the wait is resumed, never queued again", async () => {
  const out = join(dir, "slow.mp4");
  const v = venice({
    "/video/quote": [json(200, { quote: 1 })],
    "/video/queue": [json(200, { model: "m", queue_id: "q3", download_url: "https://dl.test/v" })],
    "/video/retrieve": [json(200, { status: "PROCESSING" })],
    "/video/complete": [json(200, { success: true })],
    "https://dl.test/v": [video],
  });
  await assert.rejects(v.go(["run", "--prompt", "p", "--out", out, "--timeout", "0"]), /resume/);
  await assert.rejects(v.go(["run", "--prompt", "p", "--out", out]), /resume/);
  assert.equal(v.count("/video/queue"), 1);

  v.calls.length = 0;
  const done = venice({ "/video/retrieve": [json(200, { status: "COMPLETED" })], "https://dl.test/v": [video], "/video/complete": [json(200, {})] });
  await done.go(["resume", "--out", out]);
  assert.equal(readFileSync(out, "utf8"), "MP4DATA");
  assert.equal(done.calls.find((c) => c.path === "https://dl.test/v").headers.Authorization, undefined, "the key never goes to a download link");
});
