#!/usr/bin/env node
// Set up and run RENDOM, Domios's Vulkan film engine, on Windows. Node 20+, no packages.
//
//   node rendom.mjs doctor                                 is the engine here, and does it see the graphics card?
//   node rendom.mjs setup --accept-microsoft-licence       get the pinned engine and its tools, patch it, build it
//   node rendom.mjs new <folder> [--seconds 6] [--size 1080x1920]   start a film
//   node rendom.mjs figure <folder>                        write the person again after a change to acts.json
//   node rendom.mjs run <folder> <rendom words...>         any rendom command, inside the film's folder
//   node rendom.mjs stills <folder> --at 0,1.5 [--quality fast]     full frames and one sheet, in out/stills
//   node rendom.mjs render <folder> [--quality fast|draft|final] [--audio mix.wav]   out/<name>.mp4
//   node rendom.mjs check <file.mp4>                       size, length, black stretches, big flashes, sound
//
// $RENDOM_HOME is the clone (default ~/wrk/rendom). $RENDOM_TOOLS holds Slang and the compiler (default <clone>-tools).

import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { figure } from "./figure.mjs";
import { writeStarter } from "./starter.mjs";

export const REPO = "https://github.com/domios-dev/rendom.git";
export const PIN = "e311442ca8438c2ad88bd3d936f24c6a16521a37";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SLANG = { folder: "slang-2026.24.2", url: "https://github.com/shader-slang/slang/releases/download/v2026.24.2/slang-2026.24.2-windows-x86_64.zip", sha: "fb138ece3d9d67ecd34006a19cd08e60e089e3bbe2fab6949f6ae7f09bada757" };
const MSVC = { url: "https://gist.githubusercontent.com/mmozeiko/7f3162ec2988e81e56d5c4e22cde9977/raw/49b58850aa5e5c1e65f090d4651ee76607883e11/portable-msvc.py", sha: "1791cccca594ff083ce8d3e0a139e6156d2c312e24332a909e608010f0230a51" };
const RUSTUP = "https://static.rust-lang.org/rustup/dist/x86_64-pc-windows-msvc/rustup-init.exe";
const WINDOWS = process.platform === "win32";

export function places(env = process.env) {
  const home = path.resolve(env.RENDOM_HOME || path.join(os.homedir(), "wrk", "rendom"));
  return { home, tools: path.resolve(env.RENDOM_TOOLS || `${home}-tools`), exe: path.join(home, "target", "release", WINDOWS ? "rendom.exe" : "rendom") };
}

const only = (folder) => { try { return fs.readdirSync(folder, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort().at(-1); } catch { return undefined; } };

/** The environment for the engine: Slang, Rust and the private compiler, for one process and nothing else. */
export function surroundings(env = process.env) {
  const { tools, exe } = places(env), m = path.join(tools, "msvc"), kit = path.join(m, "Windows Kits", "10"), v = only(path.join(m, "VC", "Tools", "MSVC")), s = only(path.join(kit, "Lib"));
  const out = { ...env, RENDOM_TOOLS: tools }, key = Object.keys(env).find((k) => k.toLowerCase() === "path") ?? "PATH", first = [path.dirname(exe), path.join(os.homedir(), ".cargo", "bin")];
  if (v && s) {
    const vc = path.join(m, "VC", "Tools", "MSVC", v), inc = path.join(kit, "Include", s), lib = path.join(kit, "Lib", s);
    first.push(path.join(vc, "bin", "Hostx64", "x64"), path.join(kit, "bin", s, "x64"));
    Object.assign(out, {
      VSCMD_ARG_HOST_ARCH: "x64", VSCMD_ARG_TGT_ARCH: "x64", VCToolsVersion: v, VCToolsInstallDir: `${vc}\\`, VCINSTALLDIR: `${path.join(m, "VC")}\\`, WindowsSDKVersion: `${s}\\`, WindowsSdkDir: `${kit}\\`,
      INCLUDE: [path.join(vc, "include"), ...["ucrt", "shared", "um", "winrt"].map((d) => path.join(inc, d))].join(";"),
      LIB: [path.join(vc, "lib", "x64"), path.join(lib, "ucrt", "x64"), path.join(lib, "um", "x64")].join(";"),
    });
  }
  out[key] = [...first, env[key]].join(path.delimiter);
  return out;
}

const call = (cmd, args, opts = {}) => { const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28, windowsHide: true, ...opts }); if (r.error) throw new Error(`${cmd}: ${r.error.message}`); return r; };
const must = (cmd, args, opts) => { const r = call(cmd, args, opts); if (r.status !== 0) throw new Error(`${path.basename(cmd)} ${args[0] ?? ""} failed (${r.status})\n${`${r.stderr ?? ""}${r.stdout ?? ""}`.trim().slice(-3000)}`); return r.stdout ?? ""; };
const LOUD = { stdio: ["ignore", 2, 2] };
const has = (cmd, args = ["-version"]) => { const r = spawnSync(cmd, args, { stdio: "ignore", windowsHide: true, env: surroundings() }); return !r.error && r.status === 0; };

