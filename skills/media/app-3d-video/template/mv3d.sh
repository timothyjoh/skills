#!/bin/bash
# Build/run for a 3D app video project (motion-video engine + the SceneKit layer in s3d.swift).
#   bash mv3d.sh audio                    score.swift -> music.wav, prints levels (render audio before stills/video)
#   bash mv3d.sh stills 0.5,4.6,10.1      beats -> stills/ + sheet.png (SUB=1, fast)
#   bash mv3d.sh video [out.mp4]          full render, SUB=5 motion blur, two 3D passes per sub-frame
#   bash mv3d.sh frames out.mp4 2.5,6.3   extract frames from a finished MP4 — SECONDS, not beats
set -e
SKILL="${MOTION_VIDEO_SKILL:-$HOME/.claude/skills/motion-video}"
P="$(cd "$(dirname "$0")" && pwd)"; CMD="$1"
set -a; source "$P/project.env"; set +a
B="$P/.build"; mkdir -p "$B"
build_video() {
  cat "$SKILL/engine/video_core.swift" "$P/s3d.swift" "$P/scenes.swift" "$SKILL/engine/video_main.swift" > "$B/video.swift"
  swiftc -O "$B/video.swift" -o "$B/render" 2>&1 | grep -E "error" -A3 || true
  [ -x "$B/render" ] && [ "$B/render" -nt "$B/video.swift" ] || { echo "video build failed"; exit 1; }
}
probe() { [ -x "$B/probe" ] || swiftc "$SKILL/scripts/probe.swift" -o "$B/probe" 2>/dev/null; "$B/probe" "$@"; }
case "$CMD" in
  audio)
    cat "$SKILL/engine/audio_core.swift" "$P/score.swift" "$SKILL/engine/audio_main.swift" > "$B/audio.swift"
    swiftc -O "$B/audio.swift" -o "$B/audio" 2>&1 | grep -E "error" -A3 || true
    [ "$B/audio" -nt "$B/audio.swift" ] || { echo "audio build failed"; exit 1; }
    "$B/audio" "$P" "$P/music.wav"
    python3 "$SKILL/scripts/levels.py" "$P/music.wav" ;;
  stills)
    build_video
    F=$(python3 -c "print(','.join(str(int(round(float(b)*60/$BPM*$FPS))) for b in '$2'.split(',')))")
    rm -rf "$P/stills"; SUB="${SUB:-1}" "$B/render" "$P" --stills "$F" >/dev/null
    python3 "$SKILL/scripts/sheet.py" "$P/sheet.png" "$P"/stills/f*.png --cols "${COLS:-4}" ;;
  video)
    build_video
    OUT="${2:-$P/out.mp4}"
    SUB="${SUB:-5}" "$B/render" "$P" "$OUT" | tail -2
    probe "$OUT" "$B" ;;
  frames)
    rm -rf "$P/check"; mkdir -p "$P/check"
    probe "$2" "$P/check" "$3" | grep -v "^frame"
    python3 "$SKILL/scripts/sheet.py" "$P/check_sheet.png" $(ls "$P"/check/probe_*.png | sort -t_ -k2 -g) --cols "${COLS:-4}" ;;
  *) echo "usage: bash mv3d.sh audio | stills <beats> | video [out.mp4] | frames <mp4> <seconds>"; exit 1 ;;
esac
