#!/usr/bin/env python3
"""Inworld TTS: synthesize speech, preview voices, and keep a local voice catalog.

Standard library only. The API key comes from the INWORLD_API_KEY environment
variable (the Base64 credentials from the Inworld Portal), never from a file.
"""

import argparse
import base64
import datetime
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import wave

API = "https://api.inworld.ai"
SKILL_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(SKILL_DIR, "references", "inworld-voices.json")

DEFAULT_VOICE = "Olivia"
DEFAULT_MODEL = "inworld-tts-2"
MODELS = ["inworld-tts-2", "inworld-tts-2-flash", "inworld-tts-1.5-max", "inworld-tts-1.5-mini"]
# Inworld's fixed use-case enum for voices (structured field, not a tag).
CATEGORIES = ["companions", "developer_assistants", "education_training",
              "enterprise", "healthcare", "interactive_media"]
# The REST endpoint takes 2,000 UTF-16 code units. Leave room for a carried tag.
CHUNK_LIMIT = 1800

# Roots of the sounds Inworld treats as non-verbals. Any other [tag] is a steering
# instruction that stays in force until the next tag or [reset].
NONVERBAL_ROOTS = (
    "breath", "sigh", "gasp", "pant", "huff", "grunt", "groan", "moan",
    "laugh", "chuckl", "giggl", "cackl", "snort", "scoff",
    "cry", "cries", "sob", "wail", "whimper", "whin", "sniff", "shriek", "squeal", "howl",
    "throat", "cough", "sneez", "hiccup", "yawn", "burp", "snor", "chok", "gag",
    "swallow", "gulp", "spit", "click", "mouth", "smack", "kiss", "shush", "raspberr",
    "whistl", "bleh", "chew", "slurp", "babbl", "beatbox", "growl",
)
TAG_RE = re.compile(r"\[([^\[\]]+)\]")


def die(msg, code=1):
    print(f"Error: {msg}", file=sys.stderr)
    sys.exit(code)


def api_key():
    key = os.environ.get("INWORLD_API_KEY", "").strip()
    if not key:
        die("INWORLD_API_KEY is not set. Create a key on the API Keys page of the "
            "Inworld Portal (https://platform.inworld.ai/) and export its Base64 "
            "credentials as INWORLD_API_KEY.")
    return key


def request(method, path, body=None, query=None):
    url = API + path
    if query:
        url += "?" + urllib.parse.urlencode(query)
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={
        "Authorization": "Basic " + api_key(),
        "Content-Type": "application/json",
    })
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=180) as resp:
                return json.load(resp)
        except urllib.error.HTTPError as e:
            raw = e.read().decode("utf-8", "replace")
            try:
                msg = json.loads(raw).get("message", raw)
            except ValueError:
                msg = raw
            if e.code in (429, 500, 502, 503, 504) and attempt < 2:
                time.sleep(2 ** attempt)
                continue
            if e.code == 401:
                die(f"Inworld rejected INWORLD_API_KEY (401): {msg}")
            die(f"Inworld API {e.code} on {path}: {msg}")
        except urllib.error.URLError as e:
            if attempt < 2:
                time.sleep(2 ** attempt)
                continue
            die(f"cannot reach {API}: {e.reason}")


# ── Voice catalog ────────────────────────────────────────────────

def fetch_voices():
    voices, token = [], ""
    while True:
        query = {"pageSize": 2000}
        if token:
            query["pageToken"] = token
        page = request("GET", "/voices/v1/voices", query=query)
        voices.extend(page.get("voices", []))
        token = page.get("nextPageToken") or ""
        if not token:
            return voices


def slim(v):
    return {
        "voiceId": v.get("voiceId", ""),
        "displayName": v.get("displayName", ""),
        "langCode": v.get("langCode", ""),
        "gender": v.get("gender", ""),
        "ageGroup": v.get("ageGroup", ""),
        "tags": v.get("tags", []),
        "categories": v.get("categories", []),
        "description": v.get("description", ""),
        "source": v.get("source", ""),
    }


