"""Plan a storytime script: one tts-voice batch job per spoken line.

    python3 story_jobs.py SCRIPT CAST WORKDIR --catalog /path/to/voice_library.py

Writes WORKDIR/jobs.jsonl for `tts-voice.sh --batch` (text, out and, for a cloned voice, ref, speaker and emotion) and
WORKDIR/plan.txt, one line per clip in story order with the fields CLIP, REF and TEXT split by
the unit separator (0x1f), which storytime.sh reads to stitch the clips and to render alone
any clip the batch did not make. REF is empty for the default voice. Prints one progress line
per clip to stderr, and the clip count to stdout.

Each job carries a resolved reference file, not a voice name, so the batch means the same thing
to any tts-voice.sh that has --batch.
"""
import argparse
import contextlib
import io
import json
import os
import re
import sys

LINE = re.compile(r"^\[([A-Za-z0-9_]+)(?::([A-Za-z]+))?\] *(.*)$")
SEP = "\x1f"


def parse(text):
    """(character, emotion, text) for every spoken line. No tag means the narrator."""
    lines = []
    for raw in text.splitlines():
        line = raw.strip("\r\n")
        if not line.strip() or line.startswith("#"):
            continue
        m = LINE.match(line)
        who, emotion, said = (m.group(1), (m.group(2) or "").lower(), m.group(3)) if m else ("NARRATOR", "", line)
        if emotion == "neutral":
            emotion = ""
        if said.strip():
            lines.append((who, emotion, said))
    return lines


def flat_ref(voice, flat_dir):
    """A plain NAME with no mood is first looked for in the flat voices folder, as tts-voice.sh does."""
    if "/" in voice or not flat_dir:
        return None
    for cand in (f"{voice}.wav", f"{voice}-supercut.wav"):
        path = os.path.join(flat_dir, cand)
        if os.path.isfile(path):
            return path
    return None


def library_ref(library, voices, voice, emotion):
    """(path, None), or (None, why) when the library has no such voice or mood."""
    err = io.StringIO()
    try:
        with contextlib.redirect_stderr(err):
            return library.resolve(voice, emotion, voices=voices), None
    except SystemExit:
        return None, err.getvalue().strip().removeprefix("Error: ")


def plan(lines, cast, workdir, library=None, voices=None, flat_dir=None, note=lambda s: None):
    """One job per line. Raises ValueError naming the line when a cast voice cannot be found."""
    jobs = []
    for n, (who, emotion, said) in enumerate(lines, 1):
        voice = cast.get(who.upper(), cast.get("NARRATOR", "default"))
        ref = ""
        if voice.endswith(".wav") or voice == "default":
            # A reference file or the built-in voice: neither has moods.
            mood = ""
            if emotion:
                note(f"  note: {who} is cast as {voice}, which has no moods; ignoring :{emotion}")
                emotion = ""
            if voice != "default":
                ref = os.path.abspath(os.path.expanduser(voice))
                if not os.path.isfile(ref):
                    raise ValueError(f"line {n} ({who}): reference not found: {ref}")
        else:
            mood = emotion
            if emotion:
                ref, _ = library_ref(library, voices, voice, emotion)
                if not ref:
                    # Use the neutral reference and say so, rather than stopping the whole story.
                    note(f"  note: {voice} has no {emotion} reference; using neutral (make it with voice-kit)")
                    emotion = ""
            if not ref:
                ref = flat_ref(voice, flat_dir)
            if not ref:
                ref, why = library_ref(library, voices, voice, "neutral")
                if not ref:
                    raise ValueError(f"line {n} ({who}): {why}")
        note(f"  [{who}{':' + emotion if emotion else ''} → {voice}] {said[:60]}...")
        job = {"text": said, "out": f"{workdir}/clip-{n:04d}.mp3"}
        if ref:
            job["ref"] = ref.replace("\\", "/")
            # For Drama 3: who speaks, so a character stays on one engine, and the line's mood.
            job["speaker"] = who
            job["emotion"] = mood or "neutral"
        jobs.append(job)
    return jobs


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("script")
    ap.add_argument("cast")
    ap.add_argument("workdir")
    ap.add_argument("--catalog", required=True, help="tts-voice's voice_library.py")
    a = ap.parse_args(argv)
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8")

    sys.path.insert(0, os.path.dirname(os.path.abspath(a.catalog)))
    import voice_library

    with open(a.script, encoding="utf-8") as f:
        lines = parse(f.read())
    with open(a.cast, encoding="utf-8") as f:
        cast = json.load(f)
    flat_dir = os.path.expanduser(os.environ.get("CHATTERBOX_VOICES_DIR") or "~/wrk/tts-voice-samples/_supercuts")
    try:
        jobs = plan(lines, cast, a.workdir, voice_library, voice_library.scan(), flat_dir,
                    note=lambda s: print(s, file=sys.stderr, flush=True))
    except ValueError as e:
        sys.exit(f"Error: {e}")
    with open(os.path.join(a.workdir, "jobs.jsonl"), "w", encoding="utf-8", newline="\n") as f:
        f.writelines(json.dumps(j, ensure_ascii=False) + "\n" for j in jobs)
    with open(os.path.join(a.workdir, "plan.txt"), "w", encoding="utf-8", newline="\n") as f:
        f.writelines(SEP.join((j["out"], j.get("ref", ""), j["text"])) + "\n" for j in jobs)
    print(len(jobs))


if __name__ == "__main__":
    main()
