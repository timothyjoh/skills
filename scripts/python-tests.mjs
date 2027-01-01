// Run a folder's Python tests with a Python that works on this machine: node scripts/python-tests.mjs <folder>
// On Windows npm scripts run in cmd, where python3 is often the Store stub and '...' does not quote.
import { spawnSync } from "node:child_process";
import { windowsPython } from "../skills/media/voice-kit/scripts/run-script.mjs";

const [cmd, ...more] = process.platform === "win32" ? windowsPython() : ["python3"];
const r = spawnSync(cmd, [...more, "-I", "-m", "unittest", "discover", "-s", process.argv[2], "-p", "test_*.py"], { stdio: "inherit" });
if (r.error) console.error(r.error.message);
process.exit(r.status ?? 1);