function engine() {
  const { exe } = places();
  if (!fs.existsSync(exe)) throw new Error(`no engine at ${exe}; run: node rendom.mjs setup`);
  return exe;
}
/** One rendom command in a film's folder. The engine answers with one line of JSON. */
function rendom(folder, words, { quiet } = {}) {
  const r = call(engine(), words, { cwd: path.resolve(folder), env: surroundings(), stdio: ["ignore", "pipe", quiet ? "pipe" : "inherit"] });
  if (r.status !== 0) { let e; try { e = JSON.parse(r.stdout.trim().split("\n").at(-1)).error; } catch { /* plain text */ } throw new Error(e ? `${e.code}: ${e.message}\nnext: ${e.next ?? ""}` : (r.stdout || r.stderr || `rendom ${words[0]} failed`)); }
  return r.stdout;
}

export function doctor() {
  const { home, tools, exe } = places(), there = fs.existsSync(path.join(home, "Cargo.toml")), built = fs.existsSync(exe);
  const commit = there ? call("git", ["-C", home, "rev-parse", "HEAD"]).stdout.trim() : null;
  const report = { platform: `${process.platform} ${process.arch}`, engine: there ? home : null, commit, same_commit: commit === PIN, tools: fs.existsSync(path.join(tools, SLANG.folder)) ? tools : null, built, ffmpeg: has("ffmpeg") && has("ffprobe") };
  if (built && WINDOWS) { const r = call(exe, ["doctor", "--min-free-gb", "10"], { env: surroundings() }); try { report.rendom = JSON.parse(r.stdout.trim().split("\n").at(-1)); } catch { report.rendom = { ok: false, text: (r.stdout + r.stderr).slice(0, 800) }; } }
  // The engine's own doctor asks for 35 GB free, for the frames of long films. 10 is enough for a short one.
  return { ...report, ready: Boolean(WINDOWS && built && report.ffmpeg && report.rendom?.ok) };
}

async function fetchFile(url, to, sha) {
  if (!fs.existsSync(to)) {
    const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
    fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(`${to}.part`, Buffer.from(await r.arrayBuffer())); fs.renameSync(`${to}.part`, to);
  }
  const got = crypto.createHash("sha256").update(fs.readFileSync(to)).digest("hex");
  if (sha && got !== sha) { fs.rmSync(to); throw new Error(`${url}\nis not the file this skill was tested with (sha256 ${got}). It was deleted; do not run it.`); }
  return to;
}

/** Put the patch on, or see that it is on. The clone may have either kind of line ending. */
export function patch(home, text = fs.readFileSync(path.join(HERE, "integrated-gpu.patch"), "utf8").replaceAll("\r", "")) {
  const git = (...a) => call("git", ["-C", home, "apply", "--ignore-whitespace", ...a, "-"], { input: text });
  if (git("--check", "--reverse").status === 0) return "already there";
  const can = git("--check"); if (can.status !== 0) throw new Error(`the graphics card patch does not fit this commit:\n${can.stderr}`);
  if (git().status !== 0) throw new Error("git apply failed"); return "applied";
}

async function setup(accepted) {
  if (!WINDOWS) throw new Error("the engine runs on Windows only. On a Mac use the dusk-poster style of explainer-video for this look.");
  const { home, tools, exe } = places(), dl = path.join(tools, "dl"), did = [];
  if (!has("git", ["--version"])) throw new Error("git is missing");
  const private_ = path.join(tools, "msvc"), where = path.join(process.env["ProgramFiles(x86)"] ?? "", "Microsoft Visual Studio", "Installer", "vswhere.exe");
  const own = fs.existsSync(where) && call(where, ["-products", "*", "-requires", "Microsoft.VisualStudio.Component.VC.Tools.x86.x64", "-property", "installationPath"]).stdout.trim();
  if (!own && !fs.existsSync(private_) && !accepted) throw new Error("setup needs Microsoft's C++ compiler and Windows SDK, under the Visual Studio Build Tools licence (https://visualstudio.microsoft.com/license-terms/). Ask the user. If they agree, run setup again with --accept-microsoft-licence");
  if (!fs.existsSync(path.join(home, "Cargo.toml"))) {
    must("git", ["-c", "core.autocrlf=false", "clone", REPO, home], LOUD); must("git", ["-C", home, "checkout", "--quiet", PIN]); did.push("cloned");
  } // A clone that was already here is never moved to another commit.
  if (!has("cargo", ["--version"])) { const f = await fetchFile(RUSTUP, path.join(dl, "rustup-init.exe")); must(f, ["-y", "--profile", "minimal", "--default-toolchain", "1.99.1"], LOUD); did.push("Rust 1.99.1"); }
  if (!fs.existsSync(path.join(tools, SLANG.folder))) {
    const f = await fetchFile(SLANG.url, path.join(dl, "slang.zip"), SLANG.sha), to = path.join(tools, SLANG.folder);
    fs.mkdirSync(`${to}.part`, { recursive: true }); must(path.join(process.env.SystemRoot, "System32", "tar.exe"), ["-xf", f, "-C", `${to}.part`]); fs.renameSync(`${to}.part`, to); did.push(SLANG.folder);
  }
  if (!own && !fs.existsSync(private_)) {
    const f = await fetchFile(MSVC.url, path.join(dl, "portable-msvc.py"), MSVC.sha);
    if (!has("py", ["--version"])) throw new Error("Python for Windows is missing (the py command); it unpacks the compiler");
    must("py", ["-I", f, "--accept-license"], { ...LOUD, cwd: tools }); did.push("private MSVC and Windows SDK");
  }
  did.push(`patch ${patch(home)}`);
  must("cargo", ["build", "--release", "--locked", "-p", "rendom-cli"], { ...LOUD, cwd: home, env: surroundings() });
  if (!fs.existsSync(exe)) throw new Error(`the build ended without ${exe}`);
  return { did, ...doctor() };
}

