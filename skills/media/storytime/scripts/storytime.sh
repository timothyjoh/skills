#!/usr/bin/env bash
# storytime: Multi-voice story renderer using the tts-voice skill + ffmpeg.
# Usage: storytime <script-file> <cast-file> [-o output.mp3] [--pause MS] [--engine auto|drama3|chatterbox] [--redo LINES] [--auto|--cpu|--mps|--cuda]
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
#
# Every line is rendered in one tts-voice batch, so the model loads once. A clip the batch
# did not make is rendered alone afterwards, the way every clip used to be.
#
# The clips are kept in a folder for this script, each named after what it is made from, so a
# stopped render goes on where it was and a changed script renders only the changed lines.
# STORYTIME_WORKDIR names another folder; give each story its own.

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
# The voice library catalog ships with tts-voice: beside the script in use, else in the sibling skill.
CATALOG="$(dirname "$TTS")/voice_library.py"
[[ -f "$CATALOG" ]] || CATALOG="$SCRIPT_DIR/../../tts-voice/scripts/voice_library.py"
if [[ ! -f "$CATALOG" ]]; then
  echo "Error: voice_library.py not found beside $TTS or in the tts-voice skill beside storytime." >&2
  exit 2
fi
# Empty leaves the device to tts-voice: the GPU where one is set up, else the CPU.
DEVICE_FLAG=""
# Empty leaves the engine to tts-voice: Drama 3 for cloned voices where it can run, else Chatterbox.
ENGINE_FLAG=""

PAUSE_MS=400
OUTPUT=""
SCRIPT_FILE=""
CAST_FILE=""
REDO=""

# ── Parse args ────────────────────────────────────────────────────
while [[ $# -gt 0 ]]; do
  case "$1" in
    --pause)  PAUSE_MS="$2"; shift 2 ;;
    --auto|--cpu|--mps|--cuda) DEVICE_FLAG="$1"; shift ;;
    --engine) ENGINE_FLAG="--engine $2"; shift 2 ;;
    --redo) REDO="$2"; shift 2 ;;
    -o|--output) OUTPUT="$2"; shift 2 ;;
    --help|-h)
      echo "Usage: storytime <script-file> <cast-file> [-o output.mp3] [--pause MS] [--engine auto|drama3|chatterbox] [--redo LINES] [--auto|--cpu|--mps|--cuda]"
      echo ""
      echo "Script format: [CHARACTER] Line of dialogue or narration. [CHARACTER:sad] picks a mood."
      echo "Cast file: JSON mapping character names to voice library voices (inworld/Luna),"
      echo "           flat tts-voice names, default, or a .wav path."
      echo "--pause: Silence between speakers in ms (default: 400)"
      echo "--engine: auto uses Drama 3 for cloned voices where it can run, else Chatterbox (default)"
      echo "--redo:  New takes of these lines of the script file (12,40), or of all of them (all)"
      echo "--auto:  The GPU where tts-voice has one set up, else the CPU (default)"
      echo "--cpu:   Use the CPU"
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

# One folder per script file, in the temp folder, which macOS clears after some days without use.
WORKDIR="${STORYTIME_WORKDIR:-}"
if [[ -z "$WORKDIR" ]]; then
  WORKDIR="${TMPDIR:-/tmp}"
  WORKDIR="${WORKDIR%/}/storytime-$("${PY[@]}" -c 'import hashlib,os,re,sys; p=os.path.realpath(sys.argv[1]); print(re.sub(r"[^A-Za-z0-9]+","-",os.path.basename(p))[:40]+"-"+hashlib.sha1(p.encode()).hexdigest()[:8])' "$SCRIPT_FILE" | tr -d '\r')"
fi
mkdir -p "$WORKDIR"
WORKDIR="$(cd "$WORKDIR" && pwd)"
# Git Bash on Windows converts /tmp paths in arguments but not inside the concat
# list, so native ffmpeg could not open the clips. A C:/... path works for both.
if command -v cygpath >/dev/null 2>&1; then WORKDIR="$(cygpath -m "$WORKDIR")"; fi
# The engine is part of a clip's name, so another engine never reuses these clips. With none
# named, it is the one tts-voice would pick; a tts-voice that cannot say leaves it at auto.
ENGINE_NAME="${ENGINE_FLAG#--engine }"
if [[ -z "$ENGINE_NAME" || "$ENGINE_NAME" == auto ]]; then
  ENGINE_NAME="$("$TTS" --which-engine 2>/dev/null </dev/null | head -n 1 | tr -d '\r' | cut -d' ' -f1 || true)"
  case "$ENGINE_NAME" in drama3|chatterbox) ;; *) ENGINE_NAME=auto ;; esac
