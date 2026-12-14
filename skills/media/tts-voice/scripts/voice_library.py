#!/usr/bin/env python3
"""The voice library: Chatterbox reference WAVs from any source, cataloged in one place.

Layout (root: $VOICE_LIBRARY, default ~/.config/voice-kit):
  <source>/<voice>/<emotion>.wav     mono 24 kHz, about 10 s
  <source>/<voice>/voice.json        the voice's card (format: references/voice-library.md)
  <source>/<voice>/<lang>/           the same voice in another language (ja, es): WAVs and its own card
  <dir>/<name>.wav                   flat legacy folders such as _supercuts: neutral only, no card

Makers write cards (the inworld-tts skill, or `add` here); this script only lists, resolves
and imports. Standard library only; `add` needs ffmpeg.
"""

import argparse
import datetime
import json
import os
import re
import shutil
import subprocess
import sys
import wave

CARD = "voice.json"

# A language subfolder is a lower-case BCP-47 primary subtag (ja, es, yue); script-<hash>
# folders and anything else are not scanned.
LANG_DIR = re.compile(r"^[a-z]{2,3}$")


def lang_key(tag):
    """Primary language subtag, lower case: en-US and en_us are both en."""
    return (tag or "").replace("_", "-").split("-")[0].lower()


def die(msg, code=1):
    print(f"Error: {msg}", file=sys.stderr)
    sys.exit(code)


def root_dir():
    return os.path.expanduser(os.environ.get("VOICE_LIBRARY") or "~/.config/voice-kit")


def wav_seconds(path):
    try:
        with wave.open(path, "rb") as w:
            return round(w.getnframes() / float(w.getframerate()), 1)
    except (wave.Error, EOFError, OSError):
        return None


