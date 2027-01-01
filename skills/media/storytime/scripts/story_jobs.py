"""Plan a storytime script: one tts-voice batch job per spoken line.

    python3 story_jobs.py SCRIPT CAST WORKDIR --catalog /path/to/voice_library.py [--engine E] [--redo 12,40|all]
    python3 story_jobs.py --finish WORKDIR

Writes WORKDIR/jobs.jsonl for `tts-voice.sh --batch` (text, out and, for a cloned voice, ref, speaker and emotion) and
WORKDIR/plan.txt, one line per clip in story order with the fields CLIP, REF and TEXT split by
the unit separator (0x1f), which storytime.sh reads to stitch the clips and to render alone
any clip the batch did not make. REF is empty for the default voice. Prints one progress line
per clip to stderr, and the clip count to stdout.

A clip is named after everything it is made from: the words, the contents of the reference
recording, the mood and the engine. The batch skips a clip that exists, so a stopped render goes
on where it was, and a changed script renders only what changed. Nothing old can be reused by
mistake, because anything that differs has another name. --redo drops the clips of those script
lines, for a new take. --finish, after the MP3 is made, deletes the clips the story no longer uses
and names the characters that two engines voice.

Each job carries a resolved reference file, not a voice name, so the batch means the same thing
to any tts-voice.sh that has --batch.
"""
import argparse
import contextlib
import functools
import hashlib
import io
import json
import os
import re
import sys
from typing import NamedTuple

LINE = re.compile(r"^\[([A-Za-z0-9_]+)(?::([A-Za-z]+))?\] *(.*)$")
REVIEW_OK = re.compile(r"^#\s*review-ok:\s*(\S.*)$")
CLIP = re.compile(r"^clip-[0-9a-f]{12}(-\d+)?\.mp3$")
SEP = "\x1f"


class Line(NamedTuple):
    n: int  # its line in the script file
    who: str
    emotion: str
    said: str
    ok: str = ""  # the reason in a "# review-ok: reason" comment above it (see review_script.py)


def parse(text):
    """Every spoken line. No tag means the narrator."""
    lines, ok = [], ""
    for n, raw in enumerate(text.split("\n"), 1):
        line = raw.strip("\r\n")
        if not line.strip() or line.startswith("#"):
            found = REVIEW_OK.match(line)
            ok = found.group(1).strip() if found else ok
            continue
        m = LINE.match(line)
        who, emotion, said = (m.group(1).upper(), (m.group(2) or "").lower(), m.group(3)) if m else ("NARRATOR", "", line)
        if emotion == "neutral":
            emotion = ""
        if said.strip():
            lines.append(Line(n, who, emotion, said, ok))
            ok = ""
    return lines


@functools.lru_cache(maxsize=None)
def contents(path):
    with open(path, "rb") as f:
        return hashlib.sha1(f.read()).hexdigest()


def clip_name(said, ref, mood, engine, nth):
    """The same words in the same voice a second time get a take of their own."""
    made_from = json.dumps([said, contents(ref) if ref else "default", mood, engine if ref else ""], ensure_ascii=False)
    return f"clip-{hashlib.sha1(made_from.encode('utf-8')).hexdigest()[:12]}{f'-{nth}' if nth > 1 else ''}.mp3"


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


def plan(lines, cast, workdir, library=None, voices=None, flat_dir=None, note=lambda s: None, engine=""):
    """One job per line. Raises ValueError naming the line when a cast voice cannot be found."""
    jobs, times = [], {}
    for n, who, emotion, said, _ in lines:
        voice = cast.get(who, cast.get("NARRATOR", "default"))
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
        note(f"  {n} [{who}{':' + emotion if emotion else ''} → {voice}] {said[:60]}...")
        first = clip_name(said, ref, mood, engine, 1)
        times[first] = times.get(first, 0) + 1
        job = {"text": said, "out": f"{workdir}/{clip_name(said, ref, mood, engine, times[first])}"}
        if ref:
            job["ref"] = ref.replace("\\", "/")
            # For Drama 3: who speaks, so a character stays on one engine, and the line's mood.
            job["speaker"] = who
            job["emotion"] = mood or "neutral"
        jobs.append(job)
    return jobs


