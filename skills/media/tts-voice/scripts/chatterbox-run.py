"""Render one or many Chatterbox jobs with the model loaded once.

Run it with the Python of a venv that has the chatterbox-tts package (tts-voice.sh does this):
    python chatterbox-run.py --jobs jobs.json [--device cpu|mps|cuda|auto] [--force] [--device-fallback]
cuda is an NVIDIA GPU, or an AMD GPU under a ROCm build of PyTorch, which reports itself as cuda.
With --device-fallback, a GPU that cannot load the model or fails its first job ends the run with
exit status 3 before any job line is printed, so the caller can run the same jobs on another device.

jobs.json is a JSON array or JSON Lines; "-" reads stdin. Each job:
    {"text": "...", "out": "/abs/line.wav", "ref": "/abs/voice.wav",
     "exaggeration": 0.5, "cfg_weight": 0.5, "temperature": 0.8, "seed": 7}
Only text and out are required. An out ending in .mp3 is converted with ffmpeg. A job whose out
already exists is skipped unless --force, so an interrupted batch resumes where it stopped.
A line of four words or fewer is said at the end of a carrier sentence and cut out (see
short_lines.py); a job's "short" (auto, carrier or raw) or --short overrides that.
Prints one JSON line per job: out, status (done, skipped or error), audio seconds, render seconds,
and "carrier": true when the line was cut from a carrier render.
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile
import time

import short_lines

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
    if job.get("short", "auto") not in ("auto", "carrier", "raw"):
        return f"job {i}: short must be auto, carrier or raw"
    return None


CARRIER_TRIES = 3
DEVICE_FAILED = 3  # exit status: the device could not render, and nothing was reported


def give_up_device(device, why):
    """End the run so the caller can retry elsewhere. The last stderr line names the reason."""
    print(f"device-fallback: {device} could not render: {why}", file=sys.stderr, flush=True)
    sys.exit(DEVICE_FAILED)


def save_wav(path, wav, sr):
    """Write a (1, samples) tensor as a 32-bit float WAV. soundfile comes with Chatterbox (librosa
    needs it); torchaudio.save needs TorchCodec from torchaudio 2.9 on, which a GPU build may lack."""
    import soundfile as sf
    sf.write(path, wav.detach().cpu().numpy().T, sr, format="WAV", subtype="FLOAT")


def render(model, torch, job, kwargs, mode):
    """Render one job. Returns (wav tensor, carried). A short line is said inside the carrier and
    cut out; when no pause shows up in CARRIER_TRIES takes, it raises, so the caller can try
    another engine rather than keep a garbled clip."""
    text = job["text"]
    seed = job.get("seed")
    if not short_lines.use_carrier(text, job.get("short", mode)):
        if seed is not None:
            torch.manual_seed(int(seed))
        return model.generate(text, **kwargs), False
    for t in range(CARRIER_TRIES):
        if seed is not None:
            torch.manual_seed(int(seed) + 7919 * t)
        wav = model.generate(short_lines.carried(text), **kwargs)
        x = wav[0].tolist()
        cut = short_lines.cut_frames(short_lines.frame_db(x))
        if cut:
            a, b = cut[0] * short_lines.HOP, cut[1] * short_lines.HOP
            piece = wav[:, a:b].clone()
            fade = min(int(0.01 * model.sr), piece.shape[-1] // 2)
            if fade:
                piece[:, :fade] *= torch.linspace(0, 1, fade)
                piece[:, -fade:] *= torch.linspace(1, 0, fade)
            return piece, True
    raise RuntimeError(f"short line: no pause before {text!r} in {CARRIER_TRIES} carrier takes; "
                       'render it with "short": "raw" or with another engine')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--jobs", required=True)
    ap.add_argument("--device", default="cpu", choices=["cpu", "mps", "cuda", "auto"])
    ap.add_argument("--force", action="store_true", help="render jobs whose output already exists")
    ap.add_argument("--device-fallback", action="store_true",
                    help="exit 3 with nothing reported when the GPU cannot load the model or fails its first job")
    ap.add_argument("--short", default="auto", choices=["auto", "carrier", "raw"],
                    help="auto: say lines of one or two words inside a carrier sentence and cut them out")
    a = ap.parse_args()
    # Libraries print load messages to stdout; keep stdout for the JSON lines alone.
    report, sys.stdout = sys.stdout, sys.stderr

    jobs = read_jobs(a.jobs)
    problems = [p for p in (check(j, i) for i, j in enumerate(jobs)) if p]
    if problems:
        sys.exit("error: " + "\n".join(problems))
    todo = [j for j in jobs if a.force or not os.path.exists(j["out"])]
    # Lines wait here until the device has rendered a job, so a run handed to another device
    # reports each job once.
    held = [{"out": j["out"], "status": "skipped"} for j in jobs if j not in todo]

    def say(line=None):
        for x in held + ([line] if line else []):
            print(json.dumps(x), file=report, flush=True)
        held.clear()

    if not todo or not a.device_fallback:
        say()
    if not todo:
        return

    import torch
    from chatterbox.tts import ChatterboxTTS

    device = a.device
    if device == "auto":
        device = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"
    elif device == "cuda" and not torch.cuda.is_available():
        if a.device_fallback:
            give_up_device(device, f"this PyTorch ({torch.__version__}) sees no CUDA or ROCm GPU")
        sys.exit(f"error: --device cuda, but this PyTorch ({torch.__version__}) sees no CUDA or ROCm GPU. "
                 "Install a GPU build of PyTorch in the Chatterbox venv, or use cpu.")
    # Only a GPU run that has reported nothing can be handed to another device.
    can_fall_back = a.device_fallback and device != "cpu"
    if device == "cuda" and getattr(torch.version, "hip", None):
        # An AMD GPU under ROCm. MIOpen (ROCm's cuDNN) compiles kernels at run time, which fails on
        # Windows without a C++ toolchain, and where it does run it is no faster here than
        # PyTorch's own GPU kernels.
        torch.backends.cudnn.enabled = False
    try:
        model = ChatterboxTTS.from_pretrained(device=device)
    except Exception as e:
        if not can_fall_back:
            raise
        give_up_device(device, f"model load failed, {type(e).__name__}: {e}")
    if device == "cuda" and os.environ.get("CHATTERBOX_FLOW_FP32") != "1":
        # Half precision for the flow decoder alone: three times faster on a Radeon 8060S, and its
        # mel differs from full precision 150 times less than two takes differ from each other.
        # The token model stays in full precision: half gains nothing there and changes the take.
        flow = model.s3gen.flow_inference

        def half_flow(*args, **kwargs):
            with torch.autocast("cuda", dtype=torch.float16):
                return flow(*args, **kwargs)
        model.s3gen.flow_inference = half_flow

    failed = 0
    for j in todo:
        started = time.time()
        try:
            kwargs = {k: float(j.get(k, v)) for k, v in DEFAULTS.items()}
            if j.get("ref"):
                kwargs["audio_prompt_path"] = j["ref"]
            wav, carried = render(model, torch, j, kwargs, a.short)
            os.makedirs(os.path.dirname(os.path.abspath(j["out"])), exist_ok=True)
            if j["out"].endswith(".mp3"):
                with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
                    pass
                save_wav(tmp.name, wav, model.sr)
                part = j["out"][:-4] + ".part.mp3"
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp.name, part], check=True)
                os.replace(part, j["out"])
                os.unlink(tmp.name)
            else:
                # Write beside the target and rename, so a stopped batch never leaves half a clip
                # that the next run would skip as finished.
                part = j["out"][:-4] + ".part.wav"
                save_wav(part, wav, model.sr)
                os.replace(part, j["out"])
            done = {"out": j["out"], "status": "done", "audio_s": round(wav.shape[-1] / model.sr, 2),
                    "render_s": round(time.time() - started, 1)}
            if carried:
                done["carrier"] = True
            say(done)
            can_fall_back = False
        except Exception as e:  # report and keep going; the batch can be rerun to retry
            # A first job that fails on a GPU is nearly always the device, not the line. A short
            # line with no clean cut is the line: its carrier takes did render.
            if can_fall_back and not str(e).startswith("short line:"):
                give_up_device(device, f"first job failed, {type(e).__name__}: {e}")
            can_fall_back = False
            failed += 1
            say({"out": j["out"], "status": "error", "error": f"{type(e).__name__}: {e}"})
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
