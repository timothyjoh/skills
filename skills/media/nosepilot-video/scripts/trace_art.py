#!/usr/bin/env python3
"""Trace flat-tone art into nested vector shapes for engine.js.

  trace_art.py traces.json --out art.js [--preview sheet.png]

traces.json is a list:
  {"file": "art/granny.png", "name": "granny"}                          one drawing on green
  {"file": "art/dog-run.png", "names": ["run1","run2","run3","run4"]}   a sheet: one name per drawing, left to right, top to bottom
  {"file": "art/harbour.png", "name": "harbour", "key": false}          a full frame, nothing cut out
Options per entry: "tones" (default 4), "speck" (smallest shape kept, in pixels, default 10; higher drops grain but also the pupils of eyes).

Every drawing is stored as nested layers: layer 0 is the whole silhouette in the darkest tone, layer 1 everything
lighter than that, and so on. Nesting leaves no gaps between tones and lets a scene repaint a drawing with any
list of colours, dark to light. Coordinates are the source image's pixels, moved so that (0,0) is the
drawing's top left corner. Needs numpy, opencv-python-headless and vtracer 1.x.
"""
import argparse, json, os, re, sys
from concurrent.futures import ProcessPoolExecutor

try:
    import cv2
    import numpy as np
    import vtracer
except ImportError as e:
    if not {"-h", "--help"} & set(sys.argv):
        sys.exit(f'{e}. Run this with a Python that has them: pip install "vtracer>=1.1" opencv-python-headless numpy')

UP = 3  # trace at three times the size: smoother curves
SIMPLIFY = 1.6  # pixels at that size; higher gives straighter, more cut-paper edges


def key_mask(img):
    b, g, r = [img[..., i].astype(int) for i in range(3)]
    return ~((g > 110) & (g - np.maximum(r, b) > 45))


def tones_of(img, mask, k):
    """k flat tones, dark to light, from pixels away from any edge."""
    grad = cv2.morphologyEx(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8))
    px = img[(cv2.erode(mask.astype(np.uint8), np.ones((5, 5))) > 0) & (grad < 14)]
    if len(px) < k * 20:
        px = img[mask]
    lab = cv2.cvtColor(px.reshape(-1, 1, 3), cv2.COLOR_BGR2LAB).reshape(-1, 3).astype(np.float32)
    if len(lab) > 60000:
        lab = lab[np.linspace(0, len(lab) - 1, 60000).astype(int)]
    cv2.setRNGSeed(7)
    _, _, c = cv2.kmeans(lab, k, None, (3, 60, 0.2), 4, cv2.KMEANS_PP_CENTERS)
    return c[np.argsort(c[:, 0])]


def quantise(img, mask, centres, speck):
    lab = cv2.cvtColor(cv2.medianBlur(img, 3), cv2.COLOR_BGR2LAB).astype(np.float32)
    lab_i = np.argmin(((lab[:, :, None, :] - centres[None, None]) ** 2).sum(3), axis=2).astype(np.uint8)
    # a pixel between two tones reads as a third one: vote with the neighbours
    votes = np.stack([cv2.boxFilter(((lab_i == i) & mask).astype(np.float32), -1, (5, 5)) for i in range(len(centres))])
    lab_i = votes.argmax(0).astype(np.uint8)
    for i in range(len(centres)):  # specks take the most common tone around them
        n, cc, st, _ = cv2.connectedComponentsWithStats(((lab_i == i) & mask).astype(np.uint8), connectivity=4)
        for j in range(1, n):
            if st[j, 4] < speck:
                x, y, w, h = st[j, :4]
                sl = (slice(max(0, y - 2), y + h + 2), slice(max(0, x - 2), x + w + 2))
                me = cc[sl] == j
                ring = (cv2.dilate(me.astype(np.uint8), np.ones((3, 3))) > 0) & ~me & mask[sl]
                if ring.any():
                    lab_i[sl][me] = np.bincount(lab_i[sl][ring]).argmax()
    return lab_i


