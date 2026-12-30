"""Choose the engine for each tts-voice job, and render the Drama 3 ones.

tts-voice.sh calls this; it needs only the standard library.
    python3 engines.py which [--engine E]
        prints "drama3", or "chatterbox" and a tab and the reason Drama 3 cannot run here
    python3 engines.py run --jobs FILE --left FILE [--engine E] [--force] [--device D] [--short S]
        renders what Drama 3 should render and writes the jobs Chatterbox must render to --left

auto uses Drama 3 for jobs with a reference voice when this machine can run it, and Chatterbox for
the rest. Under auto a clip Drama 3 cannot render goes to Chatterbox, always after the Drama 3
process has ended: the two models never share memory. drama3 named outright never falls back.
A job's own "engine" overrides --engine, and --engine overrides $TTS_VOICE_ENGINE.

Exit status: 0, 1 when a clip failed for good, 2 for bad input, 3 when Drama 3 was named outright
and cannot run.
"""
import argparse
import hashlib
import json
import os
import platform
import re
import subprocess
import sys
import tempfile

import short_lines
from jobs_file import ENGINES, check, read_jobs

HERE = os.path.dirname(os.path.abspath(__file__))
MODEL = "mlx-community/fish-audio-drama-3-4bit"
GB = 1e9
MIN_TOTAL_GB = 48  # the model peaks at about 29 GB, which leaves too little on a 36 GB Mac
MIN_FREE_GB = 30
REF_SECONDS = 20  # a longer recording with no known transcript is cut at a pause before this
CUE = re.compile(r"\[[A-Za-z][^\[\]]*\]\s*")
SETUP = "see Drama 3 setup in the tts-voice SKILL.md"


def note(msg):
    print(f"note: {msg}", file=sys.stderr, flush=True)


# ── Can this machine run Drama 3? ──

def drama_python():
    repo = os.path.expanduser(os.environ.get("DRAMA3_REPO") or "~/wrk/opc/fish-drama-3")
    return os.path.expanduser(os.environ.get("DRAMA3_PYTHON") or os.path.join(repo, ".venv", "bin", "python"))


def model_dir():
    """The folder of the downloaded model, or None. Never downloads."""
    name = os.environ.get("DRAMA3_MODEL") or MODEL
    folder = os.path.expanduser(name)
    if not os.path.isdir(folder):
        hub = os.environ.get("HF_HUB_CACHE") or os.path.join(
            os.environ.get("HF_HOME") or "~/.cache/huggingface", "hub")
        repo = os.path.join(os.path.expanduser(hub), "models--" + name.replace("/", "--"))
        try:
            with open(os.path.join(repo, "refs", "main"), encoding="utf-8") as f:
                folder = os.path.join(repo, "snapshots", f.read().strip())
        except OSError:
            return None
        blobs = os.path.join(repo, "blobs")
        if os.path.isdir(blobs) and any(b.endswith(".incomplete") for b in os.listdir(blobs)):
            return None
    try:
        names = os.listdir(folder)
    except OSError:
        return None
    whole = {"config.json", "tokenizer.json", "codec.safetensors"} <= set(names)
    # exists() follows the cache's links, so a link to a missing blob counts as missing.
    shards = [n for n in names if n.startswith("model") and n.endswith(".safetensors")]
    return folder if whole and shards and all(os.path.exists(os.path.join(folder, n)) for n in names) else None


def memory_gb():
    """(total, free) in GB on macOS. Free counts the pages the system can hand over at once."""
    total = int(subprocess.run(["sysctl", "-n", "hw.memsize"], capture_output=True, text=True, check=True).stdout)
    out = subprocess.run(["vm_stat"], capture_output=True, text=True, check=True).stdout
    page = int(re.search(r"page size of (\d+)", out).group(1))
    pages = sum(int(re.search(rf"Pages {k}:\s+(\d+)", out).group(1)) for k in ("free", "inactive", "speculative"))
    return total / GB, pages * page / GB