def refresh_voices():
    live = [slim(v) for v in fetch_voices()]
    # The cache ships in a public repo: keep Inworld's system voices only, never a
    # workspace's own cloned or designed voices.
    system = sorted((v for v in live if v["source"] == "SYSTEM"),
                    key=lambda v: (v["langCode"], v["voiceId"]))
    old = set()
    if os.path.exists(CACHE):
        try:
            with open(CACHE, encoding="utf-8") as f:
                prior = json.load(f)
            # The pre-2.0 cache was a bare list of {name, description}.
            rows = prior if isinstance(prior, list) else prior.get("voices", [])
            old = {v.get("voiceId") or v.get("name") for v in rows}
        except (ValueError, AttributeError):
            pass
    new = {v["voiceId"] for v in system}
    header = {
        "fetchedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": "GET https://api.inworld.ai/voices/v1/voices (source SYSTEM only)",
        "count": len(system),
    }
    lines = [json.dumps(v, ensure_ascii=False) for v in system]
    body = json.dumps(header, indent=2)[:-2] + ',\n  "voices": [\n    ' + ",\n    ".join(lines) + "\n  ]\n}\n"
    with open(CACHE, "w", encoding="utf-8") as f:
        f.write(body)
    workspace = len(live) - len(system)
    print(f"Saved {len(system)} system voices to {CACHE}")
    if old:
        added, gone = sorted(new - old), sorted(old - new)
        print(f"Added {len(added)}: {', '.join(added) if added else '-'}")
        print(f"Removed {len(gone)}: {', '.join(gone) if gone else '-'}")
    if workspace:
        print(f"Skipped {workspace} workspace voices (not cached; see --list-voices --live)")


def load_cache():
    if not os.path.exists(CACHE):
        die(f"no voice cache at {CACHE}; run with --refresh-voices")
    with open(CACHE, encoding="utf-8") as f:
        data = json.load(f)
    if isinstance(data, list):
        die(f"{CACHE} is in the old format; run with --refresh-voices")
    return data


def list_voices(args):
    if args.live:
        voices, when = [slim(v) for v in fetch_voices()], "live"
    else:
        data = load_cache()
        voices, when = data["voices"], f"cache from {data.get('fetchedAt', '?')}"

    def keep(v):
        if args.lang and not v["langCode"].upper().replace("-", "_").startswith(args.lang.upper().replace("-", "_")):
            return False
        if args.gender and v["gender"] != args.gender:
            return False
        if args.age and v["ageGroup"] != args.age:
            return False
        tags = [t.lower() for t in v["tags"]]
        if any(t.lower() not in tags for t in args.tag or []):
            return False
        if any(c not in v["categories"] for c in args.category or []):
            return False
        if args.search:
            hay = " ".join([v["voiceId"], v["description"], " ".join(v["tags"]), " ".join(v["categories"])]).lower()
            if not all(w in hay for w in args.search.lower().split()):
                return False
        return True

    hits = [v for v in voices if keep(v)]
    if args.json:
        print(json.dumps(hits, indent=1, ensure_ascii=False))
        return
    for v in hits:
        meta = f"{v['langCode']:6s} {v['gender'][:1] or '?'} {v['ageGroup'] or '?':11s}"
        print(f"{v['voiceId']:18s} {meta} | {', '.join(v['tags'])}")
        if args.long:
            print(f"{'':18s} {v['description']}")
            print(f"{'':18s} use: {', '.join(v['categories']) or '-'}")
    print(f"{len(hits)} of {len(voices)} voices ({when})", file=sys.stderr)


def preview(voice, model, out):
    data = request("GET", "/tts/v1/voice:preview", query={"voice_id": voice, "model_id": model})
    out = out or os.path.join(tempfile.gettempdir(), f"inworld-preview-{voice}.mp3")
    with open(out, "wb") as f:
        f.write(base64.b64decode(data["audioContent"]))
    print(out)


# ── Synthesis ────────────────────────────────────────────────────

def u16(s):
    return len(s.encode("utf-16-le")) // 2


