// Start another skill's script from Node on any machine. macOS and Linux run it as it is. Windows cannot
// start a .sh or a .mjs by itself, so there this picks the program that can.
// casting, storytime and voice-kit each carry this same file, so that each skill works alone. Change all three.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { win32 } from "node:path";

const ok = (cmd, args) => spawnSync(cmd, args, { stdio: "ignore" }).status === 0;

// python3 is often only the Microsoft Store stub, which fails, so each name is tried.
export function windowsPython(works = ok) {
  return [["python3"], ["py", "-3"], ["python"]].find(([cmd, ...more]) => works(cmd, [...more, "-c", ""])) ?? ["python"];
}

// Git's bash, not "bash": outside Git Bash that name can start WSL, which has other files and programs.
export function windowsBash({ env = process.env, exists = existsSync, gits = () => (spawnSync("where.exe", ["git"], { encoding: "utf8" }).stdout || "").split(/\r?\n/) } = {}) {
  if (env.CLAUDE_CODE_GIT_BASH_PATH && exists(env.CLAUDE_CODE_GIT_BASH_PATH)) return env.CLAUDE_CODE_GIT_BASH_PATH;
  // git.exe is in <Git>\cmd, <Git>\bin or <Git>\mingw64\bin; bash.exe is in <Git>\bin.
  const roots = gits().filter(Boolean).flatMap((g) => [win32.join(g, "..", ".."), win32.join(g, "..", "..", "..")]);
  return [...roots, "C:\\Program Files\\Git"].map((r) => win32.join(r, "bin", "bash.exe")).find(exists) ?? "bash";
}

/** The program and arguments that run script with args. */
export function commandFor(script, args, { platform = process.platform, exists = existsSync, python = windowsPython, bash = windowsBash } = {}) {
  if (platform !== "win32") return [script, args];
  if (/\.[cm]?js$/.test(script)) return [process.execPath, [script, ...args]];
  // inworld-tts.sh only starts the Python file beside it. Starting that directly keeps the words to say away
  // from bash, which would read the quote in a bare "Don't!" as the start of a string.
  const direct = /\.py$/.test(script) ? script : win32.join(win32.dirname(script), "inworld_tts.py");
  if (/\.py$/.test(script) || (win32.basename(script) === "inworld-tts.sh" && exists(direct))) {
    const [cmd, ...more] = python();
    return [cmd, [...more, direct, ...args]];
  }
  return /\.sh$/.test(script) ? [bash(), [script.replaceAll("\\", "/"), ...args]] : [script, args];
}

export function runScript(script, args, options = {}) {
  const [cmd, argv] = commandFor(script, args);
  // Python writes to a pipe in the Windows code page unless told otherwise, which spoils any accented name.
  return spawnSync(cmd, argv, { ...options, env: { ...(options.env ?? process.env), PYTHONUTF8: "1" } });
}
