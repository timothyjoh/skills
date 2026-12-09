#!/usr/bin/env python3
"""Build a fast-talk reveal.js deck from a slide script.

Run: python3 build.py [--script PATH] [--out PATH] [--title TEXT] [--accent HEX]
Defaults: ./script.md -> ./deck/index.html, both relative to the current folder.
The title defaults to the script's first "# " heading, without a trailing ": script".
The output is generated: edit the script, not the HTML.

Each outline line `- `NNN` TYPE [BG] text` becomes one slide.
A BUILD line starts a diagram; each following BUILD line that starts with "+" adds one piece on a new slide.
The renderer for a BUILD run is picked from its first line (see pick_renderer).
"""
import argparse
import html
import math
import pathlib
import re

SRC = pathlib.Path("script.md")
OUT = pathlib.Path("deck") / "index.html"

LINE_RE = re.compile(r"^- `(\d{3})` (\w+)\s+\[(\w+)\]\s+(.*)$")
CJK_RE = re.compile(r"[぀-ヿ㐀-鿿]")

PALETTE = ["#ff3b2f", "#ffd60a", "#2f6bff", "#00b863", "#ff8a00", "#a24bff"]
DARK_TEXT_ON = {"#ffd60a", "#00b863", "#ff8a00"}
ACCENT = "#ff3b2f"
PAPER_GRADIENT = "radial-gradient(ellipse at 50% 40%, #f7f0e1 0%, #ebdfc6 70%, #e2d3b5 100%)"

LIFECYCLE = []  # filled by the first "Ring:" build; used by MAP slides


def esc(t):
    return html.escape(t, quote=False)


KEY_RE = re.compile(r"_([^_]+)_")


def rich(t):
    """Escape text; _word_ becomes an underlined key word."""
    return KEY_RE.sub(r'<span class="key">\1</span>', esc(t))


def plain(t):
    return KEY_RE.sub(r"\1", t)


SENT_RE = re.compile(r"(?<=[.?!]) +(?=[A-Z0-9])")


def breaks(h):
    """Start each sentence after the first on a new line."""
    return SENT_RE.sub("<br>", h)


def longest(t):
    """Length of the longest sentence, for sizing text that breaks per sentence."""
    return max(len(p) for p in SENT_RE.split(plain(t)))


def fit(size, t, em, width):
    """Shrink size so the longest sentence fits on one line (em: average glyph width)."""
    if not SENT_RE.search(plain(t)):
        return size
    return min(size, int(width / (em * longest(t))))


def parse(src):
    slides = []
    for line in src.read_text(encoding="utf-8").splitlines():
        m = LINE_RE.match(line)
        if m:
            slides.append({"n": m[1], "type": m[2], "bg": m[3], "text": m[4].strip()})
    return slides


# ---------- backgrounds ----------

def bg_attrs(bg):
    if bg == "B":
        return 'data-background-color="#0b0b0b"', "dark"
    if bg == "W":
        return 'data-background-color="#f7f6f2"', "light"
    if bg == "P":
        return f'data-background-gradient="{PAPER_GRADIENT}"', "paper"
    if bg.startswith("S"):
        color = PALETTE[(int(bg[1:]) - 1) % len(PALETTE)]
        tone = "light" if color in DARK_TEXT_ON else "dark"
        return f'data-background-color="{color}"', f"sect {tone}"
    return "", "light"


def wrap(slide, inner, extra_class=""):
    attrs, cls = bg_attrs(slide["bg"])
    t = slide["type"].lower()
    return (
        f'<section {attrs} class="t-{t} {cls} {extra_class}">'
        f'<div class="stage">{inner}</div>'
        f'<div class="num">{slide["n"]}</div></section>'
    )


# ---------- text sizing ----------

def word_size(t):
    n = len(t)
    return 250 if n <= 10 else 210 if n <= 16 else 170 if n <= 24 else 130


def line_size(t):
    n = len(t)
    return 150 if n <= 18 else 124 if n <= 32 else 100 if n <= 50 else 82 if n <= 75 else 64


def kanji_size(t):
    n = len(t)
    return 640 if n <= 2 else 470 if n == 3 else 380


