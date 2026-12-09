#!/usr/bin/env python3
"""Bundle a built deck into one HTML file for sharing.

Run: python3 bundle.py [--deck deck/index.html] [--out deck/talk.html]
Every image the deck loads from img/ (next to the deck) is embedded as a data URL,
stored once and set on load, because a MONTAGE run reuses the same images.
Fonts (Google Fonts) and reveal.js still load from their CDNs, so the file
needs a network connection, but no other files.
"""
import argparse
import base64
import json
import mimetypes
import pathlib
import re


def main(deck, out):
    page = deck.read_text(encoding="utf-8")
    names = sorted(set(re.findall(r'src="img/([^"]+)"', page)))
    imgs = {}
    for n in names:
        mime = mimetypes.guess_type(n)[0] or "image/jpeg"
        raw = (deck.parent / "img" / n).read_bytes()
        imgs[n] = f"data:{mime};base64,{base64.b64encode(raw).decode()}"
    page = re.sub(r'src="img/([^"]+)"', r'data-img="\1"', page)
    loader = ("<script>const IMGS=" + json.dumps(imgs) + ";"
              "document.querySelectorAll('img[data-img]').forEach(i=>{i.src=IMGS[i.dataset.img];});</script>")
    page = page.replace("</body>", loader + "\n</body>", 1)
    out.write_text(page, encoding="utf-8")
    print(f"{len(names)} images, {out.stat().st_size / 1e6:.1f} MB -> {out}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Bundle a built deck and its images into one HTML file.")
    ap.add_argument("--deck", type=pathlib.Path, default=pathlib.Path("deck") / "index.html")
    ap.add_argument("--out", type=pathlib.Path, default=pathlib.Path("deck") / "talk.html")
    args = ap.parse_args()
    main(args.deck.resolve(), args.out.resolve())