def has_mlx_audio(python):
    probe = ("import importlib.util as u, os; s = u.find_spec('mlx_audio'); "
             "print(bool(s and os.path.isdir(os.path.join(os.path.dirname(s.origin), 'tts', 'models', 'fish_drama3'))))")
    r = subprocess.run([python, "-c", probe], capture_output=True, text=True)
    return r.stdout.strip() == "True"


def why_not_installed():
    """Why Drama 3 can never run here as things stand, or None."""
    if platform.system() != "Darwin" or platform.machine() != "arm64":
        return "Drama 3 needs an Apple Silicon Mac"
    python = drama_python()
    if not os.access(python, os.X_OK):
        return f"no Drama 3 environment at {python} ({SETUP})"
    if not has_mlx_audio(python):
        return f"{python} has no mlx-audio with Drama 3, 0.6.2 or later ({SETUP})"
    if not model_dir():
        return f"the Drama 3 model ({os.environ.get('DRAMA3_MODEL') or MODEL}, 22 GB) is not downloaded ({SETUP})"
    return None


def why_no_memory():
    need = float(os.environ.get("DRAMA3_MIN_FREE_GB") or MIN_FREE_GB)
    try:
        total, free = memory_gb()
    except (OSError, subprocess.CalledProcessError, AttributeError, ValueError):
        return "could not read this Mac's memory"
    if total < MIN_TOTAL_GB:
        return f"Drama 3 needs a Mac with {MIN_TOTAL_GB} GB of memory or more; this one has {total:.0f}"
    if free < need:
        return f"Drama 3 needs {need:.0f} GB of free memory and {free:.0f} GB is free; close something large"
    return None


# ── What does the reference recording say? ──

def read_json(path):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def card_script(wav):
    """The words a library reference reads, from the voice.json beside it."""
    card = read_json(os.path.join(os.path.dirname(wav), "voice.json"))
    entry = (card.get("references") or {}).get(os.path.splitext(os.path.basename(wav))[0]) or {}
    return entry["script"] if "script" in entry else card.get("script")


def kit_script(wav):
    """The words a story's reference reads, from the voice-kit.json beside it."""
    kit = read_json(os.path.join(os.path.dirname(wav), "voice-kit.json"))
    entry = next((r for r in (kit.get("references") or {}).values() if r.get("file") == os.path.basename(wav)), None)
    if entry is None:
        return None
    if entry.get("transcript"):
        return entry["transcript"]
    if kit.get("script") and kit["script"] != "default":
        return kit["script"]
    # Kits made before transcripts were kept name the library file, or at least the voice.
    library = os.path.expanduser(os.environ.get("VOICE_LIBRARY") or "~/.config/voice-kit")
    places = [entry.get("library"), os.path.join(library, kit.get("engine") or "", kit.get("voice") or "", os.path.basename(wav))]
    return next((s for s in (card_script(p) for p in places if p) if s), None)


def cache_dir():
    return os.path.expanduser(os.environ.get("TTS_VOICE_CACHE") or "~/.cache/tts-voice")


def pause_before_end(samples, rate, earliest=8.0):
    """Where to cut a long recording: the middle of its last clear pause, or None."""
    hop = rate // 100
    found = [g for g in short_lines.gaps(short_lines.frame_db(samples, hop)) if g[0] * hop > earliest * rate]
    return sum(found[-1]) // 2 * hop if found else None