const filmOf = (folder) => { const dir = path.resolve(folder ?? "."), file = path.join(dir, "scene.json"); if (!fs.existsSync(file)) throw new Error(`${file} is missing; start a film with: node rendom.mjs new <folder>`); return { dir, scene: JSON.parse(fs.readFileSync(file, "utf8")), file }; };

/** Write the person again and tell the scene. Where it stands and which way it faces stay. */
export function refigure(folder) {
  const { dir, scene, file } = filmOf(folder), made = figure(JSON.parse(fs.readFileSync(path.join(dir, "acts.json"), "utf8")));
  const o = scene.objects.find((x) => x.build?.file === "meshes/figure.glb"); if (!o) throw new Error("no object of scene.json uses meshes/figure.glb");
  const digest = crypto.createHash("sha256").update(made.bytes).digest("hex");
  fs.writeFileSync(path.join(dir, "meshes", "figure.glb"), made.bytes);
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replaceAll(o.build.digest, digest));
  return { figure: path.join(dir, "meshes", "figure.glb"), digest, walks_m: made.walks, seconds: made.seconds };
}

function stills(folder, at, quality) {
  const { dir } = filmOf(folder), out = path.join(dir, "out", "stills"); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  // One start of the engine for all of them. It names each file by its frame: the first one at or after the time, where 1.0417 is frame 25 and not 26.
  const [num, den] = JSON.parse(fs.readFileSync(path.join(dir, "time.json"), "utf8")).rate, frame = (t) => (/^\d+f$/.test(t) ? parseInt(t, 10) : Math.ceil(Number(t) * num / den - 0.05)), once = new Map(at.map((t) => [frame(t), t]));
  for (const [f, t] of once) if (!Number.isFinite(f)) throw new Error(`--at ${t}: write seconds such as 1.5, or a frame such as 36f`);
  rendom(dir, ["frame", "--scene", "scene.json", "--at", [...once.keys()].map((f) => `${f}f`).join(), "--quality", quality, "--out", path.join(out, "{frame}.png")], { quiet: true });
  const files = [...once].map(([f, t], i) => { const to = path.join(out, `${String(i + 1).padStart(2, "0")}_${t}.png`); fs.renameSync(path.join(out, `${String(f).padStart(5, "0")}.png`), to); return to; });
  const sheet = path.join(dir, "out", "sheet.png"), across = Math.min(6, files.length), list = path.join(out, "list.txt");
  fs.writeFileSync(list, files.map((f) => `file '${path.basename(f)}'`).join("\n"));
  must("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-i", list, "-vf", `scale=360:-2,tile=${across}x${Math.ceil(files.length / across)}:padding=6`, "-frames:v", "1", sheet]); fs.rmSync(list);
  return { sheet, files };
}

