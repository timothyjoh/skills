#!/usr/bin/env python3
"""Inworld TTS: synthesize speech, preview voices, and keep a local voice catalog.

Standard library only. The API key comes from the INWORLD_API_KEY environment
variable (the Base64 credentials from the Inworld Portal), never from a file.
"""

import argparse
import base64
import datetime
import hashlib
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


# ── Casting catalog ──────────────────────────────────────────────

# Locales in catalog order: every English locale first, then common languages. --lang
# replaces the list; a locale missing here is still listed under its code.
CATALOG_LOCALES = {
    "EN_US": "English (US)", "EN_GB": "English (UK)", "EN_AU": "English (Australia)",
    "EN_IE": "English (Ireland)", "EN_SCOTTISH": "English (Scotland)", "EN_IN": "English (India)",
    "EN_NG": "English (Nigeria)", "EN_SG": "English (Singapore)", "EN_PH": "English (Philippines)",
    "ES_ES": "Spanish (Spain)", "ES_MX": "Spanish (Mexico)", "ES_419": "Spanish (Latin America)",
    "ES_AR": "Spanish (Argentina)", "ES_CL": "Spanish (Chile)", "ES_CO": "Spanish (Colombia)",
    "ES_PR": "Spanish (Puerto Rico)", "ES_VE": "Spanish (Venezuela)",
    "IT_IT": "Italian", "JA_JP": "Japanese", "ZH_CN": "Chinese (Mandarin)", "KO_KR": "Korean",
    "PT_BR": "Portuguese (Brazil)", "PT_PT": "Portuguese (Portugal)", "FR_FR": "French",
    "DE_DE": "German", "NB_NO": "Norwegian (Bokmål)", "SV_SE": "Swedish", "RU_RU": "Russian",
}

# Casting notes that SKILL.md gives too (Key voices, Tim's shortlist); keep the two in step.
CATALOG_NOTES = {
    "Imogen": "Tim prefers not to use her; only when asked for by name.",
    "Olivia": "Default voice; stands in for Elizabeth (removed 2026).",
    "Zoe": "Stands in for Julia (removed 2026).",
}
CATALOG_SHORTLIST = ["Aoife", "Niamh", "Rebecca", "Sienna", "Yuki"]


def library_moods(voice, lib=None):
    """Moods a voice already has in the library: {"en": [...], "ja": [...]}."""
    base = os.path.join(lib or library_dir(), voice)
    found = {}
    if not os.path.isdir(base):
        return found
    for sub in [""] + sorted(os.listdir(base)):
        folder = os.path.join(base, sub)
        if sub and not (re.fullmatch(r"[a-z]{2,3}", sub) and os.path.isdir(folder)):
            continue
        moods = sorted(f[:-4] for f in os.listdir(folder) if f.endswith(".wav") and not f.endswith(".part.wav"))
        if moods:
            found[sub or "en"] = moods
    return found