def heard(wav):
    """(wav, transcript) for a recording with no known script, by whisper.cpp, kept by content.

    A recording over REF_SECONDS is cut at a pause first. To correct a transcript, edit the .txt.
    """
    with open(wav, "rb") as f:
        key = hashlib.sha1(f.read()).hexdigest()[:16]
    folder = os.path.join(cache_dir(), "references")
    text_file, cut_file = os.path.join(folder, key + ".txt"), os.path.join(folder, key + ".wav")
    if os.path.exists(text_file):
        with open(text_file, encoding="utf-8") as f:
            return (cut_file if os.path.exists(cut_file) else wav), f.read().strip()
    whisper = os.path.expanduser(os.environ.get("TTS_VOICE_WHISPER") or "~/.cache/narrate/whisper/main")
    model = os.path.expanduser(os.environ.get("TTS_VOICE_WHISPER_MODEL")
                               or os.path.join(os.path.dirname(whisper), "ggml-base.en.bin"))
    if not os.access(whisper, os.X_OK) or not os.path.exists(model):
        raise LookupError(f"nothing says what {wav} reads, and there is no whisper.cpp at {whisper} to find out; "
                          "pass --ref-text, or run the narrate skill's narrate.mjs setup --whisper")
    import array
    import wave
    os.makedirs(folder, exist_ok=True)
    rate = 16000
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", wav, "-t", str(REF_SECONDS + 1), "-ac", "1", "-ar", str(rate),
                        "-f", "s16le", "-"], capture_output=True)
    if r.returncode != 0:
        raise LookupError(f"ffmpeg could not read {wav}: {r.stderr.decode(errors='replace').strip()}")
    pcm = array.array("h", r.stdout)
    use = wav
    if len(pcm) > REF_SECONDS * rate:
        at = pause_before_end(pcm[:REF_SECONDS * rate], rate) or REF_SECONDS * rate
        pcm, use = pcm[:at], cut_file
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-t", str(at / rate), "-ac", "1", "-ar", "24000",
                        cut_file], check=True)
    with tempfile.TemporaryDirectory() as d:
        clip = os.path.join(d, "ref.wav")
        with wave.open(clip, "wb") as w:
            w.setparams((1, 2, rate, 0, "NONE", ""))
            w.writeframes(pcm.tobytes())
        r = subprocess.run([whisper, "-m", model, "-f", clip, "-nt", "-np"], capture_output=True, text=True)
    text = " ".join(r.stdout.split())
    if r.returncode != 0 or not re.search(r"\w", text):
        raise LookupError(f"whisper heard no words in {wav}; pass --ref-text")
    with open(text_file, "w", encoding="utf-8") as f:
        f.write(text + "\n")
    note(f"heard {os.path.basename(wav)} as {text!r}; correct it in {text_file}")
    return use, text


def reference(job):
    """(wav, transcript) for a job: its own ref_text, the library card, the story kit, or by ear."""
    ref = delivery(job)[0]
    text = (job.get("ref_text") if ref == job["ref"] else None) or card_script(ref) or kit_script(ref)
    return (ref, text) if text else heard(ref)


# ── Which engine says what ──

# How Drama 3 is given a mood. Measured 2026-12-30: 4 Inworld voices, 2 lines per mood, whisper heard
# every word. For sad, afraid and warm the mood's own reference alone matched that recording's pitch
# and level best, and a cue on the neutral reference left warm unchanged. For angry and excited the
# mood reference pushed the pitch 10 to 16 semitones up, far past the recording itself; the neutral
# reference with a cue kept closer to the speaker's voice. For whisper only a cue gave real whispering.
# A mood reference and its cue together overshot every time. Happy was not measured.
CUED = ("angry", "excited", "whisper")


def delivery(job):
    """(reference, text) for Drama 3: which recording to clone, and the text with any cue in front."""
    ref, text = job["ref"], job["text"].strip()
    if text.startswith("["):
        return ref, text  # the writer's own cue
    if "cue" in job:
        return ref, f"[{job['cue']}] {text}" if job["cue"] else text
    mood = job.get("emotion")
    if not mood or mood == "neutral":
        return ref, text
    if os.path.splitext(os.path.basename(ref))[0] == mood:
        neutral = os.path.join(os.path.dirname(ref), "neutral.wav")
        if mood not in CUED or not os.path.exists(neutral):
            return ref, text
        ref = neutral
    return ref, f"[{mood}] {text}"


def for_chatterbox(job):
    """A job Drama 3 gave up, without the bracketed cues Chatterbox would read aloud."""
    plain = CUE.sub("", job["text"]).strip()
    return {**job, "text": plain} if plain else job


