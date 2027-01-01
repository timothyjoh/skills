#!/usr/bin/env python3
"""Check who speaks each line of a storytime script, before any audio is made.

    python3 review_script.py SCRIPT [--cast CAST] [--config CONFIG] [--recent 60] [--context 2]
                             [--out REPORT.md] [--json REPORT.json] [--quiet]

Turning prose into tagged lines goes wrong in a few known ways: a line goes to somebody who is not
in the scene, a "he said" is given to the wrong man, a short reply is cut out of somebody's speech.
This compares every spoken line with the text around it and reports the lines to look at:

  HIGH  OUT_OF_SCENE        nobody has named or heard the speaker for --recent lines
  HIGH  FIRST_SPEAK         the speaker's first line comes more than --recent lines into the story, or
                            that long before anybody names them (MED when they are only unnamed so far)
  HIGH  NAME_CLASH          the narration beside the line says somebody else is speaking
  MED   GENDER_CLASH        "he said" beside a woman's line, or "she said" beside a man's
  MED   SHORT_INTERJECTION  a short line splits an unfinished sentence of another speaker
  LOW   LONG_SAME_RUN       five or more lines in a row from one speaker
  LOW   QUOTE_UNPAIRED      a quotation mark with no partner

--cast is the cast file. A character with the narrator's voice is a first-person narrator, who is
rarely named, so OUT_OF_SCENE and FIRST_SPEAK do not apply to them.

--config is JSON, and both keys are optional:

  {"names":   {"WILL": [{"p": "\\\\bWill\\\\b", "f": ""}]},
   "genders": {"WILL": "m", "RITA": "f"}}

  names    regular expressions that find a character in the text ("f": "I" ignores case). Without
           them the tag is the name: MR_FOX is "mr fox" or "fox". Needed for a name that is also a word.
  genders  "m" or "f" for each tag. GENDER_CLASH checks only the characters listed here.

A flag is a question. When the script is right, say so in the line above, with the reason:

  # review-ok: the stranger is named in the next chapter
  [TOMAS] Is anybody there?

Exit status: 0 when every HIGH flag is fixed or accepted, 1 when one is left, 2 for a file that
cannot be read.
"""
import argparse
import json
import os
import re
import sys
from bisect import bisect_left, bisect_right
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from story_jobs import parse

NARRATOR = "NARRATOR"
SEVERITIES = ("HIGH", "MED", "LOW")

# Verbs that give a quote to somebody. Left out: reactions (laughed, sighed, nodded), which scripts
# often keep as narration of their own, and began and started ("began to walk").
SPOKE = re.compile(
    r"\b(?:said|says|say|asked|asks|replied|replies|answered|answers|muttered|murmured|whispered|squeaked|"
    r"exclaimed|retorted|protested|continued|added|conceded|agreed|shouted|yelled|snapped|remarked|commented|"
    r"responded|announced|spoke|stated|confirmed|admitted|quipped|joked|teased|called|ordered|commanded|demanded|"
    r"begged|pleaded|whined|complained|mumbled|corrected|observed|noted|questioned|interjected|interrupted|"
    r"stammered|offered|explained|informed|assured|countered|chimed|urged|warned|promised|insisted|uttered|voiced)\b",
    re.I)
# "the man behind Roddy spoke up": Roddy is a place here, not the speaker.
PLACE = re.compile(
    r"\b(?:behind|to|with|at|from|for|of|near|beside|past|through|into|onto|towards?|against|around|across|over|"
    r"under|between|among|plus|per|via|upon|inside|outside|beyond|without|except|like|unlike|including|minus|vs\.?)\s+$",
    re.I)
NOT_SPOKEN = re.compile(r"(?:n't|\bnever|\bnot|\bno|\bwould|\bcould|\bmight|\bshould|\bwill|\bcan|\b(?:about|going)\s+to)(?:\s+(?:have|ever|even))?\s*$", re.I)
SAID_FIRST = re.compile(rf"\W*{SPOKE.pattern}\s+(?:(?:the|old|young|poor|little)\s+)*$", re.I)
SUBJECT = {"m": re.compile(r"\bhe\b", re.I), "f": re.compile(r"\bshe\b", re.I)}


def name_patterns(tag, names):
    if tag in names:
        return [re.compile(e["p"], re.I if str(e.get("f", "")).upper() == "I" else 0) for e in names[tag]]
    words = tag.lower().replace("_", " ")
    last = words.split()[-1]
    found = [words] + ([last] if last != words and len(last) > 2 else [])
    return [re.compile(rf"\b{re.escape(w)}\b", re.I) for w in found]