def is_nonverbal(tag):
    words = re.sub(r"[^a-z]+", " ", tag.lower()).split()
    return 0 < len(words) <= 2 and any(w.startswith(r) for w in words for r in NONVERBAL_ROOTS)


def split_text(text, limit=CHUNK_LIMIT):
    """Pack paragraphs, then sentences, then words into chunks under the limit."""
    pieces = []
    for para in re.split(r"\n\s*\n", text.strip()):
        para = " ".join(para.split())
        if not para:
            continue
        if u16(para) <= limit:
            pieces.append((para, True))
            continue
        for sent in re.split(r"(?<=[.!?…])\s+", para):
            if u16(sent) <= limit:
                pieces.append((sent, False))
                continue
            buf = ""
            for word in sent.split(" "):
                if buf and u16(buf) + 1 + u16(word) > limit:
                    pieces.append((buf, False))
                    buf = word
                else:
                    buf = f"{buf} {word}" if buf else word
            if buf:
                pieces.append((buf, False))
        pieces[-1] = (pieces[-1][0], True)

    chunks, buf = [], ""
    for piece, para_end in pieces:
        if buf and u16(buf) + 2 + u16(piece) > limit:
            chunks.append(buf)
            buf = piece
        else:
            buf = f"{buf} {piece}" if buf else piece
        if para_end:
            buf += "\n\n"
    if buf.strip():
        chunks.append(buf)
    return [c.strip() for c in chunks]


def carry_steering(chunks):
    """Repeat the instruction in force at the end of a chunk at the start of the next."""
    out, active = [], None
    for chunk in chunks:
        first = TAG_RE.match(chunk)
        if active and not (first and not is_nonverbal(first.group(1))):
            chunk = f"[{active}] {chunk}"
        out.append(chunk)
        for tag in TAG_RE.findall(chunk):
            if tag.strip().lower() == "reset":
                active = None
            elif not is_nonverbal(tag):
                active = tag
    return out


def join_audio(parts, fmt, out):
    if len(parts) == 1:
        with open(out, "wb") as f:
            f.write(parts[0])
        return
    if fmt == "wav":
        with tempfile.TemporaryDirectory() as tmp:
            params, frames = None, []
            for i, p in enumerate(parts):
                path = os.path.join(tmp, f"{i}.wav")
                with open(path, "wb") as f:
                    f.write(p)
                with wave.open(path, "rb") as w:
                    params = params or w.getparams()
                    frames.append(w.readframes(w.getnframes()))
            with wave.open(out, "wb") as w:
                w.setparams(params)
                for fr in frames:
                    w.writeframes(fr)
        return
    if shutil.which("ffmpeg"):
        with tempfile.TemporaryDirectory() as tmp:
            listing = os.path.join(tmp, "list.txt")
            with open(listing, "w") as lf:
                for i, p in enumerate(parts):
                    path = os.path.join(tmp, f"{i}.mp3")
                    with open(path, "wb") as f:
                        f.write(p)
                    lf.write(f"file '{path}'\n")
            r = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0",
                                "-i", listing, "-c", "copy", out], capture_output=True, text=True)
            if r.returncode == 0:
                return
            print(f"Warning: ffmpeg concat failed ({r.stderr.strip()}); joining bytes", file=sys.stderr)
    with open(out, "wb") as f:
        for p in parts:
            f.write(p)