def trace_mask(m, speck):
    """Boolean mask -> list of closed cubic subpaths [x0,y0, c1x,c1y,c2x,c2y,x,y, ...]"""
    h, w = m.shape
    big = cv2.resize(m.astype(np.uint8) * 255, (w * UP, h * UP), interpolation=cv2.INTER_CUBIC)
    big = cv2.GaussianBlur(big, (0, 0), 2.4)
    big = cv2.copyMakeBorder(big, 4, 4, 4, 4, cv2.BORDER_CONSTANT, value=0)
    rgba = np.zeros((*big.shape, 4), np.uint8)
    rgba[big > 127] = (0, 0, 0, 255)
    rgba[big <= 127] = (255, 255, 255, 255)
    cfg = vtracer.Config(clustering="bw", mode="spline", filter_speckle=max(2, int((speck * UP * UP) ** 0.5 / 2)), corner_threshold=60,
                         length_threshold=6.0, splice_threshold=45, simplify=SIMPLIFY, path_precision=1, optimize=0)
    svg = vtracer.convert_pixels(rgba.tobytes(), rgba.shape[1], rgba.shape[0], cfg)
    out = []
    for d in re.findall(r'<path d="([^"]+)"', svg):
        cur = None
        for cmd, args in re.findall(r"([MLCZ])([^MLCZ]*)", d):
            v = [float(x) for x in re.findall(r"-?\d*\.?\d+", args)]
            if cmd == "M":
                cur = [v[0], v[1]]
                out.append(cur)
            elif cmd == "L":
                for i in range(0, len(v), 2):
                    x, y = cur[-2:]
                    cur += [x + (v[i] - x) / 3, y + (v[i + 1] - y) / 3, x + (v[i] - x) * 2 / 3, y + (v[i + 1] - y) * 2 / 3, v[i], v[i + 1]]
            elif cmd == "C":
                cur += v
    res = []
    for c in out:
        a = np.array(c)
        a[0::2] = (a[0::2] - 4) / UP
        a[1::2] = (a[1::2] - 4) / UP
        if len(a) >= 8:
            res.append([round(float(x), 1) for x in a])
    return res


def pieces(mask, count):
    """The `count` biggest separate drawings, with small loose bits given to the nearest one; reading order."""
    grown = cv2.dilate(mask.astype(np.uint8), np.ones((7, 7)))
    n, cc, st, cen = cv2.connectedComponentsWithStats(grown, connectivity=8)
    order = sorted(range(1, n), key=lambda j: -st[j, 4])
    main = order[:count]
    if len(main) < count:
        raise SystemExit(f"found {len(main)} separate drawings, expected {count}")
    if len(order) > count and st[order[count], 4] > 0.35 * st[main[-1], 4]:
        print(f"  warning: drawing {count + 1} is nearly as big as drawing {count}; check the count or whether two touch")
    if st[main[-1], 4] < 0.15 * st[main[0], 4]:
        print("  warning: the smallest drawing is very small; two drawings may be touching")
    owner = {j: j for j in main}
    for j in order[count:]:
        if st[j, 4] < 80:
            continue
        def gap(k):
            dx = max(st[k, 0] - st[j, 0] - st[j, 2], st[j, 0] - st[k, 0] - st[k, 2], 0)
            dy = max(st[k, 1] - st[j, 1] - st[j, 3], st[j, 1] - st[k, 1] - st[k, 3], 0)
            return dx * dx + dy * dy
        owner[j] = min(main, key=gap)
    tall = np.median([st[j, 3] for j in main])
    rows = []
    for j in sorted(main, key=lambda j: cen[j][1]):
        if rows and abs(cen[rows[-1][0]][1] - cen[j][1]) < tall * 0.6:
            rows[-1].append(j)
        else:
            rows.append([j])
    return [np.isin(cc, [i for i, o in owner.items() if o == j]) & mask for r in rows for j in sorted(r, key=lambda j: cen[j][0])]