# ---------- simple slide types ----------

def r_word(s):
    return wrap(s, f'<div class="big word" style="font-size:{word_size(plain(s["text"]))}px">{rich(s["text"])}</div>')


def r_line(s):
    return wrap(s, f'<div class="big line" style="font-size:{fit(line_size("x" * longest(s["text"])), s["text"], 0.50, 1640)}px">{breaks(rich(s["text"]))}</div>')


def r_hand(s):
    size = fit(220 if longest(s["text"]) <= 16 else 170, s["text"], 0.36, 1600)
    return wrap(s, f'<div class="hand" style="font-size:{size}px">{breaks(esc(s["text"]))}</div>')


def r_term(s):
    t = s["text"]
    return wrap(
        s,
        f'<div class="termbox"><div class="tag">new word</div>'
        f'<div class="big term{" keyed" if KEY_RE.search(t) else ""}" style="font-size:{word_size(plain(t))}px">{rich(t)}</div></div>',
    )


def r_quote(s):
    t = s["text"]
    m = re.match(r"^(.*?)\s*\(([^()]*)\)\s*$", t)
    body, who = (m[1], m[2]) if m else (t, "")
    body = body.strip().strip('"').strip()
    size = 120 if len(body) <= 30 else 96 if len(body) <= 60 else 76
    who_html = f'<div class="who">{esc(who)}</div>' if who else ""
    return wrap(
        s,
        f'<div class="quote"><div class="qmark">&ldquo;</div>'
        f'<div class="qtext" style="font-size:{size}px">{esc(body)}</div>{who_html}</div>',
    )


def r_stat(s):
    """`label | number`: the label, with a big number below it.
    An empty number keeps its space but hides it, so a pair of STAT slides
    shows the label first, then layers the number in without the label moving."""
    label, _, number = s["text"].partition("|")
    label, number = label.strip(), number.strip()
    hidden = "" if number else " hidden"
    return wrap(
        s,
        f'<div class="stat"><div class="big line stat-l" style="font-size:{line_size(plain(label))}px">{rich(label)}</div>'
        f'<div class="stat-n{hidden}">{esc(number) or "0%"}</div></div>',
    )


def r_model(s):
    """`date | model`: the date in black, the model in red, stacked, on white."""
    date, _, model = s["text"].partition("|")
    date, model = date.strip(), model.strip()
    size = 185  # one size for every MODEL slide, so the steps read as a series
    return wrap(
        s,
        f'<div class="big word modelslide" style="font-size:{size}px">'
        f'<div>{esc(date)}</div><div class="model">{esc(model)}</div></div>',
    )


def r_split(s):
    left, _, right = s["text"].partition("|")
    left, right = left.strip(), right.strip()
    return wrap(
        s,
        f'<div class="split"><div class="half l"><span>{esc(left)}</span></div>'
        f'<div class="half r"><span>{esc(right)}</span></div></div>',
        "full",
    )


def r_section(s):
    num, _, title = s["text"].partition("/")
    return wrap(
        s,
        f'<div class="secnum">{esc(num.strip())}</div><div class="sectitle">{esc(title.strip())}</div>',
        "full",
    )


def r_kanji(s):
    t = s["text"]
    return wrap(s, f'<div class="kanji" style="font-size:{kanji_size(t)}px">{esc(t)}</div><div class="seal"></div>')


def r_en(s, prev_kanji):
    return wrap(
        s,
        f'<div class="en"><div class="en-k">{esc(prev_kanji)}</div>'
        f'<div class="big en-r">{esc(s["text"])}</div></div><div class="seal"></div>',
    )


def r_map(s):
    stage = s["text"]
    all_lit = stage.lower().startswith("the full ring")
    lit = None if all_lit else stage
    ring_html = ring_svg(LIFECYCLE, len(LIFECYCLE), lit=lit, all_lit=all_lit, cx=620, cy=540, r=330, small=True)
    label = "" if all_lit else f'<div class="maplabel"><div class="here">you are here</div><div class="big">{esc(stage)}</div></div>'
    if all_lit:
        ring_html = ring_svg(LIFECYCLE, len(LIFECYCLE), all_lit=True, cx=960, cy=540, r=380)
    return wrap(s, ring_html + label, "full")