def character(job):
    """Who speaks: the job's speaker, or the voice its reference belongs to."""
    if job.get("speaker"):
        return job["speaker"]
    folder = os.path.dirname(job["ref"])
    known = any(os.path.exists(os.path.join(folder, n)) for n in ("voice.json", "voice-kit.json"))
    return os.path.basename(folder) if known else os.path.basename(job["ref"])


def why_device(device):
    if device in ("cpu", "cuda"):
        return f"--{device} was asked for, and Drama 3 runs on the Apple GPU"
    return None


def split(jobs, asked, device="auto", lookup=reference):
    """(drama3 jobs, chatterbox jobs). Raises ValueError, or RuntimeError when Drama 3 was named
    outright and cannot run. asked is --engine, or None to use $TTS_VOICE_ENGINE."""
    default = asked or os.environ.get("TTS_VOICE_ENGINE") or "auto"
    if default not in ENGINES:
        raise ValueError(f"unknown engine {default!r} in TTS_VOICE_ENGINE (auto, drama3 or chatterbox)")
    named = lambda j: j.get("engine") or asked  # a machine default does not claim the built-in voice
    want = [j.get("engine") or default for j in jobs]
    bad = [j for j in jobs if named(j) == "drama3" and not j.get("ref")]
    if bad:
        raise ValueError(f"Drama 3 has no built-in voice ({bad[0]['text'][:40]!r}): give a voice or a "
                         "reference, or use chatterbox")
    could = [(j, w) for j, w in zip(jobs, want) if w != "chatterbox" and j.get("ref")]
    if not could:
        return [], list(jobs)
    must = any(w == "drama3" for _, w in could)
    why = why_not_installed() or why_device(device)
    if why and must:
        raise RuntimeError(why)
    ready, lost = {}, {}
    if not why:
        seen = {}
        for j, w in could:
            key = (delivery(j)[0], j.get("ref_text"))
            try:
                if key not in seen:
                    seen[key] = lookup(j)
                ready[id(j)] = seen[key]
            except LookupError as e:
                if w == "drama3":
                    raise ValueError(str(e))
                lost.setdefault(character(j), str(e))
        for who, reason in lost.items():
            note(f"Chatterbox says every line of {who}, so the voice stays the same: {reason}")
    drama, chatter = [], []
    for j, w in zip(jobs, want):
        if w == "chatterbox" or not j.get("ref"):
            chatter.append(j)
        elif why or (w == "auto" and character(j) in lost):
            chatter.append(for_chatterbox(j))
        else:
            ref, text = ready[id(j)]
            drama.append((j, {"say": delivery(j)[1], "out": j["out"], "ref": ref, "ref_text": text, "seed": j.get("seed")}))
    if why:
        note(f"using Chatterbox: {why}")
    return drama, chatter