def read_card(folder):
    path = os.path.join(folder, CARD)
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def write_card(folder, card):
    tmp = os.path.join(folder, CARD + ".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(card, f, indent=2, ensure_ascii=False)
        f.write("\n")
    os.replace(tmp, os.path.join(folder, CARD))


def scan(root=None):
    """Every voice in the library: one dict per voice with its card fields and references."""
    root = root or root_dir()
    voices = []
    if not os.path.isdir(root):
        return voices
    for source in sorted(os.listdir(root)):
        sdir = os.path.join(root, source)
        if not os.path.isdir(sdir) or source.startswith("."):
            continue
        # Flat legacy folder: NAME.wav or NAME-supercut.wav, one neutral reference each.
        for name in sorted(os.listdir(sdir)):
            p = os.path.join(sdir, name)
            if name.endswith(".wav") and os.path.isfile(p):
                voice = name[:-4]
                voice = voice[:-9] if voice.endswith("-supercut") else voice
                voices.append({"source": source, "voice": voice, "id": f"{source}/{voice}", "flat": True, "tags": [],
                               "references": {"neutral": {"path": p, "seconds": wav_seconds(p)}}})
        for voice in sorted(os.listdir(sdir)):
            vdir = os.path.join(sdir, voice)
            if not os.path.isdir(vdir):
                continue
            top = folder_entry(source, voice, vdir)
            if top:
                voices.append(top)
            for lang in sorted(os.listdir(vdir)):
                if LANG_DIR.match(lang) and os.path.isdir(os.path.join(vdir, lang)):
                    sub = folder_entry(source, voice, os.path.join(vdir, lang), lang, parent=top or read_card(vdir))
                    if sub:
                        voices.append(sub)
    return voices


def folder_entry(source, voice, folder, lang=None, parent=None):
    """One library entry: a voice folder, or one of its language subfolders (lang set).

    A language folder inherits the voice's card fields (gender, tags) and overrides them
    with its own card; its language defaults to the folder name.
    """
    card = read_card(folder)
    refs = {}
    for name in sorted(os.listdir(folder)):
        if name.endswith(".wav") and not name.endswith(".part.wav"):
            e = name[:-4]
            entry = (card.get("references") or {}).get(e) or {}
            p = os.path.join(folder, name)
            refs[e] = {**entry, "path": p, "seconds": entry.get("seconds") or wav_seconds(p)}
    if not refs:
        return None
    keep = ("references", "native_language", "script", "id")
    base = {k: v for k, v in (parent or {}).items() if k not in keep} if lang else {}
    out = {**base, **{k: v for k, v in card.items() if k != "references"}, "source": source, "voice": voice}
    if lang:
        out["lang"] = lang
        out.setdefault("language", lang)
        if lang_key(out["language"]) != lang:
            out["language"] = lang
    out["id"] = "/".join([source, voice] + ([lang] if lang else []))
    out["tags"] = out.get("tags") or []
    out["references"] = refs
    return out


def matches(v, args):
    if args.source and v["source"].lower() != args.source.lower():
        return False
    if args.lang and not (v.get("language") or "").upper().replace("-", "_").startswith(args.lang.upper().replace("-", "_")):
        return False
    if args.gender and (v.get("gender") or "") != args.gender:
        return False
    tags = [t.lower() for t in v["tags"]]
    if any(t.lower() not in tags for t in args.tag or []):
        return False
    if args.emotion and args.emotion not in v["references"]:
        return False
    if args.search:
        hay = " ".join([v["source"], v["voice"], v.get("description") or "", v.get("origin") or "",
                        " ".join(v["tags"])]).lower()
        if not all(w in hay for w in args.search.lower().split()):
            return False
    return True


def cmd_list(args):
    voices = [v for v in scan() if matches(v, args)]
    if args.json:
        print(json.dumps(voices, indent=1, ensure_ascii=False))
    else:
        for v in voices:
            meta = " ".join(x for x in [v.get("language"), (v.get("gender") or "")[:1], v.get("age")] if x)
            print(f"{v.get('id') or v['source'] + '/' + v['voice']:28s} {meta:16s} {', '.join(v['references'])}"
                  + (f"  | {', '.join(v['tags'])}" if v["tags"] else ""))
            if args.long:
                if v.get("description"):
                    print(f"{'':28s} {v['description']}")
                if v.get("origin"):
                    print(f"{'':28s} origin: {v['origin']}")
    n = sum(len(v["references"]) for v in voices)
    print(f"{len(voices)} voices, {n} references in {root_dir()}", file=sys.stderr)


def resolve(name, emotion="neutral", source=None, voices=None, lang=None):
    """Path of a voice's reference. name is VOICE, SOURCE/VOICE or SOURCE/VOICE/LANG; case-insensitive.

    Without lang, only the voice folder itself (and flat files) answer, as before languages
    existed. With lang, an entry answers when its language has that primary subtag: the
    voice folder for its own language (en for an English card), or a <lang>/ subfolder.
    """
    parts = name.split("/")
    if len(parts) == 3:
        source, name, lang = source or parts[0], parts[1], lang or parts[2]
    elif len(parts) == 2 and not source:
        source, name = parts
    hits = [v for v in (voices if voices is not None else scan())
            if v["voice"].lower() == name.lower() and (not source or v["source"].lower() == source.lower())]
    if not hits:
        die(f"no voice {name!r} in the library{' under ' + source if source else ''}; run list", 4)
    if lang:
        in_lang = [v for v in hits if lang_key(v.get("lang") or v.get("language")) == lang_key(lang)]
        if not in_lang:
            have = sorted({lang_key(v.get("lang") or v.get("language")) or "unknown" for v in hits})
            die(f"{name} has no {lang} references (languages: {', '.join(have)}). Make them with their source "
                f"(inworld-tts --reference {name} --language {lang_key(lang)} for Inworld voices)", 5)
        hits = in_lang
    else:
        hits = [v for v in hits if not v.get("lang")]
        if not hits:
            die(f"{name} has references only in another language; pass --lang", 5)
    with_emotion = [v for v in hits if emotion in v["references"]]
    if not with_emotion:
        have = "; ".join(f"{v['source']}/{v['voice']}: {', '.join(v['references'])}" for v in hits)
        die(f"{name} has no {emotion} reference ({have}). Make one with its source "
            f"(inworld-tts --reference for Inworld voices) or pick another emotion", 5)
    # A carded voice wins over a flat legacy file of the same name; two of a kind is ambiguous.
    pool = [v for v in with_emotion if not v.get("flat")] or with_emotion
    if len(pool) > 1:
        die(f"{name} exists under {', '.join(v['source'] for v in pool)}; name it as SOURCE/{name}", 6)
    return pool[0]["references"][emotion]["path"]


def cmd_path(args):
    print(resolve(args.name, args.emotion, args.source, lang=args.lang))


def cmd_add(args):
    if not os.path.isfile(args.wav):
        die(f"no such file: {args.wav}")
    if not shutil.which("ffmpeg"):
        die("ffmpeg is needed to add a reference (it converts to mono 24 kHz WAV)")
    folder = os.path.join(root_dir(), args.source, args.voice)
    if args.lang and lang_key(args.lang) != lang_key(read_card(folder).get("language") or "en"):
        # Another language than the voice folder's own: its own subfolder and card.
        folder = os.path.join(folder, lang_key(args.lang))
        args.language = args.language or args.lang
    out = os.path.join(folder, f"{args.emotion}.wav")
    if os.path.exists(out) and not args.force:
        die(f"{out} exists; pass --force to replace it", 3)
    os.makedirs(folder, exist_ok=True)
    part = out + ".part.wav"
    trim = ["-t", str(args.trim)] if args.trim else []
    r = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", args.wav, *trim, "-ac", "1", "-ar", "24000", part],
                       capture_output=True, text=True)
    if r.returncode != 0:
        die(f"ffmpeg could not convert {args.wav}: {r.stderr.strip()}")
    os.replace(part, out)
    card = read_card(folder)
    card.update({"version": 1, "source": args.source, "voice": args.voice})
    for key in ("language", "gender", "age", "accent", "description", "origin", "license", "script"):
        val = getattr(args, key)
        if val:
            card[key] = val
    if args.tag:
        card["tags"] = sorted(set((card.get("tags") or []) + args.tag))
    seconds = wav_seconds(out)
    refs = card.setdefault("references", {})
    refs[args.emotion] = {"file": f"{args.emotion}.wav", "seconds": seconds,
                          "made": datetime.date.today().isoformat(), "from": os.path.basename(args.wav)}
    write_card(folder, card)
    print(out)
    if seconds is not None and seconds < 5:
        print(f"warning: {seconds}s; Chatterbox clones better from 8 to 12 s of clean speech", file=sys.stderr)
    if not card.get("origin"):
        print("note: no --origin given; say where the voice came from and whether it may be cloned", file=sys.stderr)


