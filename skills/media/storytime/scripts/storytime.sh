#!/usr/bin/env bash
# storytime: Multi-voice story renderer using the tts-voice skill + ffmpeg.
# Usage: storytime <script-file> <cast-file> [-o output.mp3] [--pause MS]
#
# Script format (one line per block):
#   [CHARACTER] Dialogue or narration text here.
#   [CHARACTER:emotion] A line in a mood: picks that voice's emotion reference.
#
# Cast file (JSON mapping character names to voices). The default is a voice
# from the shared voice library (SOURCE/VOICE, as voice_library.py list prints
# it); a flat tts-voice name, "default", or a path to a reference WAV also work:
#   { "NARRATOR": "inworld/Conrad", "RITA": "inworld/Luna", "RODDY": "/path/roddy.wav" }
#
# Output: stitched MP3 file with natural pauses between speakers.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TTS="${STORYTIME_TTS:-$SCRIPT_DIR/../../tts-voice/scripts/tts-voice.sh}"
if [[ ! -x "$TTS" ]]; then
  echo "Error: tts-voice.sh not found at $TTS. Install the tts-voice skill beside storytime, or set STORYTIME_TTS." >&2
  exit 2
fi
# python3 where it works; on Windows, where python3 is often only the Store
# stub, the py launcher.
if command -v python3 >/dev/null 2>&1 && python3 -c '' >/dev/null 2>&1; then PY=(python3)
elif command -v py >/dev/null 2>&1; then PY=(py -3)
else PY=(python); fi
CATALOG="$(dirname "$TTS")/voice_library.py"
DEVICE_FLAG="--cpu"

PAUSE_MS=400
OUTPUT=""
SCRIPT_FILE=""
CAST_FILE=""

# ── Parse args ────────────────────────────────────────────────────
while [[ $# -gt 0 ]]; do
  case "$1" in
    --pause)  PAUSE_MS="$2"; shift 2 ;;
    --cpu|--mps|--cuda) DEVICE_FLAG="$1"; shift ;;
    -o|--output) OUTPUT="$2"; shift 2 ;;
    --help|-h)
      echo "Usage: storytime <script-file> <cast-file> [-o output.mp3] [--pause MS] [--cpu|--mps|--cuda]"
      echo ""
      echo "Script format: [CHARACTER] Line of dialogue or narration. [CHARACTER:sad] picks a mood."
      echo "Cast file: JSON mapping character names to voice library voices (inworld/Luna),"
      echo "           flat tts-voice names, default, or a .wav path."
      echo "--pause: Silence between speakers in ms (default: 400)"
      echo "--mps:   Use Apple Silicon GPU for synthesis"
      echo "--cuda:  Use an NVIDIA GPU, or an AMD GPU under a ROCm build of PyTorch"
      exit 0 ;;
    -*)       echo "Unknown option: $1" >&2; exit 1 ;;
    *)
      if [[ -z "$SCRIPT_FILE" ]]; then
        SCRIPT_FILE="$1"
      elif [[ -z "$CAST_FILE" ]]; then
        CAST_FILE="$1"
      fi
      shift ;;
  esac
done

if [[ -z "$SCRIPT_FILE" || -z "$CAST_FILE" ]]; then
  echo "Error: Need both <script-file> and <cast-file>" >&2
  echo "Usage: storytime <script-file> <cast-file> [-o output.mp3]" >&2
  exit 1
fi

if [[ ! -f "$SCRIPT_FILE" ]]; then
  echo "Error: Script file not found: $SCRIPT_FILE" >&2
  exit 1
fi

if [[ ! -f "$CAST_FILE" ]]; then
  echo "Error: Cast file not found: $CAST_FILE" >&2
  exit 1
fi

# ── Output path ───────────────────────────────────────────────────
if [[ -z "$OUTPUT" ]]; then
  OUTPUT="/tmp/storytime-$("${PY[@]}" -c 'import time;print(int(time.time()*1000))').mp3"
fi

WORKDIR=$(mktemp -d /tmp/storytime-work-XXXXXX)
# Git Bash on Windows converts /tmp paths in arguments but not inside the concat
# list, so native ffmpeg could not open the clips. A C:/... path works for both.
if command -v cygpath >/dev/null 2>&1; then WORKDIR="$(cygpath -m "$WORKDIR")"; fi
trap "rm -rf $WORKDIR" EXIT

