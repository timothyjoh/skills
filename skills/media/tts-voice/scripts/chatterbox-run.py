"""Render one or many Chatterbox jobs with the model loaded once.

Run it with the Python of a venv that has the chatterbox-tts package (tts-voice.sh does this):
    python chatterbox-run.py --jobs jobs.json [--device cpu|mps|auto] [--force]

jobs.json is a JSON array or JSON Lines; "-" reads stdin. Each job:
    {"text": "...", "out": "/abs/line.wav", "ref": "/abs/voice.wav",
     "exaggeration": 0.5, "cfg_weight": 0.5, "temperature": 0.8, "seed": 7}
Only text and out are required. An out ending in .mp3 is converted with ffmpeg. A job whose out
already exists is skipped unless --force, so an interrupted batch resumes where it stopped.
Prints one JSON line per job: out, status (done, skipped or error), audio seconds, render seconds.
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile
import time

DEFAULTS = {"exaggeration": 0.5, "cfg_weight": 0.5, "temperature": 0.8}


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
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--jobs", required=True)
    ap.add_argument("--device", default="cpu", choices=["cpu", "mps", "cuda", "auto"])
    ap.add_argument("--force", action="store_true", help="render jobs whose output already exists")
    a = ap.parse_args()
    # Libraries print load messages to stdout; keep stdout for the JSON lines alone.
    report, sys.stdout = sys.stdout, sys.stderr

    jobs = read_jobs(a.jobs)
    problems = [p for p in (check(j, i) for i, j in enumerate(jobs)) if p]
    if problems:
        sys.exit("error: " + "\n".join(problems))
    todo = [j for j in jobs if a.force or not os.path.exists(j["out"])]
    for j in jobs:
        if j not in todo:
            print(json.dumps({"out": j["out"], "status": "skipped"}), file=report, flush=True)
    if not todo:
        return

    import torch
    import torchaudio as ta
    from chatterbox.tts import ChatterboxTTS

    device = a.device
    if device == "auto":
        device = "mps" if torch.backends.mps.is_available() else "cpu"
    model = ChatterboxTTS.from_pretrained(device=device)

    failed = 0
    for j in todo:
        started = time.time()
        try:
            if j.get("seed") is not None:
                torch.manual_seed(int(j["seed"]))
            kwargs = {k: float(j.get(k, v)) for k, v in DEFAULTS.items()}
            if j.get("ref"):
                kwargs["audio_prompt_path"] = j["ref"]
            wav = model.generate(j["text"], **kwargs)
            os.makedirs(os.path.dirname(os.path.abspath(j["out"])), exist_ok=True)
            if j["out"].endswith(".mp3"):
                with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
                    ta.save(tmp.name, wav, model.sr)
                part = j["out"][:-4] + ".part.mp3"
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp.name, part], check=True)
                os.replace(part, j["out"])
                os.unlink(tmp.name)
            else:
                # Write beside the target and rename, so a stopped batch never leaves half a clip
                # that the next run would skip as finished.
                part = j["out"][:-4] + ".part.wav"
                ta.save(part, wav, model.sr)
                os.replace(part, j["out"])
            print(json.dumps({"out": j["out"], "status": "done", "audio_s": round(wav.shape[-1] / model.sr, 2),
                              "render_s": round(time.time() - started, 1)}), file=report, flush=True)
        except Exception as e:  # report and keep going; the batch can be rerun to retry
            failed += 1
            print(json.dumps({"out": j["out"], "status": "error", "error": f"{type(e).__name__}: {e}"}), file=report, flush=True)
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
