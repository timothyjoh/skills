import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { commandFor, runScript, windowsBash, windowsPython } from "../run-script.mjs";

const win = { platform: "win32", python: () => ["py", "-3"], bash: () => "G:\\Git\\bin\\bash.exe" };

test("macOS and Linux start the script as it is", () => {
  assert.deepEqual(commandFor("/s/inworld-tts.sh", ["Don't!"], { platform: "darwin" }), ["/s/inworld-tts.sh", ["Don't!"]]);
});

test("Windows starts the Inworld Python directly, so bash never reads the words", () => {
  const sh = "C:\\s\\inworld-tts.sh";
  assert.deepEqual(commandFor(sh, ["Don't!"], { ...win, exists: () => true }), ["py", ["-3", "C:\\s\\inworld_tts.py", "Don't!"]]);
  assert.equal(commandFor(sh, [], { ...win, exists: () => false })[0], "G:\\Git\\bin\\bash.exe", "a wrapper with no Python beside it");
});

test("Windows runs other scripts with Git's bash and Node files with node", () => {
  assert.deepEqual(commandFor("C:\\s\\tts-voice.sh", ["--batch", "C:\\a\\j.jsonl"], { ...win, exists: () => true }), ["G:\\Git\\bin\\bash.exe", ["C:/s/tts-voice.sh", "--batch", "C:\\a\\j.jsonl"]]);
  assert.deepEqual(commandFor("C:\\s\\fake.cjs", ["x"], win), [process.execPath, ["C:\\s\\fake.cjs", "x"]]);
});

test("Git's bash is found from git.exe, in any of its folders, before WSL's", () => {
  const exists = (f) => f === "D:\\Git\\bin\\bash.exe";
  for (const git of ["D:\\Git\\cmd\\git.exe", "D:\\Git\\bin\\git.exe", "D:\\Git\\mingw64\\bin\\git.exe"]) {
    assert.equal(windowsBash({ env: {}, exists, gits: () => [git, ""] }), "D:\\Git\\bin\\bash.exe");
  }
  assert.equal(windowsBash({ env: { CLAUDE_CODE_GIT_BASH_PATH: "E:\\b.exe" }, exists: () => true, gits: () => [] }), "E:\\b.exe");
  assert.equal(windowsBash({ env: {}, exists: () => false, gits: () => [] }), "bash");
});

test("the Store stub of python3 is passed over", () => {
  assert.deepEqual(windowsPython((cmd) => cmd !== "python3"), ["py", "-3"]);
  assert.deepEqual(windowsPython((cmd) => cmd === "python"), ["python"]);
});

test("the Inworld script starts on this machine", () => {
  const sh = fileURLToPath(new URL("../../../inworld-tts/scripts/inworld-tts.sh", import.meta.url));
  if (!existsSync(sh)) return;
  const r = runScript(sh, ["--help"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr || String(r.error));
  assert.match(r.stdout, /--reference/);
});

test("the skills that carry this file carry the same one", () => {
  const mine = readFileSync(new URL("../run-script.mjs", import.meta.url), "utf8");
  for (const skill of ["casting", "storytime"]) {
    const other = new URL(`../../../${skill}/scripts/run-script.mjs`, import.meta.url);
    if (existsSync(other)) assert.equal(readFileSync(other, "utf8"), mine, skill);
  }
});
