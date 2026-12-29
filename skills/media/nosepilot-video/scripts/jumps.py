#!/usr/bin/env python3
"""List the moments where a rendered film changes far more than the frames around them.

  jumps.py film.mp4

Every line should be a cut, a pose swap or a wipe you put there. A line you cannot name is a fault: something appeared,
vanished or moved in one frame. 
It measures the whole frame, so it misses small things that pop and swaps of small figures. Look at stills for those.
Needs numpy, and ffmpeg and ffprobe on PATH.
"""
import json, subprocess, sys

import numpy as np

if len(sys.argv) != 2 or sys.argv[1] in ("-h", "--help"):
    sys.exit(__doc__)
probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate", "-of", "json", sys.argv[1]], capture_output=True, text=True)
if probe.returncode:
    sys.exit(probe.stderr.strip())
num, den = json.loads(probe.stdout)["streams"][0]["r_frame_rate"].split("/")
fps, w, h = int(num) / int(den), 320, 180
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-vf", f"scale={w}:{h}", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], capture_output=True).stdout
f = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)
d = np.array([np.abs(f[i + 1].astype(np.int16) - f[i]).mean() for i in range(len(f) - 1)])
usual = np.array([np.median(d[max(0, i - 6): i + 7]) for i in range(len(d))])
hits = {i: f"change {d[i]:5.1f}, usual here {usual[i]:4.1f}" for i in range(len(d)) if d[i] > 3 and d[i] > 2.2 * usual[i]}
print(f"{len(f)} frames at {fps:g} fps")
for i in sorted(hits):
    print(f"  {(i + 1) / fps:7.2f} s  {hits[i]}")
if not hits:
    print("  no sudden changes")
run = 0
for i, v in enumerate(list(d) + [9]):
    if v < 0.02:
        run += 1
    else:
        if run >= fps:
            print(f"  {(i - run) / fps:7.2f} s  nothing moves for {run / fps:.1f} s")
        run = 0
