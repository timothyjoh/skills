"""Extract a PDF's body text as plain paragraphs for screenplay's source.md.

Drops running heads, page numbers and watermarks (short lines repeated on many pages), repairs
ligatures that extraction splits ("fi rst" -> "first"), joins hyphenated line breaks, and writes one
paragraph per block with a blank line between.

Run it through uv so PyMuPDF is fetched into uv's cache, not installed anywhere:
    uv run --with pymupdf==2.1 python pdf-to-text.py book.pdf -o source.md [--pages 5-40] [--keep-repeats]
"""
import argparse
import collections
import re
import sys

# Fonts that draw fi/fl as one glyph often come out as "fi rst" or "Pacifi c". Rejoin at a word start
# (no English word is just "fi" or "fl") and inside a word after letters (not "ff": "off the" is real).
LIGATURE = re.compile(r"\b(f[fil]|ff[il])\s(?=[a-z])")
LIGATURE_MID = re.compile(r"(?<=[A-Za-z])(f[il]|ff[il])\s(?=[a-z])")
SPACED_HYPHEN = re.compile(r"(?<=[A-Za-z])- (?=[a-z])")
LIGATURE_CHARS = {"\ufb00": "ff", "\ufb01": "fi", "\ufb02": "fl", "\ufb03": "ffi", "\ufb04": "ffl"}
# "ff" splits are harder: "off the" is real, "diff erent" and "fluff y" are not. Join when the right
# piece is a word ending, or when the joined word is in the system word list (if there is one).
FF_SPLIT = re.compile(r"\b([A-Za-z]*ff) ([a-z]+)\b")
FF_ENDINGS = {"y", "ed", "er", "ers", "ered", "ering", "ing", "ings", "ect", "ects", "ected", "ective", "ectively",
              "erent", "erently", "erence", "erences", "ice", "ices", "icial", "icially", "icer", "icers", "ort",
              "orts", "orted", "ix", "ixed", "en", "ened", "ly", "le", "les", "led", "ling", "ure", "use", "used"}
SPACES = re.compile(r"[ \t\u00a0]+")


def page_range(spec, count):
    if not spec:
        return range(count)
    a, _, b = spec.partition("-")
    start = max(int(a) - 1, 0)
    end = min(int(b) if b else int(a), count)
    return range(start, end)


def load_words(path="/usr/share/dict/words"):
    try:
        with open(path, encoding="utf-8", errors="ignore") as f:
            return {w.strip().lower() for w in f if w.strip()}
    except OSError:
        return set()


WORDS = None


def join_ff(t, words=None):
    global WORDS
    if words is None:
        if WORDS is None:
            WORDS = load_words()
        words = WORDS

    def fix(m):
        left, right = m.group(1), m.group(2)
        if right in FF_ENDINGS or (left + right).lower() in words:
            return left + right
        return m.group(0)
    return FF_SPLIT.sub(fix, t)


def fix_ligatures(t):
    t = re.sub("([\ufb01-\ufb04])\\s+(?=[a-z])", r"\1", t)  # not ff: "off the" ends a word
    for k, v in LIGATURE_CHARS.items():
        t = t.replace(k, v)
    t = LIGATURE.sub(r"\1", t)
    return join_ff(LIGATURE_MID.sub(r"\1", t))


def lines_of(page):
    """Text lines in reading order as (x0, y0, y1, text)."""
    out = []
    for b in page.get_text("dict", sort=True)["blocks"]:
        if b.get("type") != 0:
            continue
        for ln in b["lines"]:
            text = SPACES.sub(" ", "".join(sp["text"] for sp in ln["spans"])).strip()
            if text:
                x0, y0, x1, y1 = ln["bbox"]
                out.append((x0, y0, y1, text))
    return out


def paragraphs(lines, drop):
    """Group a page's lines into paragraphs: a new paragraph starts at a first-line indent or a large gap."""
    lines = [l for l in lines if l[3] not in drop and not re.fullmatch(r"\d{1,4}", l[3])]
    if not lines:
        return []
    margin = collections.Counter(round(l[0]) for l in lines).most_common(1)[0][0]
    heights = sorted(l[2] - l[1] for l in lines)
    h = heights[len(heights) // 2] or 10
    paras, cur, prev = [], [], None
    for x0, y0, y1, text in lines:
        indent = x0 > margin + h * 0.6
        gap = prev is not None and y0 - prev > h * 0.9
        if cur and (indent or gap):
            paras.append(cur)
            cur = []
        cur.append(text)
        prev = y1
    if cur:
        paras.append(cur)
    return paras


def join(lines):
    text = ""
    for line in lines:
        if text.endswith("-") and line[:1].islower():
            text = text[:-1].rstrip() + line if text.endswith(" -") else text[:-1] + line
        elif text:
            text += " " + line
        else:
            text = line
    return text


def main():
    try:
        import pymupdf
    except ImportError:
        sys.exit("error: PyMuPDF is missing; run this script with: uv run --with pymupdf==2.1 python pdf-to-text.py ...")
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("pdf")
    ap.add_argument("-o", "--out", required=True)
    ap.add_argument("--pages", help="1-based page range, e.g. 5-40")
    ap.add_argument("--keep-repeats", action="store_true", help="keep lines repeated across pages")
    ap.add_argument("--min-repeat", type=float, default=0.2, help="share of pages a short line must appear on to count as a running head (default 0.2)")
    a = ap.parse_args()

    doc = pymupdf.open(a.pdf)
    pages = [lines_of(doc[i]) for i in page_range(a.pages, doc.page_count)]

    seen = collections.Counter()
    for lines in pages:
        seen.update({l[3] for l in lines if len(l[3]) <= 60})
    threshold = max(3, a.min_repeat * len(pages))
    repeats = set() if a.keep_repeats else {t for t, n in seen.items() if n >= threshold}

    paras = []
    for lines in pages:
        for group in paragraphs(lines, repeats):
            text = join(group)
            for r in repeats:  # a watermark set inside a paragraph, sometimes mid-word
                text = re.sub(r"\s*" + re.escape(r) + r"\s*", " ", text)
            text = SPACED_HYPHEN.sub("-", SPACES.sub(" ", fix_ligatures(text))).strip()
            if text:
                paras.append(text)
    # a paragraph cut by a page break continues on the next page in lower case
    merged = []
    for p in paras:
        if merged and (p[:1].islower() or merged[-1].endswith("-")) and not re.search(r"[.!?\"\u201d\u2019:)]$", merged[-1]):
            merged[-1] = merged[-1][:-1] + p if merged[-1].endswith("-") else merged[-1] + " " + p
        else:
            merged.append(p)
    paras = merged

    with open(a.out, "w", encoding="utf-8") as f:
        f.write("\n\n".join(paras) + "\n")
    words = sum(len(p.split()) for p in paras)
    print(f"{a.out}: {len(pages)} pages, {len(paras)} paragraphs, {words} words", file=sys.stderr)
    if repeats:
        print("dropped as running heads or watermarks: " + "; ".join(sorted(repeats)), file=sys.stderr)


if __name__ == "__main__":
    main()