def catalog_yaml(data, prefixes=None, lib=None):
    """The casting catalog as YAML text: voices grouped by locale, with the library's moods.

    prefixes: language prefixes such as ["EN", "JA"]; default every locale in CATALOG_LOCALES.
    Strings are written as JSON strings, which YAML reads as double-quoted scalars.
    """
    q = lambda x: json.dumps(x, ensure_ascii=False)
    by_locale = {}
    for v in data["voices"]:
        by_locale.setdefault(v["langCode"], []).append(v)
    if prefixes:
        norm = [p.upper().replace("-", "_") for p in prefixes]
        wanted = [c for c in list(CATALOG_LOCALES) + sorted(set(by_locale) - set(CATALOG_LOCALES))
                  if c in by_locale and any(c.startswith(p) for p in norm)]
    else:
        wanted = [c for c in CATALOG_LOCALES if c in by_locale]
    left_out = sorted((c, len(vs)) for c, vs in by_locale.items() if c not in wanted)
    total = sum(len(by_locale[c]) for c in wanted)
    lines = [
        "# Inworld TTS voices, for casting. Written by the inworld-tts skill (--catalog); do not edit by hand.",
        "# One entry per system voice: gender, age, tags (how it sounds), categories (Inworld's use cases),",
        "# description, and the moods already made as Chatterbox references in the voice library",
        "# (library.en: inworld/<Voice>/; library.ja: inworld/<Voice>/ja/, and so on).",
        "# Preview a voice free: inworld-tts.sh --preview <Voice> -o /tmp/<voice>.mp3",
        "# Make references: inworld-tts.sh --reference <Voice> --emotion neutral,happy [--language ja]",
        f"# Written {datetime.date.today().isoformat()}. Rewrite after --refresh-voices or new references.",
    ]
    if left_out:
        lines.append(f"# Left out (other languages): {', '.join(f'{c} ({n})' for c, n in left_out)}.")
    lines += ["", f"catalog_fetched: {q(data.get('fetchedAt', ''))}", f"voices_listed: {total}",
              f"shortlist: [{', '.join(CATALOG_SHORTLIST)}]  # voices Tim likes", "", "locales:"]
    for code in wanted:
        vs = sorted(by_locale[code], key=lambda v: v["voiceId"].lower())
        lines += [f"  {code.lower().replace('_', '-')}:", f"    name: {q(CATALOG_LOCALES.get(code, code))}",
                  f"    count: {len(vs)}", "    voices:"]
        for v in vs:
            lines += [f"      - id: {q(v['voiceId'])}", f"        gender: {q(v['gender'] or 'unknown')}",
                      f"        age: {q(v['ageGroup'] or 'unknown')}",
                      f"        tags: [{', '.join(q(t) for t in v['tags'])}]"]
            if v.get("categories"):
                lines.append(f"        categories: [{', '.join(q(c) for c in v['categories'])}]")
            lines.append(f"        description: {q(v['description'])}")
            if v["voiceId"] in CATALOG_SHORTLIST:
                lines.append("        shortlist: true")
            if v["voiceId"] in CATALOG_NOTES:
                lines.append(f"        note: {q(CATALOG_NOTES[v['voiceId']])}")
            moods = library_moods(v["voiceId"], lib)
            if moods:
                lines.append("        library:")
                lines += [f"          {lang}: [{', '.join(m)}]" for lang, m in moods.items()]
    return "\n".join(lines) + "\n", total, len(wanted)


def catalog_command(args):
    path = args.catalog or os.path.join(os.path.dirname(library_dir()), "inworld-voices.yaml")
    prefixes = [p.strip() for p in (args.lang or "").split(",") if p.strip()] or None
    text, total, locales = catalog_yaml(load_cache(), prefixes)
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path + ".tmp", "w", encoding="utf-8") as f:
        f.write(text)
    os.replace(path + ".tmp", path)
    print(path)
    print(f"{total} voices in {locales} locales (cache from {load_cache().get('fetchedAt', '?')})", file=sys.stderr)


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
    return out, chars


# ── Reference library (Inworld once, Chatterbox for production) ──
#
# A reference is a short WAV of one Inworld voice reading a fixed neutral script in
# one mood. Chatterbox clones the voice and copies the mood from it, so a whole story
# renders locally for free from a few cents of Inworld. References go into the shared
# voice library (the tts-voice skill catalogs it, alongside voices from other sources)
# under inworld/<Voice>/, are made the first time something asks for them, and are
# reused after that. Each voice folder holds a voice.json card in the library's format.

# A neutral script with questions, a list, numbers spoken as words and a thank-you, about
# ten seconds read aloud. Chatterbox listens to the first ten seconds or so of a reference.
REFERENCE_SCRIPT = (
    "Please bring the yellow folder, two pens, and your badge to the fourth floor. "
    "Did the train leave at a quarter past six, or seven? Thank you, I'll check the weather report.")

# The same script in other languages, so a voice's references in each language compare.
# References in another language live in <voice>/<lang>/ (the primary subtag: ja, es).
# To add a language, add its script here: about ten seconds read aloud, numbers as words.
REFERENCE_SCRIPTS = {
    "en": REFERENCE_SCRIPT,
    "ja": ("黄色いフォルダーと、ペンを二本、それから社員証を四階まで持ってきてください。"
           "電車は六時十五分に出ましたか、それとも七時でしたか？ありがとうございます、天気予報を確認しておきますね。"),
    "ru": ("Пожалуйста, принесите жёлтую папку, две ручки и ваш пропуск на четвёртый этаж. "
           "Поезд ушёл в четверть седьмого или в семь? Спасибо, я проверю прогноз погоды."),
}