def redo(lines, jobs, asked):
    """Delete the clips of the named script lines, or of all of them. Raises ValueError for a line with no clip."""
    by_line = {str(line.n): job["out"] for line, job in zip(lines, jobs)}
    wanted = list(by_line) if asked == "all" else [x.strip() for x in asked.split(",") if x.strip()]
    for n in wanted:
        if n not in by_line:
            raise ValueError(f"--redo {n}: line {n} of the script is not a spoken line")
    for n in wanted:
        if os.path.exists(by_line[n]):
            os.remove(by_line[n])


def finish(workdir, note):
    """After a good render: drop the clips this story no longer uses, and name the characters two engines voice."""
    with open(os.path.join(workdir, "clips.json"), encoding="utf-8") as f:
        clips = json.load(f)
    used = {c["clip"] for c in clips}
    for name in os.listdir(workdir):
        if CLIP.match(name) and name not in used:
            os.remove(os.path.join(workdir, name))
    record, engines = os.path.join(workdir, "engines.json"), {}
    if os.path.exists(record):
        with open(record, encoding="utf-8") as f:
            engines = json.load(f)
    with open(os.path.join(workdir, "batch.out"), encoding="utf-8", errors="replace") as f:
        for line in f:
            try:
                result = json.loads(line)
            except ValueError:
                continue
            if isinstance(result, dict) and result.get("status") == "done" and result.get("engine") and result.get("out"):
                engines[re.split(r"[\\/]", result["out"])[-1]] = result["engine"]
    engines = {name: e for name, e in engines.items() if name in used}
    with open(record, "w", encoding="utf-8") as f:
        json.dump(engines, f, indent=1)
    heard = {}
    for c in clips:
        if c["cloned"] and c["clip"] in engines:
            heard.setdefault(c["who"], {}).setdefault(engines[c["clip"]], []).append(str(c["line"]))
    for who, by in heard.items():
        if len(by) > 1:
            few = min(by, key=lambda e: len(by[e]))
            note(f"  note: two engines voice {who} and may not sound like one person. {few} said script lines "
                 f"{','.join(by[few])}: try --redo with those lines, or render the story with --engine chatterbox")


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("script", nargs="?")
    ap.add_argument("cast", nargs="?")
    ap.add_argument("workdir", nargs="?")
    ap.add_argument("--catalog", help="tts-voice's voice_library.py")
    ap.add_argument("--engine", default="", help="the engine that will render, part of each clip's name")
    ap.add_argument("--redo", default="", metavar="LINES", help="script lines to render again, such as 12,40, or all")
    ap.add_argument("--finish", metavar="WORKDIR", help="tidy the clips after the story is stitched")
    a = ap.parse_args(argv)
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8")
    note = lambda s: print(s, file=sys.stderr, flush=True)
    if a.finish:
        return finish(a.finish, note)
    if not (a.workdir and a.catalog):
        ap.error("needs SCRIPT CAST WORKDIR --catalog FILE, or --finish WORKDIR")

    sys.path.insert(0, os.path.dirname(os.path.abspath(a.catalog)))
    import voice_library

    with open(a.script, encoding="utf-8-sig") as f:
        lines = parse(f.read())
    with open(a.cast, encoding="utf-8-sig") as f:
        cast = {who.upper(): voice for who, voice in json.load(f).items()}
    flat_dir = os.path.expanduser(os.environ.get("CHATTERBOX_VOICES_DIR") or "~/wrk/tts-voice-samples/_supercuts")
    try:
        jobs = plan(lines, cast, a.workdir, voice_library, voice_library.scan(), flat_dir, note=note, engine=a.engine)
        if a.redo:
            redo(lines, jobs, a.redo)
    except ValueError as e:
        sys.exit(f"Error: {e}")
    with open(os.path.join(a.workdir, "jobs.jsonl"), "w", encoding="utf-8", newline="\n") as f:
        f.writelines(json.dumps(j, ensure_ascii=False) + "\n" for j in jobs)
    with open(os.path.join(a.workdir, "plan.txt"), "w", encoding="utf-8", newline="\n") as f:
        f.writelines(SEP.join((j["out"], j.get("ref", ""), j["text"])) + "\n" for j in jobs)
    with open(os.path.join(a.workdir, "clips.json"), "w", encoding="utf-8") as f:
        json.dump([{"clip": os.path.basename(j["out"]), "line": line.n, "who": line.who, "cloned": "ref" in j} for line, j in zip(lines, jobs)], f)
    kept = sum(os.path.exists(j["out"]) for j in jobs)
    if kept:
        note(f"  {kept} of {len(jobs)} clips are already made; rendering {len(jobs) - kept}")
    print(len(jobs))


if __name__ == "__main__":
    main()