def trace(entry, base):
    img = cv2.imread(os.path.join(base, entry["file"]))
    if img is None:
        sys.exit(f"cannot read {entry['file']}")
    names = entry.get("names") or [entry["name"]]
    keyed = entry.get("key", True)
    mask = key_mask(img) if keyed else np.ones(img.shape[:2], bool)
    k, speck = entry.get("tones", 4), entry.get("speck", 10)
    cen = tones_of(img, mask, k)
    q = quantise(img, mask, cen, speck)
    if keyed:  # the outermost pixels are mixed with green: give each the tone of the nearest clean pixel inside
        inner = cv2.erode(mask.astype(np.uint8), np.ones((3, 3)), iterations=3)
        _, near = cv2.distanceTransformWithLabels(1 - inner, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        tone_at = np.zeros(near.max() + 1, np.uint8)
        tone_at[near[inner > 0]] = q[inner > 0]
        q = np.where(inner > 0, q, tone_at[near])
    hexes = ["#%02x%02x%02x" % tuple(int(v) for v in cv2.cvtColor(np.uint8([[c]]), cv2.COLOR_LAB2BGR)[0, 0][::-1]) for c in cen]
    out = {}
    for name, m in zip(names, pieces(mask, len(names)) if keyed else [mask]):
        ys, xs = np.where(m)
        x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        sub, sm = q[y0:y1, x0:x1], m[y0:y1, x0:x1]
        # at the outline, only the tone you see: a darker layer under a light edge would show as a thin dark rim
        rim = sm & (cv2.erode(np.pad(sm, 1).astype(np.uint8), np.ones((3, 3)), iterations=2)[1:-1, 1:-1] == 0)
        out[name] = {"w": int(x1 - x0), "h": int(y1 - y0), "at": [int(x0), int(y0)], "tones": hexes,
                     "layers": [trace_mask(sm & (sub >= i) & ~(rim & (sub > i)), speck) for i in range(k)]}
        print(f"  {name}: {x1 - x0}x{y1 - y0} at {x0},{y0}, {sum(len(l) for l in out[name]['layers'])} shapes")
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("traces"); ap.add_argument("--out", default="art.js"); ap.add_argument("--preview")
    a = ap.parse_args()
    with open(a.traces) as f:
        entries = json.load(f)
    base, art = os.path.dirname(os.path.abspath(a.traces)), {}
    with ProcessPoolExecutor(min(4, os.cpu_count() or 1)) as ex:
        results = list(ex.map(trace, entries, [base] * len(entries)))
    for got in results:
        if set(got) & set(art):
            sys.exit(f"name used twice: {', '.join(set(got) & set(art))}")
        art.update(got)
    with open(a.out, "w") as f:
        f.write("window.ART=" + json.dumps(art, separators=(",", ":")) + ";\n")
    print(f"{a.out}: {len(art)} drawings, {os.path.getsize(a.out) // 1024} KB")
    if a.preview:
        cell, cols = 480, 4
        rows = -(-len(art) // cols)
        sheet = np.full((rows * (cell + 26), cols * cell, 3), 255, np.uint8)
        for i, (n, d) in enumerate(art.items()):
            s = (cell - 20) / max(d["w"], d["h"])
            ox, oy = (i % cols) * cell + 10, (i // cols) * (cell + 26) + 10
            for g in range(0, max(d["w"], d["h"]), 100):  # a grid in the drawing's own pixels, for bend and spot
                p = int(g * s)
                for on, a0, a1, at in ((g < d["w"], (ox + p, oy), (ox + p, oy + int(d["h"] * s)), (ox + p + 2, oy + 9)),
                                       (g < d["h"], (ox, oy + p), (ox + int(d["w"] * s), oy + p), (ox + 2, oy + p + 9))):
                    if on:
                        cv2.line(sheet, a0, a1, (225, 225, 225), 1)
                        if g % 200 == 0:
                            cv2.putText(sheet, str(g), at, cv2.FONT_HERSHEY_SIMPLEX, 0.3, (120, 120, 120), 1, cv2.LINE_AA)
            for tone, layer in zip(d["tones"], d["layers"]):
                polys = []
                for p in layer:
                    p, pts = np.array(p), []
                    for j in range(2, len(p) - 5, 6):
                        q0, q1, q2, q3 = p[j - 2:j], p[j:j + 2], p[j + 2:j + 4], p[j + 4:j + 6]
                        for t in np.linspace(0, 1, 7)[:-1]:
                            pts.append((1 - t) ** 3 * q0 + 3 * (1 - t) ** 2 * t * q1 + 3 * (1 - t) * t * t * q2 + t ** 3 * q3)
                    polys.append(((np.array(pts) * s + (ox, oy)) * 16).astype(np.int32))
                if polys:
                    cv2.fillPoly(sheet, polys, tuple(int(tone[k:k + 2], 16) for k in (5, 3, 1)), cv2.LINE_AA, 4)
            cv2.putText(sheet, n, (ox, oy + cell + 6), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 1, cv2.LINE_AA)
        cv2.imwrite(a.preview, sheet)


if __name__ == "__main__":
    main()