fi

# ── Generate silence file ─────────────────────────────────────────
PAUSE_SEC=$("${PY[@]}" -c "print($PAUSE_MS / 1000.0)")
ffmpeg -y -f lavfi -i anullsrc=r=44100:cl=mono -t "$PAUSE_SEC" -q:a 9 "$WORKDIR/pause.mp3" 2>/dev/null

# ── Plan the story: one batch job per line ───────────────────────
echo "🎬 Rendering story..." >&2
CLIP_NUM=$("${PY[@]}" "$SCRIPT_DIR/story_jobs.py" "$SCRIPT_FILE" "$CAST_FILE" "$WORKDIR" --catalog "$CATALOG" --engine "$ENGINE_NAME" ${REDO:+--redo "$REDO"})

if [[ "$CLIP_NUM" -eq 0 ]]; then
  echo "Error: No lines found in script" >&2
  exit 1
fi

# ── Render every line in one batch, so the model loads once ──────
# The batch's own errors show on stderr. What decides the next step is which clips exist.
BATCH_STATUS=0
"$TTS" --batch "$WORKDIR/jobs.jsonl" $DEVICE_FLAG $ENGINE_FLAG >"$WORKDIR/batch.out" </dev/null || BATCH_STATUS=$?
if [[ $BATCH_STATUS -ne 0 ]]; then
  grep '"status": "error"' "$WORKDIR/batch.out" | sed 's/^/  batch: /' >&2 || true
fi
D3=$(grep -c '"engine": "drama3"' "$WORKDIR/batch.out" || true)
CB=$(grep -c '"engine": "chatterbox"' "$WORKDIR/batch.out" || true)
echo "  engines: Drama 3 $D3 clips, Chatterbox $CB" >&2

# ── List the clips, rendering alone any the batch did not make ───
# That covers a tts-voice with no --batch and a batch that stopped partway.
CONCAT_LIST="$WORKDIR/concat.txt"
> "$CONCAT_LIST"
ALONE=0
while IFS=$'\x1f' read -r CLIP_PATH REF TEXT; do
  if [[ ! -s "$CLIP_PATH" ]]; then
    ALONE=$((ALONE + 1))
    if [[ $ALONE -eq 1 ]]; then
      echo "  note: the batch (exit $BATCH_STATUS) left clips unmade; rendering them one line at a time" >&2
    fi
    echo "  alone: ${TEXT:0:60}..." >&2
    if [[ -n "$REF" ]]; then
      "$TTS" "$TEXT" --ref "$REF" $DEVICE_FLAG $ENGINE_FLAG -o "$CLIP_PATH" >/dev/null </dev/null
    else
      "$TTS" "$TEXT" --voice default $DEVICE_FLAG -o "$CLIP_PATH" >/dev/null </dev/null
    fi
  fi
  echo "file '$CLIP_PATH'" >> "$CONCAT_LIST"
  echo "file '$WORKDIR/pause.mp3'" >> "$CONCAT_LIST"
done < "$WORKDIR/plan.txt"

# ── Stitch all clips with ffmpeg ──────────────────────────────────
echo "🎬 Stitching $CLIP_NUM clips..." >&2
if ! ffmpeg -y -loglevel error -f concat -safe 0 -i "$CONCAT_LIST" -c:a libmp3lame -q:a 2 "$OUTPUT"; then
  echo "Error: ffmpeg stitching failed (list: $CONCAT_LIST)" >&2
  exit 1
fi

if [[ -s "$OUTPUT" ]]; then
  "${PY[@]}" "$SCRIPT_DIR/story_jobs.py" --finish "$WORKDIR" || true
  echo "✅ Done! $CLIP_NUM clips → $OUTPUT" >&2
  echo "  clips kept in $WORKDIR: run again after a change and only the changed lines render" >&2
  echo "$OUTPUT"
  exit 0
fi

echo "Error: ffmpeg stitching failed" >&2
exit 1