# ---------- MONTAGE ----------

# Collage slots on the 1920x1080 stage: (center x, center y, width, tilt in degrees).
# Images take the slots in order, so the first ones are big and central and later ones crowd the edges.
MONTAGE_SLOTS = [
    (560, 420, 640, -5), (1380, 400, 620, 4), (960, 720, 600, -2),
    (300, 830, 500, 6), (1640, 800, 520, -6), (980, 210, 540, 3), (250, 250, 480, -8), (1680, 210, 480, 7),
    (720, 560, 500, 8), (1220, 610, 520, -7), (560, 930, 480, -3), (1420, 950, 500, 5), (1120, 330, 460, -9),
    (380, 560, 460, -4), (1580, 530, 480, 9), (880, 920, 460, 6), (720, 180, 440, -6), (1260, 160, 440, 5),
]


def render_montage_run(run):
    """A run of MONTAGE slides is one collage. Each slide lists the images it adds
    (comma-separated file names in deck/img/); earlier images stay, new ones land on top."""
    shown = []
    out = []
    for s in run:
        new = [f.strip() for f in s["text"].split(",") if f.strip()]
        shown.extend(new)
        parts = []
        for i, f in enumerate(shown):
            x, y, w, r = MONTAGE_SLOTS[i % len(MONTAGE_SLOTS)]
            fresh = " new" if f in new else ""
            parts.append(
                f'<img class="mimg{fresh}" src="img/{html.escape(f)}" alt="" '
                f'style="left:{x}px;top:{y}px;width:{w}px;--r:{r}deg;z-index:{i + 1}">'
            )
        out.append(wrap(s, f'<div class="montage">{"".join(parts)}</div>', "full build-montage"))
    return out


def r_final(s):
    """`Name | note`: the planet mark, the name huge, a handwritten note in the accent color."""
    name, _, note = s["text"].partition("|")
    note_html = f'<div class="fnext">{esc(note.strip())}</div>' if note.strip() else ""
    return wrap(
        s,
        f'<div class="final">{PLANET_SVG}<div class="fname">{esc(name.strip())}</div>{note_html}</div>',
        "full",
    )


# ---------- BUILD renderers ----------

def clean_item(t):
    t = re.sub(r"^\+\s*", "", t).strip()
    t = re.sub(r"^Ring:\s*", "", t)
    return t


def pick_renderer(items_raw, section_no):
    first = items_raw[0]
    if first.startswith("Kanban:"):
        return "kanban"
    if first.startswith("Ring:") or first == "Trigger":
        return "ring"
    if "in the middle" in first:
        return "hub"
    if CJK_RE.match(first) and len(items_raw) >= 3:
        return "kanjirow"
    return "chain"


def ring_svg(items, k, lit=None, all_lit=False, cx=960, cy=540, r=360, small=False):
    n = len(items)
    out = [f'<svg viewBox="0 0 1920 1080" class="ringsvg"><circle cx="{cx}" cy="{cy}" r="{r}" class="ringline"/></svg>']
    for i, label in enumerate(items[:k]):
        a = -math.pi / 2 + 2 * math.pi * i / n
        x, y = cx + r * math.cos(a), cy + r * math.sin(a)
        cls = "rnode"
        if small:
            cls += " small"
        if all_lit or (lit and label.lower() == lit.lower()):
            cls += " lit"
        elif lit:
            cls += " dim"
        if i == k - 1 and lit is None and not all_lit:
            cls += " new"
        out.append(f'<div class="{cls}" style="left:{x:.0f}px;top:{y:.0f}px">{esc(label)}</div>')
    return "".join(out)