# TTS-2 steering per emotion; neutral uses the stable delivery and no steering. Judged by
# ear after Chatterbox cloning (Dec 2026): excited, sad, happy, angry, afraid and whisper
# carry over; "[say warmly, with gentle affection]" sounded neutral, so warm is stronger.
STEERING = {
    "neutral": None,
    "warm": "[say with deep warmth and kindness, as if comforting a dear old friend]",
    "happy": "[say happily, smiling as you speak]",
    "excited": "[say excitedly, bursting with joy and energy]",
    "sad": "[say sadly, voice heavy with grief, close to tears]",
    "angry": "[say angrily, voice tight with fury]",
    "afraid": "[say fearfully, voice shaking]",
    "whisper": "[whisper]",
}

CARD = "voice.json"


def library_dir():
    """This source's folder in the shared voice library."""
    return os.path.join(os.path.expanduser(os.environ.get("VOICE_LIBRARY") or "~/.config/voice-kit"), "inworld")


def lang_key(tag):
    """The folder a language's references live in: its primary subtag, lower case. English is the voice folder."""
    return (tag or "en").replace("_", "-").split("-")[0].lower()


def catalog_card(voice, lang="en"):
    """Card fields for a voice from the shipped Inworld catalog, so the library can search them.

    language is what the references speak. A voice speaking a language other than its own
    (a Japanese voice reading the English script) keeps its own as native_language.
    """
    try:
        hit = next((v for v in load_cache()["voices"] if v["voiceId"] == voice), None)
    except SystemExit:
        hit = None
    if not hit:
        return {"language": lang} if lang != "en" else {}
    native = hit["langCode"].replace("_", "-").lower()
    language = native if lang_key(native) == lang else lang
    return {"language": language, "native_language": native if language != native else None,
            "gender": hit["gender"].lower() or None, "age": hit["ageGroup"].lower() or None,
            "tags": hit["tags"], "description": hit["description"]}


def voice_dir(lib, voice, script=None, language=None):
    """Where references for this voice, language and script live, and the script read there.

    English references sit in the voice folder, other languages in <voice>/<lang>/. A
    language folder reads its built-in script; for a language without one, the first
    --script asked for becomes that folder's script. Any other custom script gets its own
    script-<hash> subfolder, so it never replaces the shared references.
    """
    lang = lang_key(language)
    base = os.path.join(lib, voice) if lang == "en" else os.path.join(lib, voice, lang)
    home = REFERENCE_SCRIPTS.get(lang) or read_index(base).get("script")
    if script is None:
        if not home:
            die(f"no built-in reference script for {lang!r}; pass --script with about ten seconds of neutral "
                f"text in that language (it becomes {voice}/{lang}/'s script), or add one to REFERENCE_SCRIPTS")
        script = home
    if home and script != home:
        base = os.path.join(base, "script-" + hashlib.sha1(script.encode()).hexdigest()[:8])
    return base, script


def reference_request(emotion, script=REFERENCE_SCRIPT):
    """The text and delivery Inworld is asked for: the steering tag leads the script."""
    tag = STEERING[emotion]
    return (f"{tag} {script}" if tag else script), ("stable" if emotion == "neutral" else "balanced")


def is_current(entry, want):
    """Whether a reference already in the library can be reused for this request.

    entry: what references.json recorded when the file was made (None when the file was
    dropped into the folder by hand). want: the same keys for this request (model,
    steering, delivery). A stale reference is remade at Inworld and replaces the old file;
    stories that copied the old one keep their copy.
    """
    if entry is None:
        return True  # put there by hand: trust it
    return all(entry.get(k) == want[k] for k in ("model", "steering", "delivery"))


def wav_seconds(path):
    with wave.open(path, "rb") as w:
        return round(w.getnframes() / float(w.getframerate()), 1)