def speaks(text, who):
    """True when `text` has the subject `who` (a pattern) followed in the same sentence by a verb of speech."""
    for m in who.finditer(text):
        if SAID_FIRST.match(text[:m.start()]):  # "said Rita"
            return True
        after = re.split(r"[.!?]", text[m.end():m.end() + 35])[0]
        verb = SPOKE.search(after)
        if verb and not PLACE.search(text[:m.start()]) and not NOT_SPOKEN.search(after[:verb.start()]) \
                and not re.match(r"\s*(?:nothing|no more|little)\b", text[m.end() + verb.end():], re.I):
            return True
    return False


def beside(lines, i):
    """The pieces of narration that say who speaks line i: the end of the one before, when it leads
    into the quote ("Rita said,"), and the start of the one after, unless that leads into the next quote."""
    if i and lines[i - 1].who == NARRATOR:
        text = lines[i - 1].said.rstrip().replace("\u2019", "'")
        if text.endswith((",", ":", "\u201c")):
            yield lines[i - 1].n, text[-60:]
    if i + 1 < len(lines) and lines[i + 1].who == NARRATOR:
        text = lines[i + 1].said.strip().replace("\u2019", "'")
        tail = lines[i].said.rstrip("\"' \u201d\u2019")
        # After a finished sentence the narration mostly starts something new: "Roddy said." alone still counts.
        bare = len(text.split()) <= 4
        if tail.endswith(",") or not (text.endswith((",", ":")) or tail.endswith(".") and not bare):
            yield lines[i + 1].n, text[:80]


def review(lines, cast=None, names=None, genders=None, recent=60):
    """The flags, worst first: {line, tag, mood, text, kind, severity, detail, suggest, accepted}."""
    cast, names, genders = ({tag.upper(): x for tag, x in (d or {}).items()} for d in (cast, names, genders))
    speakers = {x.who for x in lines}
    tags = sorted((speakers | {*cast, *names, *genders}) - {NARRATOR})  # also who should speak and never does
    patterns = {t: name_patterns(t, names) for t in tags}
    named = {t: [x.n for x in lines if any(p.search(x.said) for p in patterns[t])] for t in tags}
    active = {t: sorted({*named[t], *(x.n for x in lines if x.who == t)}) for t in tags}
    first = {t: next(x.n for x in lines if x.who == t) for t in speakers}
    storyteller = {t for t in tags if NARRATOR in cast and cast.get(t) == cast[NARRATOR]}
    flags = []

    def flag(line, kind, severity, detail, suggest=()):
        flags.append({"line": line.n, "tag": line.who, "mood": line.emotion, "text": line.said, "kind": kind,
                      "severity": severity, "detail": detail, "suggest": list(suggest), "accepted": line.ok})

    def near(tag, n):
        return bisect_left(active[tag], n - recent) < bisect_right(active[tag], n + 2)

    for i, x in enumerate(lines):
        if x.who == NARRATOR:
            continue
        seen = active[x.who]
        before, after = bisect_left(seen, x.n), bisect_right(named[x.who], x.n)
        # The name often comes a line or two after the quote. Only a name counts here: a second wrong
        # line right after the first must not vouch for it.
        soon = after < len(named[x.who]) and named[x.who][after] <= x.n + 2
        here = [t for t in tags if t != x.who and near(t, x.n)]
        if x.who in storyteller or soon:
            pass
        elif before:
            gone = x.n - seen[before - 1]
            if gone > recent:
                flag(x, "OUT_OF_SCENE", "HIGH", f"{x.who} was last named or heard at line {seen[before - 1]}, {gone} lines ago", here)
        elif x.n == first[x.who]:
            later = next((n for n in named[x.who] if n > x.n), None)
            # named by their own line: they said who they are
            if x.n not in named[x.who]:
                bad = x.n > recent or (later is not None and later - x.n > recent)
                flag(x, "FIRST_SPEAK", "HIGH" if bad else "MED",
                     f"{x.who} speaks here first and " + (f"is first named at line {later}" if later else "is never named"), here)

        others, place = set(), None
        for n, text in beside(lines, i):
            for t in tags:
                if any(speaks(text, p) for p in patterns[t]):
                    others.add(t)
                    place = n
        if x.who in others:  # "Rita said. Roddy agreed": the first is enough
            others.clear()
        if len(others) == 1:
            flag(x, "NAME_CLASH", "HIGH", f"the narration at line {place} says {min(others)} is speaking", others)

        sex = genders.get(x.who)
        if sex in SUBJECT:
            other = "f" if sex == "m" else "m"
            same = [p for t in tags if genders.get(t) == sex for p in patterns[t]]
            for n, text in beside(lines, i):
                # A name of the speaker's own sex beside it may be the one who speaks.
                if speaks(text, SUBJECT[other]) and not any(p.search(text) for p in same):
                    flag(x, "GENDER_CLASH", "MED", f"the narration at line {n} says {'he' if other == 'm' else 'she'} is speaking",
                         [t for t in here if genders.get(t) == other])
                    break

        if len(x.said) < 24 and 0 < i < len(lines) - 1:
            a, b = lines[i - 1].who, lines[i + 1].who
            if a == b and a not in (NARRATOR, x.who) and not re.search(r"[.!?]\W*$", lines[i - 1].said):
                flag(x, "SHORT_INTERJECTION", "MED", f"{a} speaks on both sides of this short line", [a])
        if x.said.count("\u201c") != x.said.count("\u201d") or x.said.count('"') % 2:
            flag(x, "QUOTE_UNPAIRED", "LOW", "a quotation mark has no partner")

    start = 0
    for i in range(1, len(lines) + 1):
        if i == len(lines) or lines[i].who != lines[start].who:
            if lines[start].who != NARRATOR and i - start >= 5:
                flag(lines[start], "LONG_SAME_RUN", "LOW", f"{i - start} lines in a row from {lines[start].who}, to line {lines[i - 1].n}")
            start = i
    return sorted(flags, key=lambda f: (SEVERITIES.index(f["severity"]), f["line"]))


