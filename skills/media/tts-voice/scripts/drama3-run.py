"""Render Fish Audio Drama 3 jobs with the model loaded once (Apple Silicon, through mlx-audio).

engines.py runs this with the Python of the Drama 3 environment:
    python drama3-run.py --jobs jobs.jsonl --model /path/to/snapshot
Each job is {"say", "out", "ref", "ref_text", "seed"?}: say is the text with any cue in front, and
ref_text is what the reference recording says, which the model requires. Prints one JSON line per
job: out, status (done or error), engine, audio seconds, render seconds, and take when the first
was no good. Exit status 3 means the model could not load and nothing was rendered.

Drama 3 speaks at 44.1 kHz. Clips are written as mono 24 kHz 16-bit WAV, because storytime and
narrate-doc join clips at Chatterbox's rate, or as MP3 when out ends in .mp3.
"""
import argparse
import array
import json
import math
import os
import re
import subprocess
import sys
import time
import wave

from jobs_file import read_jobs
from short_lines import frame_db, speech_span

RATE = 24000
TAKES = 2  # the first try and one retry with another seed
LOAD_FAILED = 3
FRAMES_PER_S = 44100 / 2048  # the codec's frame rate
CACHE_BYTES = 2 * 1024 ** 3  # MLX keeps freed buffers up to this; without a limit it grew to tens of GB
LEAD_S, TAIL_S = 0.05, 0.15  # silence kept at each end; storytime adds its own gaps
CUE = re.compile(r"\[[^\[\]]*\]")


def longest(text):
    """Seconds no sound reading of this text needs. A take that reaches it has run away."""
    words = len(re.findall(r"[^\W_]+(?:'[^\W_]+)?", CUE.sub(" ", text)))
    return 4.0 + 1.2 * words


def trimmed(samples, rate=RATE):
    """The clip with the silence at its ends cut to LEAD_S and TAIL_S. Raises when it is silent."""
    hop = rate // 100
    if not samples or max(abs(x) for x in samples) < 0.003:
        raise RuntimeError("the clip is silent")
    a, b = speech_span(frame_db(samples, hop))
    return samples[max(0, a * hop - int(LEAD_S * rate)):b * hop + int(TAIL_S * rate)]


def write_wav(path, samples, rate=RATE):
    pcm = array.array("h", (max(-32768, min(32767, round(x * 32767))) for x in samples))
    if sys.byteorder == "big":
        pcm.byteswap()
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(pcm.tobytes())


def save(out, samples):
    """Write beside the target and rename, so a stopped batch never leaves half a clip."""
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    part = out[:-4] + ".part.wav"
    write_wav(part, samples)
    if out.endswith(".mp3"):
        mp3 = out[:-4] + ".part.mp3"
        try:
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", part, mp3], check=True)
        finally:
            os.unlink(part)
        part = mp3
    os.replace(part, out)


def take(model, mx, resample, job, seed):
    """One take as a list of samples at RATE. Raises when the take is unusable."""
    limit = min(1024, math.ceil(longest(job["say"]) * FRAMES_PER_S))
    if seed is not None:
        mx.random.seed(seed)
    # The model splits long text into chunks and applies the limit to each.
    chunks = list(model.generate(text=job["say"], ref_audio=job["ref"], ref_text=job["ref_text"],
                                 max_tokens=limit))
    parts = [c.audio.tolist() for c in chunks]
    if any(len(p) / model.sample_rate >= limit / FRAMES_PER_S - 0.1 for p in parts):
        raise RuntimeError(f"the take ran on past {limit / FRAMES_PER_S:.0f} s")
    raw = [x for p in parts for x in p]
    return trimmed([float(x) for x in resample(raw, model.sample_rate, RATE)])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--jobs", required=True)
    ap.add_argument("--model", required=True, help="the folder of a downloaded model; nothing is downloaded")
    a = ap.parse_args()
    # Libraries print load messages to stdout; keep stdout for the JSON lines alone.
    report, sys.stdout = sys.stdout, sys.stderr
    jobs = read_jobs(a.jobs)
    os.environ["HF_HUB_OFFLINE"] = "1"
    try:
        import mlx.core as mx
        import numpy as np
        from mlx_audio.tts.utils import load_model
        from mlx_audio.utils import resample_audio
        mx.set_cache_limit(CACHE_BYTES)
        model = load_model(a.model)
    except Exception as e:
        print(f"load-failed: {type(e).__name__}: {e}", file=sys.stderr, flush=True)
        sys.exit(LOAD_FAILED)

    def resample(samples, rate_in, rate_out):
        return resample_audio(np.array(samples, dtype=np.float32), rate_in, rate_out).tolist()

    failed = 0
    for j in jobs:
        started, errors = time.time(), []
        line = {"out": j["out"], "status": "error", "engine": "drama3"}
        for t in range(TAKES):
            try:
                seed = j.get("seed")
                samples = take(model, mx, resample, j, None if seed is None else int(seed) + 7919 * t)
                save(j["out"], samples)
                line.update(status="done", audio_s=round(len(samples) / RATE, 2), render_s=round(time.time() - started, 1))
                if t:
                    line["take"] = t + 1
                break
            except Exception as e:
                errors.append(f"{type(e).__name__}: {e}")
            finally:
                mx.clear_cache()
        else:
            failed += 1
            line["error"] = "; then ".join(errors)
        print(json.dumps(line), file=report, flush=True)
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