def read_index(folder):
    path = os.path.join(folder, CARD)
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def write_index(folder, index):
    tmp = os.path.join(folder, CARD + ".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(index, f, indent=2, ensure_ascii=False)
        f.write("\n")
    os.replace(tmp, os.path.join(folder, CARD))


def make_reference(text, voice, model, delivery, out, language=None):
    """Synthesize text with Inworld and save it as mono 24 kHz WAV (Chatterbox's rate)."""
    if not shutil.which("ffmpeg"):
        die("ffmpeg is needed to make references (mono 24 kHz WAV); install it and retry")
    with tempfile.TemporaryDirectory() as tmp:
        raw = os.path.join(tmp, "raw.wav")
        args = argparse.Namespace(format="wav", output=raw, speed=None, voice=voice, model=model,
                                  delivery=delivery if model.startswith("inworld-tts-2") else None,
                                  language=language, reasoning=False, reasoning_context=None)
        _, chars = synthesize(args, text)
        part = out + ".part.wav"
        r = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-ac", "1", "-ar", "24000", part],
                           capture_output=True, text=True)
        if r.returncode != 0:
            die(f"ffmpeg could not convert the reference for {out}: {r.stderr.strip()}")
        os.replace(part, out)
    return chars


def ensure_references(voice, emotions, model=DEFAULT_MODEL, script=None, language=None,
                      force=False, dry_run=False, lib=None, make=make_reference, emit=None):
    """Return one result per emotion, making only the references the library lacks.

    language picks the folder and the script (English when None). Library hits are
    reported (through emit) before anything is made, so a failure at Inworld, such as a
    missing key, still hands back every reference already on disk.
    """
    unknown = [e for e in emotions if e not in STEERING]
    if unknown:
        die(f"unknown emotion {', '.join(unknown)}; use one of {', '.join(STEERING)}")
    lang = lang_key(language)
    folder, script = voice_dir(lib or library_dir(), voice, script, language)
    card = read_index(folder)
    refs = card.get("references", {})
    emit = emit or (lambda r: None)
    results, to_make = {}, []
    for emotion in emotions:
        text, delivery = reference_request(emotion, script)
        want = {"model": model, "steering": STEERING[emotion], "delivery": delivery}
        path = os.path.join(folder, f"{emotion}.wav")
        have = os.path.exists(path)
        entry = refs.get(emotion)
        res = {"voice": voice, "language": lang, "emotion": emotion, "path": path, **want, "chars": u16(text)}
        if have and not force and is_current(entry, want):
            res.update(status="library", seconds=(entry or {}).get("seconds") or wav_seconds(path), chars=0)
        elif dry_run:
            res["status"] = "stale" if have and not force else "to-make"
        else:
            to_make.append((res, text, have))
            continue
        results[emotion] = res
        emit(res)
    for res, text, have in to_make:
        os.makedirs(folder, exist_ok=True)
        # English keeps auto-detect, as every reference made before languages existed did.
        billed = make(text, voice, model, res["delivery"], res["path"],
                      language=None if lang == "en" else (language or lang))
        seconds = wav_seconds(res["path"])
        refs[res["emotion"]] = {"file": f"{res['emotion']}.wav", "model": model, "steering": res["steering"],
                                "delivery": res["delivery"], "seconds": seconds, "chars": billed,
                                "made": datetime.date.today().isoformat()}
        # After every file, so an interrupted run keeps what it paid for.
        card = {**catalog_card(voice, lang), **{k: v for k, v in card.items() if k != "references"},
                "version": 1, "source": "inworld", "voice": voice, "script": script,
                "origin": "Inworld TTS system voice, synthesized by the inworld-tts skill", "references": refs}
        write_index(folder, {k: v for k, v in card.items() if v is not None})
        res.update(status="remade" if have else "made", seconds=seconds, chars=billed)
        if seconds < 5:
            print(f"warning: {res['path']} is {seconds}s; Chatterbox clones better from 8 to 12 s", file=sys.stderr)
        results[res["emotion"]] = res
        emit(res)
    return [results[e] for e in emotions]


def reference_command(args):
    emotions = [e.strip() for e in (args.emotion or "neutral").split(",") if e.strip()]
    notes = {"library": "in library", "made": "made", "remade": "remade (recipe changed)",
             "to-make": "not in library yet", "stale": "in library, recipe changed"}

    def emit(r):
        print(json.dumps(r, ensure_ascii=False) if args.json else r["path"], flush=True)
        where = r["voice"] if r["language"] == "en" else f"{r['voice']}/{r['language']}"
        print(f"{where}/{r['emotion']}: {notes[r['status']]}", file=sys.stderr)

    results = ensure_references(args.reference, emotions, args.model, args.script, args.language,
                                force=args.force, dry_run=args.dry_run, emit=emit)
    cost = sum(r["chars"] for r in results if r["status"] != "library")
    verb = "would bill about" if args.dry_run else "billed"
    print(f"{sum(r['status'] == 'library' for r in results)} from the library; {verb} {cost} characters "
          f"(about ${cost * 25 / 1e6:.4f} on TTS-2)", file=sys.stderr)