class OneAtATime:
    """Holds a lock while Drama 3 is loaded, so two calls never load it twice."""

    def __enter__(self):
        import fcntl
        os.makedirs(cache_dir(), exist_ok=True)
        self.f = open(os.path.join(cache_dir(), "drama3.lock"), "w")
        try:
            fcntl.flock(self.f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError:
            note("another Drama 3 render is running; waiting for it to end")
            fcntl.flock(self.f, fcntl.LOCK_EX)

    def __exit__(self, *_):
        self.f.close()


def run_drama(todo, on_line):
    """One Drama 3 process over todo. Returns (jobs with no result, reason) after it has ended."""
    waiting = {p["out"]: (j, p) for j, p in todo}
    with tempfile.TemporaryDirectory() as d:
        jobs_file, log_file = os.path.join(d, "jobs.jsonl"), os.path.join(d, "log")
        with open(jobs_file, "w", encoding="utf-8") as f:
            f.writelines(json.dumps(p) + "\n" for _, p in todo)
        with open(log_file, "w+", encoding="utf-8", errors="replace") as log:
            proc = subprocess.Popen([drama_python(), os.path.join(HERE, "drama3-run.py"), "--jobs", jobs_file,
                                     "--model", model_dir()], stdout=subprocess.PIPE, stderr=log, text=True)
            for line in proc.stdout:
                try:
                    r = json.loads(line)
                except ValueError:
                    continue
                if r.get("out") in waiting:
                    on_line(waiting.pop(r["out"])[0], r)
            code = proc.wait()
            log.seek(0)
            lines = [x.strip() for x in log if x.strip()]
    if not waiting:
        return [], None
    said = next((x for x in reversed(lines) if x.startswith("load-failed: ")), None)
    why = f"the model could not load ({said[13:300]})" if said else f"its process ended early, exit {code}"
    if lines and not said:
        why += f" ({lines[-1][:200]})"
    return list(waiting.values()), why


def render(drama, emit):
    """Render drama jobs. Returns (jobs handed to Chatterbox, count failed for good)."""
    strict = lambda j: j["_named"]
    done, handed, reasons, failed = set(), [], {}, 0

    def give_up(j, why):
        nonlocal failed
        if strict(j):
            failed += 1
            emit({"out": j["out"], "status": "error", "engine": "drama3", "error": why})
        else:
            handed.append(j)
            reasons.setdefault(why, []).append(j)

    def on_line(j, r):
        if r["status"] == "done":
            done.add(character(j))
            emit(r)
        else:
            give_up(j, r.get("error", "unknown error"))

    with OneAtATime():
        why = why_no_memory()
        rest = drama
        if not why:
            rest, why = run_drama(drama, on_line)
            if rest and len(rest) < len(drama):  # it got somewhere before it died: once more
                note(f"Drama 3 stopped partway: {why}; starting it again for {len(rest)} clips")
                rest, why = run_drama(rest, on_line)
        for j, _ in rest:
            give_up(j, why)
    for why, js in reasons.items():
        note(f"Chatterbox says {len(js)} of {len(drama)} clips, because Drama 3 could not: {why}")
    both = sorted({character(j) for j in handed} & done)
    if both:
        note(f"two engines voice {', '.join(both)} in this run, and may not sound like one person; "
             "listen to those lines, or render them all with --engine chatterbox")
    return handed, failed


def cmd_run(a, out=sys.stdout):
    emit = lambda r: print(json.dumps(r), file=out, flush=True)
    jobs = read_jobs(a.jobs)
    problems = [p for p in (check(j, i) for i, j in enumerate(jobs)) if p]
    if problems:
        print("error: " + "\n".join(problems), file=sys.stderr)
        return 2
    todo = [j for j in jobs if a.force or not os.path.exists(j["out"])]
    try:
        drama, chatter = split(todo, a.engine, a.device)
    except ValueError as e:
        print(f"error: {e}", file=sys.stderr)
        return 2
    except RuntimeError as e:
        print(f"error: Drama 3 was asked for and cannot run: {e}", file=sys.stderr)
        return 3
    for j in jobs:
        if j not in todo:
            emit({"out": j["out"], "status": "skipped"})
    default = a.engine or os.environ.get("TTS_VOICE_ENGINE") or "auto"
    for j, _ in drama:
        j["_named"] = (j.get("engine") or default) == "drama3"
    handed, failed = render(drama, emit) if drama else ([], 0)
    left = chatter + [for_chatterbox(j) for j in handed]
    with open(a.left, "w", encoding="utf-8") as f:
        f.writelines(json.dumps({k: v for k, v in j.items() if k != "_named"}) + "\n" for j in left)
    return 1 if failed else 0


def main(argv=None):
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ("which", "run"):
        p = sub.add_parser(name)
        p.add_argument("--engine", choices=ENGINES)
        p.add_argument("--device", default="auto")
    p.add_argument("--jobs", required=True)
    p.add_argument("--left", required=True, help="where to write the jobs Chatterbox must render")
    p.add_argument("--force", action="store_true")
    a = ap.parse_args(argv)
    if a.cmd == "run":
        return cmd_run(a)
    if (a.engine or os.environ.get("TTS_VOICE_ENGINE")) == "chatterbox":
        why = "chatterbox was asked for"
    else:
        why = why_not_installed() or why_device(a.device) or why_no_memory()
    print(f"chatterbox\t{why}" if why else "drama3")
    return 0


if __name__ == "__main__":
    sys.exit(main())