def main():
    p = argparse.ArgumentParser(prog="voice_library", description="List, resolve and import Chatterbox reference voices.")
    sub = p.add_subparsers(dest="cmd", required=True)

    ls = sub.add_parser("list", help="list voices, filtered")
    ls.add_argument("--source", help="inworld, recorded, ... (the folder under the library root)")
    ls.add_argument("--lang", help="language prefix: en, en-GB")
    ls.add_argument("--gender", choices=["male", "female", "neutral"])
    ls.add_argument("--tag", action="append", help="require a tag; repeat for several")
    ls.add_argument("--emotion", help="only voices that already have this emotion")
    ls.add_argument("--search", help="words that must all appear in name, tags, description or origin")
    ls.add_argument("--long", action="store_true", help="print descriptions and origins")
    ls.add_argument("--json", action="store_true")
    ls.set_defaults(fn=cmd_list)

    pa = sub.add_parser("path", help="print a reference's path")
    pa.add_argument("name", help="VOICE or SOURCE/VOICE")
    pa.add_argument("--emotion", default="neutral")
    pa.add_argument("--source")
    pa.add_argument("--lang", help="the references' language (ja, es); default the voice folder's own")
    pa.set_defaults(fn=cmd_path)

    ad = sub.add_parser("add", help="import a WAV or MP3 as a reference, with its card")
    ad.add_argument("wav", help="audio file of one speaker, clean, ideally 10 to 30 s")
    ad.add_argument("--source", required=True, help="where it came from: recorded, elevenlabs, qwen, ...")
    ad.add_argument("--voice", required=True, help="the voice's name within that source")
    ad.add_argument("--emotion", default="neutral")
    ad.add_argument("--trim", type=float, help="keep only the first N seconds")
    ad.add_argument("--lang", help="what the recording speaks, when not the voice's own language: kept in <voice>/<lang>/")
    for key in ("language", "gender", "age", "accent", "description", "origin", "license", "script"):
        ad.add_argument(f"--{key}")
    ad.add_argument("--tag", action="append")
    ad.add_argument("--force", action="store_true", help="replace an existing reference")
    ad.set_defaults(fn=cmd_add)

    args = p.parse_args()
    args.fn(args)


if __name__ == "__main__":
    main()