def summary(flags):
    left = Counter(f["severity"] for f in flags if not f["accepted"])
    ok = sum(bool(f["accepted"]) for f in flags)
    return ", ".join(f"{left[s]} {s}" for s in SEVERITIES) + (f", {ok} accepted" if ok else "")


def report(title, lines, flags, context):
    at = {x.n: i for i, x in enumerate(lines)}
    tag = lambda who, mood: f"[{who}:{mood}]" if mood else f"[{who}]"
    out = [f"# Script review: {title}", "", f"{len(lines)} lines, {sum(x.who != NARRATOR for x in lines)} spoken: {summary(flags)}", ""]
    groups = [(s, [f for f in flags if f["severity"] == s and not f["accepted"]]) for s in SEVERITIES]
    for name, group in [*groups, ("Accepted", [f for f in flags if f["accepted"]])]:
        if group:
            out += [f"## {name} ({len(group)})", ""]
        for f in group:
            out += [f"### Line {f['line']} {tag(f['tag'], f['mood'])}: {f['kind']}", "", f"> {f['text'][:160]}", "", f"- {f['detail']}"]
            if f["suggest"]:
                out.append(f"- could be: {', '.join(f['suggest'])}")
            if f["accepted"]:
                out.append(f"- accepted: {f['accepted']}")
            i = at[f["line"]]
            out += [f"- line {x.n} {tag(x.who, x.emotion)} {x.said[:90]}" for x in lines[max(0, i - context):i + context + 1] if x.n != f["line"]]
            out.append("")
    return "\n".join(out)


def load(path):
    if not path:
        return {}
    with open(path, encoding="utf-8-sig") as f:
        data = json.load(f)
    if not isinstance(data, dict):
        raise ValueError("not a JSON object")
    return data


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("script")
    ap.add_argument("--cast")
    ap.add_argument("--config")
    ap.add_argument("--recent", type=int, default=60, help="lines after which a silent, unnamed character has left the scene")
    ap.add_argument("--context", type=int, default=2, help="lines shown around each flag")
    ap.add_argument("--out", help="default SCRIPT.review.md")
    ap.add_argument("--json", dest="data", help="default SCRIPT.review.json")
    ap.add_argument("--quiet", action="store_true", help="print the counts only, not the HIGH flags")
    a = ap.parse_args(argv)
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")
    path = a.script
    try:
        with open(path, encoding="utf-8-sig") as f:
            lines = parse(f.read())
        path = a.cast
        cast = load(path)
        path = a.config
        config = load(path)
        flags = review(lines, cast, config.get("names"), config.get("genders"), a.recent)
    except (OSError, ValueError, TypeError, KeyError, AttributeError, re.error) as e:
        print(f"Error: {path}: {e}", file=sys.stderr)
        return 2

    out, data = a.out or f"{a.script}.review.md", a.data or f"{a.script}.review.json"
    with open(data, "w", encoding="utf-8", newline="\n") as f:
        json.dump({"script": os.path.basename(a.script), "lines": len(lines), "spoken": sum(x.who != NARRATOR for x in lines), "flags": flags},
                  f, ensure_ascii=False, indent=1)
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write(report(os.path.basename(a.script), lines, flags, a.context))
    left = [f for f in flags if f["severity"] == "HIGH" and not f["accepted"]]
    if not a.quiet:
        for f in left:
            print(f"line {f['line']} [{f['tag']}] {f['kind']}: {f['detail']}")
    print(f"{summary(flags)}. Report: {out}")
    return 1 if left else 0


if __name__ == "__main__":
    sys.exit(main())