def hub_html(items, k):
    center = re.sub(r",\s*in the middle$", "", items[0])
    sats = [re.sub(r"^an agent that\s+", "", t) for t in items[1:]]
    many = len(sats) > 3
    cx, cy, rx, ry = (960, 540, 700, 400) if many else (960, 540, 600, 360)
    angles = [-90, 25, 155, -25, 90, 205]
    svg = ['<svg viewBox="0 0 1920 1080" class="ringsvg">']
    nodes = [f'<div class="hubc" style="left:{cx}px;top:{cy}px">{esc(center)}</div>']
    for i, t in enumerate(sats[: max(0, k - 1)]):
        a = math.radians(angles[i])
        x, y = cx + rx * math.cos(a), cy + ry * math.sin(a)
        new = " new" if i == k - 2 else ""
        svg.append(f'<line x1="{cx}" y1="{cy}" x2="{x:.0f}" y2="{y:.0f}" class="spoke{new}"/>')
        nodes.append(f'<div class="rnode agent{" many" if many else ""}{new}" style="left:{x:.0f}px;top:{y:.0f}px"><span class="who">agent</span>{esc(t)}</div>')
    svg.append("</svg>")
    return "".join(svg) + "".join(nodes)


def kanban_html(raw, k):
    """Kanban rows. Items: 'Kanban: step, step, ...' (the columns, in order),
    then '+ Row label: 4 5* 9' per row. A plain number is human + agent, a number with * is an auto agent;
    steps not listed are human.
    Slide 1 shows the columns; each later slide adds one row."""
    steps = [x.strip() for x in raw[0].split(":", 1)[1].split(",")]
    rows = []
    for r in raw[1:]:
        label, _, nums = re.sub(r"^\+\s*", "", r).partition(":")
        rows.append((label.strip(), {int(n): bool(star) for n, star in re.findall(r"(\d+)(\*?)", nums)}))
    n = len(steps)
    x0, gap = 320, 6
    w = min(300, int((1560 - gap * (n - 1)) / n))  # 10 columns give the original 150px; fewer columns widen to fill
    out = ['<div class="kb">',
           f'<div class="kbarrow" style="left:{x0}px;width:{n * (w + gap) - gap}px"></div>']
    for i, name in enumerate(steps):
        x = x0 + i * (w + gap)
        out.append(f'<div class="kbhead" style="left:{x}px;width:{w}px"><span class="kbn">{i + 1}</span>{esc(name)}</div>')
    for r, (label, agentic) in enumerate(rows[: max(0, k - 1)]):
        y = 420 + r * 195
        new = " new" if r == k - 2 else ""
        out.append(f'<div class="kblabel{new}" style="top:{y}px">{esc(label)}</div>')
        for i in range(n):
            x = x0 + i * (w + gap)
            if i + 1 not in agentic:
                kind, inner = "human", "human"
            elif agentic[i + 1]:
                kind, inner = "agent", "auto<br>agent"
            else:
                kind, inner = "pair", '<span class="kbh">human</span><span class="kba">+ agent</span>'
            out.append(f'<div class="kbcell {kind}{new}" style="left:{x}px;top:{y}px;width:{w}px">{inner}</div>')
    out.append('</div>')
    return "".join(out)


def chain_html(items, k):
    # Stack vertically when there are many boxes or any label is long.
    vertical = len(items) > 4 or max(len(t.lstrip("!")) for t in items) > 20
    cls = "chain v" if vertical else "chain h"
    arrow = "&darr;" if vertical else "&rarr;"
    # An item starting with "!" is the hot node: it stays red, and new nodes only fade in.
    has_hot = any(t.startswith("!") for t in items)
    out = [f'<div class="{cls}">']
    for i, t in enumerate(items[:k]):
        hot = t.startswith("!")
        t = t.lstrip("!").strip()
        fresh = i == k - 1
        if i:
            out.append(f'<div class="arrow{" new" if fresh else ""}">{arrow}</div>')
        node_cls = "node" + (" hot" if hot else "") + (" new" if fresh else "") + (" calm" if fresh and has_hot and not hot else "")
        out.append(f'<div class="{node_cls}">{esc(t)}</div>')
    out.append("</div>")
    return "".join(out)


def kanjirow_html(items, k):
    out = ['<div class="krow">']
    for i, t in enumerate(items):
        kanji, _, romaji = t.partition(" ")
        hidden = " hidden" if i >= k else ""
        new = " new" if i == k - 1 else ""
        name, _, meaning = romaji.partition(":")
        mean_html = f'<div class="km">{esc(meaning.strip())}</div>' if meaning.strip() else ""
        out.append(f'<div class="kcol{hidden}{new}"><div class="kk">{esc(kanji)}</div><div class="kr">{esc(name.strip())}</div>{mean_html}</div>')
    out.append("</div>")
    return "".join(out)