# ── Generate silence file ─────────────────────────────────────────
PAUSE_SEC=$("${PY[@]}" -c "print($PAUSE_MS / 1000.0)")
ffmpeg -y -f lavfi -i anullsrc=r=44100:cl=mono -t "$PAUSE_SEC" -q:a 9 "$WORKDIR/pause.mp3" 2>/dev/null

# ── Parse script and generate clips ──────────────────────────────
echo "🎬 Rendering story..." >&2
CLIP_NUM=0
CONCAT_LIST="$WORKDIR/concat.txt"
> "$CONCAT_LIST"

while IFS= read -r line; do
  # Skip empty lines and comments
  [[ -z "$line" || "$line" =~ ^# ]] && continue

  # Parse [CHARACTER] or [CHARACTER:emotion] text
  EMOTION=""
  if [[ "$line" =~ ^\[([A-Za-z0-9_]+)(:([A-Za-z]+))?\]\ *(.*) ]]; then
    CHARACTER="${BASH_REMATCH[1]}"
    EMOTION="$(printf '%s' "${BASH_REMATCH[3]}" | tr '[:upper:]' '[:lower:]')"
    TEXT="${BASH_REMATCH[4]}"
  else
    # No tag = narrator
    CHARACTER="NARRATOR"
    TEXT="$line"
  fi

  # Skip empty text
  [[ -z "$TEXT" ]] && continue

  # Look up voice from cast file
  VOICE=$("${PY[@]}" -c "
import json, sys
cast = json.load(open(sys.argv[1]))
char = sys.argv[2].upper()
# Try exact match, then fallback to NARRATOR, then default
voice = cast.get(char, cast.get('NARRATOR', 'default'))
print(voice)
" "$CAST_FILE" "$CHARACTER")

  CLIP_NUM=$((CLIP_NUM + 1))
  CLIP_PATH="$WORKDIR/clip-$(printf '%04d' $CLIP_NUM).mp3"

  [[ "$EMOTION" == "neutral" ]] && EMOTION=""
  # A mood needs a library voice that has a reference for it; otherwise use the
  # voice's neutral reference and say so, rather than stopping the whole story.
  if [[ -n "$EMOTION" && ( "$VOICE" == *.wav || "$VOICE" == "default" ) ]]; then
    echo "  note: $CHARACTER is cast as $VOICE, which has no moods; ignoring :$EMOTION" >&2
    EMOTION=""
  elif [[ -n "$EMOTION" && "$EMOTION" != "neutral" ]] && \
       ! "${PY[@]}" "$CATALOG" path "$VOICE" --emotion "$EMOTION" >/dev/null 2>&1; then
    echo "  note: $VOICE has no $EMOTION reference; using neutral (make it with voice-kit)" >&2
    EMOTION=""
  fi

  echo "  [$CHARACTER${EMOTION:+:$EMOTION} → $VOICE] ${TEXT:0:60}..." >&2

  # Generate TTS clip: a value ending in .wav is a reference file, otherwise a voice name
  if [[ "$VOICE" == *.wav ]]; then
    "$TTS" "$TEXT" --ref "$VOICE" $DEVICE_FLAG -o "$CLIP_PATH" >/dev/null
  elif [[ -n "$EMOTION" ]]; then
    "$TTS" "$TEXT" --voice "$VOICE" --emotion "$EMOTION" $DEVICE_FLAG -o "$CLIP_PATH" >/dev/null
  else
    "$TTS" "$TEXT" --voice "$VOICE" $DEVICE_FLAG -o "$CLIP_PATH" >/dev/null
  fi

  # Add clip + pause to concat list
  echo "file '$CLIP_PATH'" >> "$CONCAT_LIST"
  echo "file '$WORKDIR/pause.mp3'" >> "$CONCAT_LIST"

done < "$SCRIPT_FILE"

if [[ $CLIP_NUM -eq 0 ]]; then
  echo "Error: No lines found in script" >&2
  exit 1
fi

# ── Stitch all clips with ffmpeg ──────────────────────────────────
echo "🎬 Stitching $CLIP_NUM clips..." >&2
if ! ffmpeg -y -loglevel error -f concat -safe 0 -i "$CONCAT_LIST" -c:a libmp3lame -q:a 2 "$OUTPUT"; then
  echo "Error: ffmpeg stitching failed (list: $CONCAT_LIST)" >&2
  exit 1
fi

if [[ -s "$OUTPUT" ]]; then
  echo "✅ Done! $CLIP_NUM clips → $OUTPUT" >&2
  echo "$OUTPUT"
  exit 0
fi

echo "Error: ffmpeg stitching failed" >&2
exit 1
