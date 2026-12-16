"""Short lines: Chatterbox garbles a line of a few words said on its own.

Measured (2026-12-15, Inworld voices Ashley and Alaric, neutral and angry references, whisper
on each clip): said alone, one-word lines were heard right in 35 of 96 takes ("Wait." came
back as "Ifwit.", "Hey!" as "Good, good dough."), two-word lines in 42 of 72, three- and
four-word lines in 27 of 36, mostly with a stray syllable in front. Said at the end of a
carrier sentence, "There was only one thing left to say. Wait.", and cut at the pause before
the phrase, 173 of 176 came back clean, one to four words, commas included.

This module holds the parts that need no model: when to use a carrier, the carrier text, and
where to cut. chatterbox-run.py renders and calls these.
"""
import math
import re

CARRIER = "There was only one thing left to say."
SHORT_WORDS = 4  # lines of this many words or fewer get the carrier in "auto" mode
HOP = 240  # 10 ms frames at 24 kHz
SILENT_DB = -40.0  # a frame this far below the loudest frame counts as silent
MIN_GAP = 12  # frames (120 ms): a shorter dip is a stop consonant, not a pause
EDGE = 5  # frames kept on either side of the phrase, so its onset and release survive

_WORD = re.compile(r"[A-Za-z0-9']+")


def word_count(text):
    return len(_WORD.findall(text))


def use_carrier(text, mode="auto"):
    """Whether to render text inside the carrier. mode: auto, carrier or raw."""
    if mode == "carrier":
        return True
    if mode == "raw":
        return False
    return 0 < word_count(text) <= SHORT_WORDS


def carried(text):
    return f"{CARRIER} {text.strip()}"


def frame_db(samples, hop=HOP):
    """Level of each 10 ms frame in dB below the loudest frame. samples: a sequence of floats."""
    n = len(samples) // hop
    rms = []
    for i in range(n):
        chunk = samples[i * hop:(i + 1) * hop]
        rms.append(math.sqrt(sum(float(x) * float(x) for x in chunk) / hop + 1e-12))
    peak = max(rms) if rms else 1.0
    return [20 * math.log10(r / peak) for r in rms]


def speech_span(db, silent=SILENT_DB):
    """First and one-past-last frame above the silence level, or None for a silent clip."""
    on = [i for i, v in enumerate(db) if v >= silent]
    return (on[0], on[-1] + 1) if on else None


def gaps(db, silent=SILENT_DB, min_len=MIN_GAP):
    """Silent runs of at least min_len frames, as (start, end) frame pairs."""
    out, start = [], None
    for i, v in enumerate(list(db) + [0.0]):
        if v < silent and start is None:
            start = i
        elif v >= silent and start is not None:
            if i - start >= min_len:
                out.append((start, i))
            start = None
    return out


def cut_frames(db):
    """Frames (start, end) holding the phrase in a carrier render, or None when no pause is found.

    The cut is at the longest pause inside the speech: the full stop after the carrier is
    longer than a comma pause in "No, wait!" or a held beat in an angry "Not... again". Cutting
    where the text's length says the phrase should start failed both (53 of 64 on such lines;
    the longest pause got 61 of 64, the misses being one take with no pause and two where the
    render itself ran "Oh, Theo" together).
    """
    span = speech_span(db)
    if not span:
        return None
    a, b = span
    inner = [(s, e) for s, e in gaps(db) if a < s and e < b]
    if not inner:
        return None
    s, e = max(inner, key=lambda g: g[1] - g[0])
    return max(e - EDGE, 0), min(b + EDGE, len(db))