def render_build_run(run, section_no):
    raw = [s["text"] for s in run]
    kind = pick_renderer(raw, section_no)
    items = [clean_item(t) for t in raw]
    if kind == "ring" and raw[0].startswith("Ring:"):
        items = [i.split(",")[0].strip() for i in items]
        if not LIFECYCLE:
            LIFECYCLE.extend(items)
    out = []
    for k, s in enumerate(run, start=1):
        if kind == "ring":
            inner = ring_svg(items, k, r=360 if len(items) > 4 else 300)
        elif kind == "hub":
            inner = hub_html(items, k)
        elif kind == "kanban":
            inner = kanban_html(raw, k)
        elif kind == "kanjirow":
            inner = kanjirow_html(items, k)
        else:
            inner = chain_html(items, k)
        out.append(wrap(s, inner, f"full build-{kind}"))
    return out


# ---------- art ----------

PLANET_SVG = """
<svg viewBox="0 0 900 900" class="planet">
  <defs>
    <radialGradient id="pg" cx="38%" cy="35%" r="70%">
      <stop offset="0%" stop-color="#3a3a3a"/><stop offset="100%" stop-color="#111"/>
    </radialGradient>
    <clipPath id="lefthalf"><rect x="0" y="0" width="450" height="900"/></clipPath>
    <clipPath id="righthalf"><rect x="450" y="0" width="450" height="900"/></clipPath>
  </defs>
  <ellipse cx="450" cy="450" rx="430" ry="90" class="orbit back"/>
  <circle cx="450" cy="450" r="300" fill="url(#pg)" clip-path="url(#lefthalf)"/>
  <g clip-path="url(#righthalf)" class="wire">
    <circle cx="450" cy="450" r="300"/>
    <ellipse cx="450" cy="450" rx="100" ry="300"/>
    <ellipse cx="450" cy="450" rx="200" ry="300"/>
    <ellipse cx="450" cy="450" rx="300" ry="100"/>
    <ellipse cx="450" cy="450" rx="300" ry="200"/>
    <line x1="150" y1="450" x2="750" y2="450"/>
  </g>
  <line x1="450" y1="150" x2="450" y2="750" class="seam"/>
  <path d="M120 520 A 430 90 0 0 0 780 520" class="orbit front"/>
  <circle cx="770" cy="420" r="10" class="spark"/>
</svg>
"""


# ---------- page ----------