def synthesize(args, text):
    chunks = carry_steering(split_text(text))
    if not chunks:
        die("no text provided")
    fmt = args.format
    out = args.output or os.path.join(tempfile.gettempdir(), f"inworld-{int(time.time() * 1000)}.{fmt}")
    audio_config = {"audioEncoding": "WAV" if fmt == "wav" else "MP3"}
    if args.speed is not None:
        audio_config["speakingRate"] = args.speed
    parts, chars, prev = [], 0, None
    for i, chunk in enumerate(chunks, 1):
        body = {"text": chunk, "voiceId": args.voice, "modelId": args.model, "audioConfig": audio_config}
        if args.delivery:
            body["deliveryMode"] = args.delivery.upper()
        if args.language:
            body["language"] = args.language
        ctx = {}
        if prev:
            ctx["previousRequests"] = [{"text": prev}]
        if args.reasoning:
            ctx["reasoning"] = "REASONING_ON"
            if args.reasoning_context:
                ctx["reasoningContext"] = args.reasoning_context
        if ctx:
            body["synthesisContext"] = ctx
        if len(chunks) > 1:
            print(f"chunk {i}/{len(chunks)} ({u16(chunk)} chars)", file=sys.stderr)
        data = request("POST", "/tts/v1/voice", body)
        if "audioContent" not in data:
            die(f"no audioContent in response for chunk {i}")
        parts.append(base64.b64decode(data["audioContent"]))
        chars += data.get("usage", {}).get("processedCharactersCount", 0)
        if data.get("reasoningInstruction"):
            print(f"reasoning: [{data['reasoningInstruction']}]", file=sys.stderr)
        prev = chunk
    join_audio(parts, fmt, out)
    if not os.path.getsize(out):
        die(f"wrote an empty file at {out}")
    print(f"{chars} characters billed on {args.model}", file=sys.stderr)
    print(out)


def main():
    p = argparse.ArgumentParser(
        prog="inworld-tts",
        description="Synthesize speech with Inworld TTS, preview voices, and search the voice catalog.")
    p.add_argument("text", nargs="?", help="text to speak (reads stdin when omitted)")
    p.add_argument("--voice", default=DEFAULT_VOICE, help=f"voice ID (default {DEFAULT_VOICE})")
    p.add_argument("--model", default=DEFAULT_MODEL, choices=MODELS, help=f"model (default {DEFAULT_MODEL})")
    p.add_argument("--delivery", choices=["stable", "balanced", "creative"], help="TTS-2 only; default balanced")
    p.add_argument("--speed", type=float, help="speaking rate 0.5 to 1.5 (default 1.0)")
    p.add_argument("--language", help="BCP-47 tag such as en-GB; default auto-detect")
    p.add_argument("--reasoning", action="store_true", help="TTS-2 writes its own steering instruction")
    p.add_argument("--reasoning-context", help="scene or character notes for --reasoning (600 chars max)")
    p.add_argument("--format", choices=["mp3", "wav"], default="mp3")
    p.add_argument("-o", "--output", help="output path (default: temp dir)")
    p.add_argument("--list-voices", action="store_true", help="list voices from the local cache")
    p.add_argument("--live", action="store_true", help="with --list-voices: ask the API, include workspace voices")
    p.add_argument("--lang", help="filter by language prefix: EN, EN_GB, ES_MX")
    p.add_argument("--gender", choices=["male", "female", "neutral"])
    p.add_argument("--age", choices=["young", "middle_aged", "elderly"])
    p.add_argument("--tag", action="append", help="require a tag; repeat for several")
    p.add_argument("--category", action="append", choices=CATEGORIES,
                   help="require a use-case category; repeat for several")
    p.add_argument("--search", help="words that must all appear in ID, tags or description")
    p.add_argument("--long", action="store_true", help="with --list-voices: print descriptions")
    p.add_argument("--json", action="store_true", help="with --list-voices: print JSON")
    p.add_argument("--refresh-voices", action="store_true", help="rewrite the cache from the API")
    p.add_argument("--preview", metavar="VOICE", help="save Inworld's free preview clip of a voice")
    args = p.parse_args()

    if args.speed is not None and not 0.5 <= args.speed <= 1.5:
        die("--speed must be between 0.5 and 1.5")
    if args.refresh_voices:
        return refresh_voices()
    if args.list_voices:
        return list_voices(args)
    if args.preview:
        return preview(args.preview, args.model, args.output)
    text = args.text if args.text is not None else ("" if sys.stdin.isatty() else sys.stdin.read())
    if not text.strip():
        die("no text provided (pass it as an argument or on stdin)")
    synthesize(args, text)


if __name__ == "__main__":
    main()
