import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { applyInputs, findNode, parseArgs, pickImage, run } from "../comfyui-run.mjs";

const WF = {
  "1": { class_type: "UNETLoader", inputs: { unet_name: "model.safetensors" }, _meta: { title: "Load Diffusion Model" } },
  "2": { class_type: "CLIPTextEncode", inputs: { text: "old", clip: ["3", 0] }, _meta: { title: "POSITIVE" } },
  "4": { class_type: "CLIPTextEncode", inputs: { text: "old neg", clip: ["3", 0] }, _meta: { title: "NEGATIVE" } },
  "5": { class_type: "EmptySD3LatentImage", inputs: { width: 1024, height: 1024, batch_size: 1 }, _meta: { title: "LATENT" } },
  "6": { class_type: "KSampler", inputs: { seed: 1, steps: 8 }, _meta: { title: "SAMPLER" } },
  "7": { class_type: "SaveImage", inputs: { filename_prefix: "ComfyUI", images: ["8", 0] }, _meta: { title: "SAVE" } },
};

test("puts prompt, negative, size, seed and output name into the titled nodes", () => {
  const wf = applyInputs(WF, { prompt: "a lighthouse", negative: "text", width: 1344, height: 768, seed: 42, prefix: "gen-media/x" });
  assert.equal(wf["2"].inputs.text, "a lighthouse");
  assert.equal(wf["4"].inputs.text, "text");
  assert.deepEqual([wf["5"].inputs.width, wf["5"].inputs.height], [1344, 768]);
  assert.equal(wf["6"].inputs.seed, 42);
  assert.equal(wf["7"].inputs.filename_prefix, "gen-media/x");
  assert.equal(WF["2"].inputs.text, "old", "the original is not changed");
});

test("names the missing title, and a noise_seed sampler works", () => {
  assert.throws(() => applyInputs(WF, { image: "ref.png" }), /no node titled REFERENCE, needed for --image/);
  const adv = structuredClone(WF);
  adv["6"] = { class_type: "KSamplerAdvanced", inputs: { noise_seed: 1 }, _meta: { title: "SAMPLER" } };
  assert.equal(applyInputs(adv, { seed: 9 })["6"].inputs.noise_seed, 9);
  const two = structuredClone(WF);
  two["9"] = { class_type: "CLIPTextEncode", inputs: { text: "" }, _meta: { title: "POSITIVE" } };
  assert.throws(() => findNode(two, "POSITIVE"), /2 nodes titled POSITIVE/);
});

test("video workflow: prompt in a string primitive, frames on the LATENT node, video picked from SAVE", () => {
  const vid = {
    "7": { class_type: "PrimitiveStringMultiline", inputs: { value: "old" }, _meta: { title: "POSITIVE" } },
    "8": { class_type: "MiniMaxH3ImageToVideo", inputs: { prompt: ["7", 0], width: 1344, height: 768, length: 124 }, _meta: { title: "LATENT" } },
    "17": { class_type: "SaveVideo", inputs: { filename_prefix: "video/x" }, _meta: { title: "SAVE" } },
  };
  const wf = applyInputs(vid, { prompt: "waves crash", width: 960, height: 544, frames: 73 });
  assert.equal(wf["7"].inputs.value, "waves crash");
  assert.deepEqual(wf["8"].inputs.prompt, ["7", 0], "the link to the primitive stays");
  assert.deepEqual([wf["8"].inputs.width, wf["8"].inputs.height, wf["8"].inputs.length], [960, 544, 73]);
  assert.throws(() => applyInputs(WF, { frames: 73 }), /LATENT has no length input/);
  assert.equal(parseArgs(["wf.json", "--frames", "73", "--out", "a.mp4"]).frames, 73);
  const entry = { outputs: { "17": { images: [{ filename: "x_00001_.mp4", subfolder: "video", type: "output" }], animated: [true] } } };
  assert.equal(pickImage(entry, "17").filename, "x_00001_.mp4");
});

test("arguments and the saved image", () => {
  const o = parseArgs(["wf.json", "--prompt", "p", "--seed", "7", "--out", "a.png"]);
  assert.equal(o.seed, 7);
  assert.throws(() => parseArgs(["wf.json", "--seed", "x", "--out", "a.png"]), /whole number/);
  assert.throws(() => parseArgs(["wf.json", "--prompt", "p"]), /usage/);
  assert.deepEqual(pickImage({ outputs: { "3": { images: [{ filename: "a.png" }] }, "7": { images: [{ filename: "b.png" }] } } }, "7"), { filename: "b.png" });
});

test("runs against a ComfyUI-shaped server: queue, wait, download, log", async () => {
  let posted;
  let polls = 0;
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => { body += c; });
    req.on("end", () => {
      if (req.method === "POST" && req.url === "/prompt") { posted = JSON.parse(body).prompt; res.end(JSON.stringify({ prompt_id: "p1" })); return; }
      if (req.url === "/history/p1") {
        polls++;
        res.end(JSON.stringify(polls < 2 ? {} : { p1: { status: { completed: true, status_str: "success" }, outputs: { "7": { images: [{ filename: "gen-media/out_00001_.png", subfolder: "", type: "output" }] } } } }));
        return;
      }
      if (req.url.startsWith("/view?")) { res.end(Buffer.from([137, 80, 78, 71])); return; }
      res.statusCode = 404; res.end("no");
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const dir = mkdtempSync(join(tmpdir(), "comfyui-run-"));
  writeFileSync(join(dir, "z-image.api.json"), JSON.stringify(WF));
  try {
    const rec = await run({ workflow: join(dir, "z-image.api.json"), prompt: "a lighthouse", seed: 5, width: 1344, height: 768, out: join(dir, "out.png"), url: `http://127.0.0.1:${server.address().port}`, timeout: 30, log: join(dir, "media.jsonl") }, () => {});
    assert.equal(posted["2"].inputs.text, "a lighthouse");
    assert.equal(posted["7"].inputs.filename_prefix, "gen-media/out");
    assert.deepEqual([...readFileSync(join(dir, "out.png"))], [137, 80, 78, 71]);
    assert.equal(rec.model, "z-image");
    assert.equal(JSON.parse(readFileSync(join(dir, "media.jsonl"), "utf8")).seed, 5);
  } finally { server.close(); }
});