CSS = """
:root { --accent: %(accent)s; }
html, body { background: #0b0b0b; }
.reveal { font-family: 'Noto Sans', 'Noto Sans JP', sans-serif; font-weight: 800; }
.reveal .slides { text-align: center; }
.reveal .slides section { width: 1920px; height: 1080px; padding: 0; top: 0 !important; }
.stage { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; }
.dark { color: #f4f3ee; } .light { color: #0d0d0d; } .paper { color: #1d1915; }
.montage { position: absolute; inset: 0; }
.mimg { position: absolute; transform: translate(-50%%, -50%%) rotate(var(--r)); border: 12px solid #fff; box-shadow: 0 14px 40px rgba(0,0,0,.35); background: #fff; }
.mimg.new { animation: drop .35s ease-out both; }
@keyframes drop { from { opacity: 0; transform: translate(-50%%, -50%%) rotate(var(--r)) scale(1.15); } to { opacity: 1; transform: translate(-50%%, -50%%) rotate(var(--r)) scale(1); } }
.num { position: absolute; right: 36px; bottom: 26px; font: 600 26px 'Noto Sans', sans-serif; opacity: .35; letter-spacing: .05em; }
body.clean .num { display: none; }

.big { max-width: 1640px; line-height: 1.02; letter-spacing: -0.035em; margin: 0 auto; }
.word { font-weight: 900; }
.modelslide .model { color: var(--accent); }
.stat { display: flex; flex-direction: column; align-items: center; gap: 40px; }
.stat-n { font-weight: 900; font-size: 360px; line-height: .9; letter-spacing: -0.045em; color: var(--accent); }
.stat-n.hidden { visibility: hidden; }
.line { font-weight: 800; }
.hand { font-family: 'Caveat', cursive; font-weight: 700; transform: rotate(-2.5deg); line-height: 1; max-width: 1600px; }
.light .hand { color: #111; } .dark .hand { color: #ffe066; }

.key { text-decoration: underline; text-decoration-thickness: .07em; text-underline-offset: .14em; text-decoration-color: var(--accent); text-decoration-skip-ink: none; }
.term.keyed { text-decoration: none; }
.termbox { display: flex; flex-direction: column; align-items: center; }
.tag { font-family: 'Caveat', cursive; font-weight: 700; font-size: 70px; color: var(--accent); transform: rotate(-3deg); margin-bottom: 10px; }
.term { font-weight: 900; text-decoration: underline; text-decoration-thickness: 14px; text-underline-offset: 26px; text-decoration-color: var(--accent); }

.quote { max-width: 1500px; text-align: left; position: relative; }
.qmark { font: 900 380px/0.6 'Noto Sans', serif; color: var(--accent); position: absolute; left: -40px; top: -40px; opacity: .9; }
.qtext { font-weight: 800; line-height: 1.08; letter-spacing: -0.02em; position: relative; padding-left: 190px; }
.who { font: 600 44px 'Noto Sans', sans-serif; opacity: .6; margin-top: 40px; padding-left: 190px; }

.split { position: absolute; inset: 0; display: grid; grid-template-columns: 1fr 1fr; }
.half { display: flex; align-items: center; justify-content: center; padding: 80px; font-weight: 900; font-size: 120px; line-height: 1.02; letter-spacing: -0.035em; }
.half.l { background: #0b0b0b; color: #f4f3ee; }
.half.r { background: #f7f6f2; color: #0d0d0d; }
.light .half.l { background: #f7f6f2; color: #0d0d0d; } .light .half.r { background: var(--accent); color: #fff; }

.t-section .stage { align-items: flex-start; justify-content: flex-end; flex-direction: column; padding: 0 120px 110px; }
.secnum { font-weight: 900; font-size: 560px; line-height: .8; letter-spacing: -0.06em; }
.sectitle { font-family: 'Caveat', cursive; font-weight: 700; font-size: 150px; line-height: 1; margin-top: 30px; text-align: left; }

.kanji { font-family: 'Noto Sans JP', sans-serif; font-weight: 900; line-height: 1; letter-spacing: .02em; }
.seal { position: absolute; right: 140px; bottom: 120px; width: 110px; height: 110px; border: 9px solid #c8321e; border-radius: 10px; transform: rotate(4deg); opacity: .85; }
.seal::after { content: ''; position: absolute; inset: 14px; background: #c8321e; opacity: .85; border-radius: 3px; }
.en { display: flex; flex-direction: column; align-items: center; }
.en-k { font-family: 'Noto Sans JP', sans-serif; font-weight: 900; font-size: 150px; opacity: .45; }
.en-r { font-weight: 900; font-size: 230px; }


.ringsvg { position: absolute; inset: 0; width: 1920px; height: 1080px; }
.ringline { fill: none; stroke: currentColor; stroke-width: 6; stroke-dasharray: 4 22; stroke-linecap: round; opacity: .45; }
.rnode { position: absolute; transform: translate(-50%%, -50%%); background: #f7f6f2; color: #0d0d0d; border: 6px solid #0d0d0d; border-radius: 999px; padding: 24px 50px; font-size: 64px; font-weight: 800; white-space: nowrap; }
.dark .rnode { background: #0b0b0b; color: #f4f3ee; border-color: #f4f3ee; }
.rnode.small { font-size: 46px; padding: 16px 34px; border-width: 5px; }
.rnode.lit { background: var(--accent); border-color: var(--accent); color: #fff; }
.rnode.dim { opacity: .3; }
.maplabel { position: absolute; left: 1080px; right: 80px; top: 50%%; transform: translateY(-50%%); text-align: left; }
.maplabel .here { font: 700 70px 'Caveat'; color: var(--accent); transform: rotate(-3deg); }
.maplabel .big { font-size: 190px; font-weight: 900; }

.hubc { position: absolute; transform: translate(-50%%, -50%%); width: 340px; height: 340px; border-radius: 50%%; background: var(--accent); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 60px; font-weight: 900; line-height: 1; padding: 30px; }
.spoke { stroke: currentColor; stroke-width: 6; stroke-dasharray: 10 14; }
.rnode.agent { white-space: normal; width: 480px; font-size: 54px; line-height: 1.1; padding: 26px 34px; border-radius: 40px; }
.rnode .who { padding-left: 0; margin-top: 0; opacity: 1; }
.rnode.agent.many { width: 400px; font-size: 44px; padding: 18px 28px; border-radius: 32px; }
.rnode .who { display: block; font: 700 40px 'Caveat'; color: var(--accent); }

.kb { position: absolute; inset: 0; }
.kbarrow { position: absolute; top: 200px; height: 0; border-top: 6px solid currentColor; opacity: .6; }
.kbarrow::after { content: ''; position: absolute; right: -6px; top: -21px; border-left: 30px solid currentColor; border-top: 18px solid transparent; border-bottom: 18px solid transparent; }
.kbhead { position: absolute; top: 240px; height: 150px; font-size: 30px; font-weight: 800; line-height: 1.1; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; text-align: center; }
.kbn { font-size: 56px; font-weight: 900; line-height: 1; margin-bottom: 8px; }
.kblabel { position: absolute; left: 30px; width: 285px; height: 160px; display: flex; align-items: center; font: 700 64px/1 'Caveat', cursive; color: var(--accent); text-align: left; }
.kbcell { position: absolute; height: 160px; border-radius: 22px; display: flex; align-items: center; justify-content: center; font-size: 30px; font-weight: 800; box-sizing: border-box; }
.kbcell.human { border: 5px solid currentColor; }
.kbcell.agent { background: var(--accent); color: #fff; line-height: 1.05; text-align: center; }
.kbcell.pair { border: 5px solid var(--accent); flex-direction: column; overflow: hidden; }
.kbcell.pair span { flex: 1; width: 100%%; display: flex; align-items: center; justify-content: center; }
.kbcell.pair .kba { background: var(--accent); color: #fff; }
.kb .new { animation: fade .4s ease-out both; }
.dark .tl .chk circle { fill: #0b0b0b; }
.chain { display: flex; align-items: center; justify-content: center; gap: 28px; max-width: 1760px; }
.chain.h { flex-direction: row; }
.chain.v { flex-direction: column; gap: 6px; }
.node { border: 6px solid currentColor; border-radius: 28px; padding: 30px 48px; font-size: 64px; font-weight: 800; line-height: 1.1; max-width: 560px; }
.chain.v .node { font-size: 60px; padding: 18px 48px; max-width: 1600px; }
.chain .node.new { background: var(--accent); border-color: var(--accent); color: #fff; }
.chain .node.hot { background: var(--accent); border-color: var(--accent); color: #fff; }
.chain .node.new.calm { background: transparent; border-color: currentColor; color: inherit; }
.arrow { font-size: 80px; font-weight: 900; opacity: .6; line-height: 1; }
.chain.v .arrow { font-size: 56px; }

.kanji, .kk, .en-k { font-feature-settings: 'palt'; }

.krow { display: flex; gap: 70px; align-items: flex-start; }
.kcol { display: flex; flex-direction: column; align-items: center; max-width: 420px; }
.km { font: 700 52px 'Caveat'; color: #c8321e; margin-top: 8px; line-height: 1.05; text-align: center; }
.kcol.hidden { visibility: hidden; }
.kk { font-family: 'Noto Sans JP'; font-weight: 900; font-size: 120px; line-height: 1.1; white-space: nowrap; }
.kr { font-size: 52px; font-weight: 800; margin-top: 20px; }

.final { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.planet { width: 640px; height: 640px; margin-top: -40px; }
.planet .wire { fill: none; stroke: #f4f3ee; stroke-width: 3; opacity: .7; }
.planet .seam { stroke: var(--accent); stroke-width: 4; stroke-dasharray: 8 10; }
.planet .orbit { fill: none; stroke: #f4f3ee; stroke-width: 3; opacity: .35; }
.planet .orbit.front { opacity: .8; }
.planet .spark { fill: var(--accent); }
.fname { font-weight: 900; font-size: 210px; letter-spacing: -0.04em; margin-top: -40px; color: #f4f3ee; }
.fnext { font: 700 90px 'Caveat'; color: var(--accent); transform: rotate(-3deg); }

.present .new { animation: pop .45s ease-out both; }
@keyframes pop { from { opacity: 0; transform: translate(-50%%, -50%%) scale(.92); } to { opacity: 1; } }
.chain .new, .spoke.new, .kcol.new { animation-name: fade; }
@keyframes fade { from { opacity: 0; } to { opacity: 1; } }
"""

