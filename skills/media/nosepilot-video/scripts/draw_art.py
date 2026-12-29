#!/usr/bin/env python3
"""Draw the art for a Nosepilot-style film through the Codex CLI's image generation.

  draw_art.py jobs.json --out art/ [--only id,id] [--workers 4] [--force] [--dry-run]

jobs.json is a list of images:
  {"id": "granny", "kind": "figure", "subject": "...", "orientation": "portrait",
   "refs": 1, "char": ["art/granny.png"], "palette": "..."}

kind: figure   one figure, whole body, on flat green (cut out later by trace_art.py)
      poses    the same figure several times, evenly spaced, on flat green
      parts    one figure taken apart at the joints, on flat green
      set      several different small things (clouds, boats, birds) on flat green
      prop     one object or vehicle on flat green
      backdrop a full-frame place with no figures, no green
      edit     a finished picture ("char") drawn again with one change, named in "subject"; everything else stays in place

nose: "modest" (default) or "huge" (the full nosepilot caricature). For figures and poses.
faces: true if a set or prop is meant to have living faces (birds, a car with a driver). Without it, things get no faces.

The style text and the style references come from the nosepilot skill beside this one
(override its folder with NOSEPILOT_DIR). Finished images are kept unless --force is given.
refs: how many of its style pictures to attach (default 1). palette: the colours to draw in; films repaint them, so leave it out.
Paths in "char" are relative to jobs.json. --dry-run prints each prompt and the pictures to attach, and draws nothing. Each PNG gets a .json file with its prompt.
"""
import argparse, json, os, re, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
KEY = ("The whole background is one flat solid pure green, hex #00FF00, with no shadow, no ground, no gradient and no texture. "
       "The green touches the art directly. No green anywhere in the art itself.")
PALETTE = "pale apricot, orange, burnt red, maroon"
KINDS = {
    "figure": "One figure alone, whole body inside the frame with space on every side. {key} 4 flat tones of one hue: {pal}. No text.",
    "poses": "An animation pose sheet: the same figure drawn several times, once per pose listed below, in the order listed, evenly spaced with wide "
             "gaps so that no two drawings touch. Same figure, same size, same clothes, same side view in every pose. {key} "
             "4 flat tones of one hue: {pal}. No text, no numbers, no lines between the poses.",
    "parts": "A cut-out paper puppet sheet: one figure taken apart into the separate pieces listed below, laid out with wide gaps so that no two pieces "
             "touch. All pieces at the same scale. Each piece is complete, with a rounded end that extends past the joint where another piece overlaps it. "
             "{key} 4 flat tones of one hue: {pal}. No text, no numbers, no lines.",
    "set": "A sheet of separate, different things, the ones listed below, in the order listed, evenly spaced with wide gaps so that no two touch, all complete. "
           "{key} 4 flat tones of one hue: {pal}. No text, no numbers, no lines between them.",
    "prop": "One object alone, all of it inside the frame with space on every side. {key} 4 flat tones of one hue: {pal}. No text.",
    "backdrop": "A full-frame place for an animated film, seen straight from the side, filling the frame edge to edge, with no people and no animals. "
                "Few, large, flat shapes; the far things are palest and simplest. 4 flat tones of one hue: {pal}. No text, no lettering on signs.",
    "edit": "Draw the {what} attached image again with one change. Keep everything else exactly as it is: the same size of picture, every drawing in the same "
            "place and at the same size, the same poses, hands, hair, clothes, shapes and flat tones. No outlines, no gradients, no texture.",
}
PEOPLE = ("Figures are", "Faces ", "Expressions ", "Poses ")  # sentences of the style text that are about people
MODEST = ("noses that vary from figure to figure but stay modest, about a third of the head's width: pointed, round or upturned, "
          "with small button noses on children,")


def style_for(job, style):
    """The nosepilot style text, without the part about people for things, and with modest noses unless the job asks for huge ones."""
    if job["kind"] in ("set", "prop", "backdrop") and not job.get("faces"):
        keep = [s for s in re.split(r"(?<=\.) ", style) if not s.startswith(PEOPLE)]
        return " ".join(keep) + " These are only things: no faces, no eyes, no noses, no mouths, no beards and no hair on any of them, and none is shaped like an animal or a person."
    if job.get("nose", "modest") == "huge":
        return style
    text, n = re.subn(r"huge noses that vary.*?on children,", MODEST, style)
    return text + ("" if n else " Noses are modest, not huge.") + " Ignore the size of the noses in the style reference: they are far too big."


def nosepilot_dir():
    for d in (os.environ.get("NOSEPILOT_DIR"), os.path.join(os.path.dirname(HERE), "nosepilot"),
              os.path.expanduser("~/.agents/skills/nosepilot"), os.path.expanduser("~/.claude/skills/nosepilot")):
        if d and os.path.exists(os.path.join(d, "style.json")):
            return d
    sys.exit("nosepilot skill not found beside this one; set NOSEPILOT_DIR")


