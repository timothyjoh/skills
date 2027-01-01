// Skills are installed as links to this repo. Node keeps the link in process.argv[1] and puts the real path in
// import.meta.url, so a script that compares the two without realpathSync does nothing and exits 0.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SKILLS = fileURLToPath(new URL("../../skills/", import.meta.url));

function scripts(dir) {
  // A folder with ORIGIN.md is another author's skill, kept as it came.
  if (existsSync(join(dir, "ORIGIN.md"))) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory()
    ? (["node_modules", "tests"].includes(e.name) ? [] : scripts(join(dir, e.name)))
    : /\.m?js$/.test(e.name) ? [join(dir, e.name)] : []);
}

test("every script that checks how it was started follows links", () => {
  const guard = /^.*process\.argv\[1\].*import\.meta\.url.*$|^.*import\.meta\.url.*process\.argv\[1\].*$/gm;
  const all = scripts(SKILLS).flatMap((f) => (readFileSync(f, "utf8").match(guard) ?? []).map((line) => ({ f, line })));
  assert.ok(all.length > 15, `only ${all.length} found; has the wording changed?`);
  assert.deepEqual(all.filter(({ line }) => !line.includes("realpathSync")), []);
});

test("voice-kit runs through its installed link", () => {
  const dir = mkdtempSync(join(tmpdir(), "skill-link-"));
  symlinkSync(join(SKILLS, "media", "voice-kit"), join(dir, "voice-kit"), process.platform === "win32" ? "junction" : "dir");
  const r = spawnSync(process.execPath, [join(dir, "voice-kit", "scripts", "voice-kit.mjs"), "--help"], { encoding: "utf8" });
  rmSync(dir, { recursive: true, force: true });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^Usage: /);
});