HEAD = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<!-- Generated by build.py from script.md. Do not edit by hand. -->
<title>%(title)s</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;600;800;900&family=Noto+Sans+JP:wght@700;900&family=Caveat:wght@600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/dist/reveal.css">
<style>%(css)s</style>
</head>
<body>
<div class="reveal"><div class="slides">
"""

TAIL = """
</div></div>
<script src="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/dist/reveal.js"></script>
<script>
if (location.search.indexOf('clean') !== -1) document.body.classList.add('clean');
Reveal.initialize({
  width: 1920, height: 1080, margin: 0, minScale: 0.05, maxScale: 4,
  center: false, controls: false, progress: true, hash: true,
  transition: 'none', backgroundTransition: 'none', slideNumber: false
});
</script>
</body>
</html>
"""


def script_title(src):
    for line in src.read_text(encoding="utf-8").splitlines():
        if line.startswith("# "):
            return re.sub(r":\s*script\s*$", "", line[2:].strip(), flags=re.I)
    return "Talk"


def build(src=SRC, out_path=OUT, title=None, accent=ACCENT):
    slides = parse(src)
    title = title or script_title(src)
    out = []
    i = 0
    section_no = 0
    prev_kanji = ""
    simple = {"WORD": r_word, "LINE": r_line, "HAND": r_hand, "TERM": r_term, "QUOTE": r_quote,
              "SPLIT": r_split, "STAT": r_stat, "MODEL": r_model, "SECTION": r_section, "KANJI": r_kanji, "MAP": r_map, "FINAL": r_final}
    while i < len(slides):
        s = slides[i]
        t = s["type"]
        if t == "SECTION":
            section_no += 1
        if t == "BUILD":
            run = [s]
            while i + 1 < len(slides) and slides[i + 1]["type"] == "BUILD" and slides[i + 1]["text"].startswith("+"):
                i += 1
                run.append(slides[i])
            out.extend(render_build_run(run, section_no))
        elif t == "MONTAGE":
            run = [s]
            while i + 1 < len(slides) and slides[i + 1]["type"] == "MONTAGE":
                i += 1
                run.append(slides[i])
            out.extend(render_montage_run(run))
        elif t == "EN":
            out.append(r_en(s, prev_kanji))
        elif t in simple:
            if t == "KANJI":
                prev_kanji = s["text"]
            out.append(simple[t](s))
        else:
            out.append(r_line(s))
        i += 1
    out_path.parent.mkdir(parents=True, exist_ok=True)
    head = HEAD % {"title": esc(title), "css": CSS % {"accent": accent}}
    out_path.write_text(head + "\n".join(out) + TAIL, encoding="utf-8")
    print(f"{len(out)} slides -> {out_path}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Build a fast-talk reveal.js deck from a slide script.")
    ap.add_argument("--script", type=pathlib.Path, default=SRC, help="script file (default: ./script.md)")
    ap.add_argument("--out", type=pathlib.Path, default=OUT, help="output HTML (default: ./deck/index.html)")
    ap.add_argument("--title", help="page title (default: the script's first # heading)")
    ap.add_argument("--accent", default=ACCENT, help=f"accent color (default: {ACCENT})")
    args = ap.parse_args()
    build(args.script.resolve(), args.out.resolve(), args.title, args.accent)