function render(folder, quality, audio) {
  const { dir, scene } = filmOf(folder), out = path.join(dir, "out"), file = path.join(out, `${scene.name}${quality === "final" ? "" : `-${quality}`}.mp4`), bare = audio ? file.replace(/\.mp4$/, ".silent.mp4") : file, t0 = Date.now(); fs.mkdirSync(out, { recursive: true });
  if (quality === "fast") rendom(dir, ["render", "fast", "--scene", "scene.json", "--out", path.join(out, "fast"), "--video", bare]);
  else {
    const frames = path.join(out, quality);
    rendom(dir, ["render", quality, "--scene", "scene.json", "--out", frames]); rendom(dir, ["film", "check", "--scene", "scene.json", "--dir", frames]);
    rendom(dir, ["export", "clip", "--scene", "scene.json", "--dir", frames, "--out", bare]);
  }
  if (audio) { must("ffmpeg", ["-v", "error", "-y", "-i", bare, "-i", path.resolve(audio), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-af", "apad", "-shortest", file]); fs.rmSync(bare); }
  return { file, quality, seconds: Math.round((Date.now() - t0) / 100) / 10, ...check(file) };
}

/** Big flashes: a cell of a 6 x 8 grid counts a flash when its light swings by a tenth and back. A quarter of the cells at more than 3 a second fails. */
export function flashes(cells, fps, count = 48) {
  const linear = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, n = Math.floor(cells.length / count), swings = [];
  for (let c = 0; c < count; c++) {
    let turn = linear(cells[c]), way = 0; const at = [];
    for (let f = 1; f < n; f++) { const v = linear(cells[f * count + c]), d = v - turn; if (way === 0 ? Math.abs(d) >= 0.1 : d * way <= -0.1) { if (Math.min(v, turn) < 0.8) at.push(f); way = Math.sign(d); turn = v; } else if (d * way > 0) turn = v; }
    swings.push(at);
  }
  const bad = [];
  for (let f = 0; f < n; f++) { const cellsBad = swings.filter((at) => at.filter((x) => x > f - fps && x <= f).length > 6).length; if (cellsBad >= count / 4) bad.push(Math.round(f / fps * 100) / 100); }
  return bad;
}

export function check(file) {
  const info = JSON.parse(must("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", file])), v = info.streams.find((s) => s.codec_type === "video"), [a, b] = v.r_frame_rate.split("/").map(Number), sound = info.streams.some((s) => s.codec_type === "audio");
  const seen = call("ffmpeg", ["-hide_banner", "-i", file, "-vf", "blackdetect=d=0.05:pix_th=0.05", ...(sound ? ["-af", "volumedetect"] : ["-an"]), "-f", "null", "-"]).stderr;
  const cells = call("ffmpeg", ["-v", "error", "-i", file, "-vf", "scale=6:8:flags=area,format=gray", "-f", "rawvideo", "-"], { encoding: "buffer" }).stdout;
  const black = [...seen.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]), flash = flashes(cells, a / b);
  return { ok: !black.length && !flash.length, size: `${v.width}x${v.height}`, length: Number(info.format.duration), fps: a / b, black, flashes_at: flash, sound: sound ? { mean_db: Number(/mean_volume: ([-\d.]+)/.exec(seen)?.[1]), max_db: Number(/max_volume: ([-\d.]+)/.exec(seen)?.[1]) } : null };
}

async function main([what, ...rest]) {
  const take = (name, fallback) => { const i = rest.indexOf(name); return i < 0 ? fallback : rest.splice(i, 2)[1]; }, flag = (name) => { const i = rest.indexOf(name); return i >= 0 && Boolean(rest.splice(i, 1)); };
  const quality = what === "render" || what === "stills" ? take("--quality", "fast") : undefined;
  if (what === "doctor") return doctor();
  if (what === "setup") return setup(flag("--accept-microsoft-licence"));
  if (what === "check") return check(rest[0]);
  if (what === "new") {
    const seconds = Number(take("--seconds", 6)), size = take("--size", "1080x1920").split("x").map(Number), dir = path.resolve(rest[0] ?? "");
    if (!rest[0]) throw new Error("new needs a folder"); if (fs.existsSync(path.join(dir, "scene.json"))) throw new Error(`${dir} already holds a film`);
    if (!(seconds >= 2 && seconds <= 120)) throw new Error("--seconds must be from 2 to 120"); if (size.length !== 2 || !size.every((v) => v > 0 && v % 2 === 0)) throw new Error("--size must be even numbers, such as 1080x1920");
    return writeStarter(dir, { seconds, size });
  }
  if (what === "figure") return refigure(rest[0]);
  if (what === "run") { process.stdout.write(rendom(rest[0], rest.slice(1))); return undefined; }
  if (what === "stills") { const at = take("--at"); if (!at) throw new Error("stills needs --at 0,1.5"); return stills(rest[0], at.split(","), quality); }
  if (what === "render") { if (!["fast", "draft", "final"].includes(quality)) throw new Error("--quality must be fast, draft or final"); const audio = take("--audio"); return render(rest[0], quality, audio); }
  throw new Error(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 16).map((l) => l.slice(3)).join("\n"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  main(process.argv.slice(2)).then((r) => { if (r) { console.log(JSON.stringify(r, null, 1)); if (r.ok === false || r.ready === false) process.exitCode = 1; } }, (e) => { console.error(e.message); process.exitCode = 1; });
}
