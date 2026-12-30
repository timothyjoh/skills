"""The batch file format, shared by chatterbox-run.py, drama3-run.py and engines.py."""
import json
import os
import sys

ENGINES = ("auto", "drama3", "chatterbox")


def read_jobs(path):
    raw = sys.stdin.read() if path == "-" else open(path, encoding="utf-8").read()
    raw = raw.strip()
    if raw.startswith("["):
        return json.loads(raw)
    return [json.loads(line) for line in raw.splitlines() if line.strip()]


def check(job, i):
    for key in ("text", "out"):
        if not str(job.get(key) or "").strip():
            return f"job {i}: {key} is required"
    if not job["out"].endswith((".wav", ".mp3")):
        return f"job {i}: out must end in .wav or .mp3"
    if job.get("ref") and not os.path.isfile(job["ref"]):
        return f"job {i}: ref not found: {job['ref']}"
    if not 0.25 <= float(job.get("exaggeration", 0.5)) <= 2.0:
        return f"job {i}: exaggeration must be 0.25 to 2.0"
    if job.get("short", "auto") not in ("auto", "carrier", "raw"):
        return f"job {i}: short must be auto, carrier or raw"
    if job.get("engine", "auto") not in ENGINES:
        return f"job {i}: engine must be auto, drama3 or chatterbox"
    return None