def build(job, base):
    np = nosepilot_dir()
    with open(os.path.join(np, "style.json")) as f:
        cfg = json.load(f)
    if job["kind"] not in KINDS:
        sys.exit(f"{job['id']}: kind must be one of {', '.join(KINDS)}")
    if job["kind"] == "edit":
        chars = [os.path.join(base, c) for c in job.get("char", [])]
        if not chars:
            sys.exit(f"{job['id']}: an edit needs the picture to change in \"char\"")
        prompt = KINDS["edit"].format(what="first" if len(chars) > 1 else "") + f" The change: {job['subject'].rstrip('.')}."
        if len(chars) > 1:
            prompt += " The other attached image shows how the changed character must look."
        if job.get("key", True):
            prompt += " " + KEY
        return prompt.replace("  ", " "), chars
    text = KINDS[job["kind"]].format(key=KEY, pal=job.get("palette", PALETTE))
    refs = [os.path.join(np, p) for p in cfg["layouts"]["spot"]["refs"][:job.get("refs", 1)]]
    chars = [os.path.join(base, c) for c in job.get("char", [])]
    prompt = f"{text} Subject: {job['subject'].rstrip('.')}. {style_for(job, cfg['style'])} {job.get('orientation', 'landscape').capitalize()} orientation."
    if refs:
        prompt += (f" The first {len(refs)} attached image(s) are only a reference for visual style (shape language, flat tones). "
                   "Do not copy their characters, objects or background.")
    if chars:
        prompt += (f" The last {len(chars)} attached image(s) show the exact character or object to draw: keep the same face, nose, hair, "
                   "body, clothes and tones.")
    return prompt, refs + chars


def draw(job, base, out):
    dst = os.path.join(out, job["id"] + ".png")
    prompt, refs = build(job, base)
    with tempfile.TemporaryDirectory() as work:
        instr = ("Use your image generation tool to make exactly one image from the prompt below, with the attached images as references. "
                 "Then copy the generated PNG, unchanged, to ./out.png in the current directory. Do not resize, crop, pad or edit it. "
                 f"Reply with only the final size.\n\nPROMPT:\n{prompt}\n")
        cmd = ["codex", "exec", "--skip-git-repo-check", "-s", "workspace-write", "-C", work]
        for r in refs:
            cmd += ["-i", r]
        p = subprocess.run(cmd + ["-"], input=instr, text=True, capture_output=True)
        made = os.path.join(work, "out.png")
        if p.returncode or not os.path.exists(made):
            return f"FAIL {job['id']}: {(p.stdout[-300:] + p.stderr[-600:]).strip()}"
        shutil.copyfile(made, dst)
    with open(dst + ".json", "w") as f:
        json.dump({**job, "prompt": prompt, "refs_used": refs}, f, indent=2)
    return f"ok   {dst}"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("jobs"); ap.add_argument("--out", default="art"); ap.add_argument("--only", default="")
    ap.add_argument("--workers", type=int, default=4); ap.add_argument("--force", action="store_true"); ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    with open(a.jobs) as f:
        jobs = json.load(f)
    only = {x for x in a.only.split(",") if x}
    if only - {j["id"] for j in jobs}:
        sys.exit(f"no such job: {', '.join(sorted(only - {j['id'] for j in jobs}))}")
    jobs = [j for j in jobs if not only or j["id"] in only]
    base = os.path.dirname(os.path.abspath(a.jobs))
    todo = [j for j in jobs if a.force or not os.path.exists(os.path.join(a.out, j["id"] + ".png"))]
    if a.dry_run:
        for j in todo:
            prompt, attach = build(j, base)
            print(f"== {j['id']}\nAttach, in this order: {', '.join(attach) or 'nothing'}\n\n{prompt}\n")
        return
    if not shutil.which("codex"):
        sys.exit("codex CLI not found. Run with --dry-run, make each image in ChatGPT, and save it as <out>/<id>.png")
    missing = sorted({p for j in todo for p in build(j, base)[1] if not os.path.exists(p)})
    if missing:
        sys.exit("These pictures do not exist yet. Draw them first with --only, look at them, then run this again:\n  " + "\n  ".join(missing))
    os.makedirs(a.out, exist_ok=True)
    with ThreadPoolExecutor(a.workers) as ex:
        res = list(ex.map(lambda j: draw(j, base, a.out), todo))
    print("\n".join(res) or "nothing to draw: every image exists")
    sys.exit(any(r.startswith("FAIL") for r in res))


if __name__ == "__main__":
    main()