def main():
    p = argparse.ArgumentParser(
        prog="inworld-tts",
        description="Synthesize speech with Inworld TTS, preview voices, and search the voice catalog.")
    p.add_argument("text", nargs="?", help="text to speak (reads stdin when omitted)")
    p.add_argument("--voice", default=DEFAULT_VOICE, help=f"voice ID (default {DEFAULT_VOICE})")
    p.add_argument("--model", default=DEFAULT_MODEL, choices=MODELS, help=f"model (default {DEFAULT_MODEL})")
    p.add_argument("--delivery", choices=["stable", "balanced", "creative"], help="TTS-2 only; default balanced")
    p.add_argument("--speed", type=float, help="speaking rate 0.5 to 1.5 (default 1.0)")
    p.add_argument("--language", help="BCP-47 tag such as en-GB; default auto-detect. With --reference: the "
                   "references' language (built-in scripts: " + ", ".join(REFERENCE_SCRIPTS) + "), kept in <voice>/<lang>/")
    p.add_argument("--reasoning", action="store_true", help="TTS-2 writes its own steering instruction")
    p.add_argument("--reasoning-context", help="scene or character notes for --reasoning (600 chars max)")
    p.add_argument("--format", choices=["mp3", "wav"], default="mp3")
    p.add_argument("-o", "--output", help="output path (default: temp dir)")
    p.add_argument("--list-voices", action="store_true", help="list voices from the local cache")
    p.add_argument("--live", action="store_true", help="with --list-voices: ask the API, include workspace voices")
    p.add_argument("--lang", help="filter by language prefix: EN, EN_GB, ES_MX (with --catalog: comma-separated)")
    p.add_argument("--gender", choices=["male", "female", "neutral"])
    p.add_argument("--age", choices=["young", "middle_aged", "elderly"])
    p.add_argument("--tag", action="append", help="require a tag; repeat for several")
    p.add_argument("--category", action="append", choices=CATEGORIES,
                   help="require a use-case category; repeat for several")
    p.add_argument("--search", help="words that must all appear in ID, tags or description")
    p.add_argument("--long", action="store_true", help="with --list-voices: print descriptions")
    p.add_argument("--json", action="store_true", help="with --list-voices or --reference: print JSON")
    p.add_argument("--refresh-voices", action="store_true", help="rewrite the cache from the API")
    p.add_argument("--preview", metavar="VOICE", help="save Inworld's free preview clip of a voice")
    p.add_argument("--catalog", nargs="?", const="", metavar="PATH",
                   help="write the casting catalog YAML (default <voice library>/inworld-voices.yaml)")
    p.add_argument("--reference", metavar="VOICE",
                   help="print the library path of a Chatterbox reference for VOICE, making it first if missing")
    p.add_argument("--emotion", help="with --reference: comma-separated emotions (default neutral)")
    p.add_argument("--script", help="with --reference: a custom script (kept in its own subfolder; for a "
                   "--language without a built-in script, it becomes that language's script)")
    p.add_argument("--force", action="store_true", help="with --reference: remake even if the library has it")
    p.add_argument("--dry-run", action="store_true", help="with --reference: say what would be made, make nothing")
    args = p.parse_args()

    if args.speed is not None and not 0.5 <= args.speed <= 1.5:
        die("--speed must be between 0.5 and 1.5")
    if args.refresh_voices:
        return refresh_voices()
    if args.list_voices:
        return list_voices(args)
    if args.catalog is not None:
        return catalog_command(args)
    if args.reference:
        return reference_command(args)
    if args.preview:
        return preview(args.preview, args.model, args.output)
    text = args.text if args.text is not None else ("" if sys.stdin.isatty() else sys.stdin.read())
    if not text.strip():
        die("no text provided (pass it as an argument or on stdin)")
    out, _ = synthesize(args, text)
    print(out)


if __name__ == "__main__":
    main()
