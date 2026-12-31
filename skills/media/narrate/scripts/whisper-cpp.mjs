// whisper.cpp (MIT, github.com/ggml-org/whisper.cpp) with the base.en model, for skills that check recorded speech.
// macOS and Linux build it from the source of one release; Windows takes the project's own build.
// The program ends up at <to>/main (main.exe on Windows) and the model at <to>/ggml-base.en.bin.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";

const REPO = "https://github.com/ggml-org/whisper.cpp";
const SOURCE = `${REPO}/archive/refs/tags/v1.5.5.tar.gz`;
const WINDOWS = `${REPO}/releases/download/v1.5.4/whisper-bin-x64.zip`; // 1.5.5 has no Windows build
const MODEL = { url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin", sha1: "137c40403d78fd54d454da0f9bd998f78703390c" };

async function download(url, file, sha1) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`could not download ${url} (${r.status})`);
  const data = Buffer.from(await r.arrayBuffer());
  if (sha1 && createHash("sha1").update(data).digest("hex") !== sha1) throw new Error(`${url} is not the file expected; nothing was installed from it`);
  fs.writeFileSync(file, data);
}

/** Install what is missing into the folder, and return the folder. */
export async function installWhisper(to) {
  const windows = process.platform === "win32";
  const program = path.join(to, windows ? "main.exe" : "main");
  const model = path.join(to, "ggml-base.en.bin");
  fs.mkdirSync(to, { recursive: true });
  if (!fs.existsSync(program)) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "whisper-cpp-"));
    try {
      const pack = path.join(tmp, windows ? "whisper.zip" : "whisper.tar.gz");
      console.log("downloading whisper.cpp...");
      await download(windows ? WINDOWS : SOURCE, pack);
      execFileSync("tar", ["-xf", pack, "-C", to, ...(windows ? [] : ["--strip-components=1"])]);
      if (!windows) {
        console.log("building whisper.cpp (about a minute)...");
        execFileSync("make", ["main"], { cwd: to, stdio: ["ignore", "ignore", "pipe"], maxBuffer: 1 << 28 });
      }
    } catch (e) {
      throw new Error(`whisper.cpp was not installed: ${e.stderr?.toString().trim().split("\n").at(-1) || e.message}${windows ? "" : " (building needs make and a C compiler; on macOS: xcode-select --install)"}`);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    if (!fs.existsSync(program)) throw new Error(`whisper.cpp was unpacked but ${program} is missing`);
  }
  if (!fs.existsSync(model)) {
    console.log("downloading the base.en model (about 150 MB)...");
    await download(MODEL.url, model, MODEL.sha1);
  }
  return to;
}
