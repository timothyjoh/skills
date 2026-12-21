#!/usr/bin/env bash
set -euo pipefail

# tts-voice.sh
# Local text-to-speech with zero-shot voice cloning, using the chatterbox-tts
# pip package (ResembleAI Chatterbox) in a local venv. A "voice" is a reference WAV
# in the voice library ($VOICE_LIBRARY, cataloged by voice_library.py beside this
# script): --voice NAME or SOURCE/NAME, with --emotion picking that voice's reference
# for a mood. Flat NAME.wav files in $CHATTERBOX_VOICES_DIR still work. --voice default
# uses the model's built-in voice.
# Synthesis runs through chatterbox-run.py beside this script, which loads the
# model once per call, so --batch renders many lines for one model load.

usage() {
  cat <<'USAGE'
Usage:
  tts-voice.sh "text" [--voice NAME|SOURCE/NAME|default] [--emotion E] [--ref <wav>] [--format mp3|wav] [--auto|--cpu|--mps|--cuda] [-o <path>]
               [--exaggeration N] [--cfg N] [--temperature N] [--seed N] [--short auto|carrier|raw]
  tts-voice.sh --batch <jobs.json> [--auto|--cpu|--mps|--cuda] [--force] [--short auto|carrier|raw]
  tts-voice.sh --list-voices

Defaults:
  --voice default
  --emotion neutral    (which of the voice's references to clone from)
  --format mp3
  --auto               (the GPU when this machine has one set up, else the CPU: --cuda where a
                        CUDA venv exists, --mps on Apple Silicon, --cpu otherwise. A GPU that
                        cannot load the model or fails its first clip hands the run to the CPU.
                        CHATTERBOX_DEVICE=cpu|mps|cuda|auto changes this default.)
  --exaggeration 0.5   (0.25 to 2.0; higher adds energy and speeds delivery)
  --cfg 0.5            (lower it to 0.3 when exaggeration is 0.7 or more, to keep pacing natural)
  --temperature 0.8
  --seed               (none; set one to make a take repeatable)
  --short auto         (a line of one or two words is said at the end of a carrier sentence
                        and cut out, since Chatterbox garbles them alone; carrier forces it,
                        raw turns it off)

Batch:
  jobs.json is a JSON array or JSON Lines of {"text", "out", "ref", "exaggeration",
  "cfg_weight", "temperature", "seed", "short"}; only text and out are required. Jobs whose
  out already exists are skipped unless --force. Prints one JSON line per job.

Environment:
  CHATTERBOX_REPO        checkout holding generate.py and a .venv with chatterbox-tts
                         (default: ~/wrk/opc/resemble-ai-chatterbox)
  CHATTERBOX_PYTHON      Python with chatterbox-tts (default: $CHATTERBOX_REPO/.venv/bin/python)
  CHATTERBOX_CUDA_PYTHON Python that --cuda uses instead, in a venv with a GPU build of PyTorch
                         (default: $CHATTERBOX_REPO/.venv-cuda when it exists, else CHATTERBOX_PYTHON)
  CHATTERBOX_FLOW_FP32   set to 1 to keep the --cuda decoder in full precision (slower)
  CHATTERBOX_DEVICE      the device when no device option is given (default: auto)
  VOICE_LIBRARY          the voice library root, <source>/<voice>/<emotion>.wav
                         (default: ~/.config/voice-kit)
  CHATTERBOX_VOICES_DIR  a flat folder of NAME.wav references, checked first for a plain
                         --voice NAME with no --emotion (default: ~/wrk/tts-voice-samples/_supercuts)

Notes:
  - First run downloads model weights from Hugging Face (one time, a few GB).
  - --mps uses Apple Silicon GPU acceleration; --cpu always works.
  - --cuda uses an NVIDIA GPU, or an AMD GPU when the venv holds a ROCm build of PyTorch
    (ROCm reports itself as cuda). It can have its own venv because AMD's ROCm build is
    unusably slow on CPU.
  - A device named outright never falls back: --cuda fails with a clear error when PyTorch
    sees no such GPU. Only --auto (the default) falls back to the CPU, and says so on stderr.
USAGE
}

REPO="${CHATTERBOX_REPO:-$HOME/wrk/opc/resemble-ai-chatterbox}"
VENV_PY="${CHATTERBOX_PYTHON:-$REPO/.venv/bin/python}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUNNER="$SCRIPT_DIR/chatterbox-run.py"

# --cuda runs in its own venv when there is one: a GPU build of PyTorch can be far slower on
# CPU than the stock build (AMD's ROCm wheels are), so one venv cannot always serve both.
CPU_PY="$VENV_PY"
cuda_python() {
  local cand
  for cand in "${CHATTERBOX_CUDA_PYTHON:-}" "$REPO/.venv-cuda/bin/python" "$REPO/.venv-cuda/Scripts/python.exe"; do
    if [[ -n "$cand" && -x "$cand" ]]; then echo "$cand"; return 0; fi
  done
  return 1
}

# Turn the asked-for device into the one to run on, and pick its Python. auto takes the GPU
# this machine has set up and may fall back to the CPU; a device named outright may not.
FALLBACK=()
pick_device() {
  local asked="$1" py
  case "$asked" in auto|cpu|mps|cuda) ;; *) echo "Unknown device: $asked (auto|cpu|mps|cuda)" >&2; exit 2 ;; esac
  DEVICE="$asked"
  if [[ "$asked" == "auto" ]]; then
    if py="$(cuda_python)"; then
      DEVICE="cuda"; FALLBACK=(--device-fallback)
    elif [[ "$(uname -s)" == "Darwin" && "$(uname -m)" == "arm64" ]]; then
      DEVICE="mps"; FALLBACK=(--device-fallback)
    else
      DEVICE="cpu"
    fi
    if [[ "$DEVICE" != "cuda" && -n "${CHATTERBOX_CUDA_PYTHON:-}" ]]; then
      echo "note: CHATTERBOX_CUDA_PYTHON is not an executable ($CHATTERBOX_CUDA_PYTHON); not using cuda" >&2
    fi
  fi
  if [[ "$DEVICE" == "cuda" ]]; then
    if [[ -n "${CHATTERBOX_CUDA_PYTHON:-}" && ! -x "$CHATTERBOX_CUDA_PYTHON" ]]; then
      echo "CHATTERBOX_CUDA_PYTHON is not an executable: $CHATTERBOX_CUDA_PYTHON" >&2; exit 3
    fi
    if py="$(cuda_python)"; then VENV_PY="$py"; fi
  fi
}

need_venv() {
  if [[ ! -x "$VENV_PY" ]]; then
    echo "Missing venv: $VENV_PY" >&2
    echo "Expected chatterbox-tts installed in a venv at: $REPO/.venv (override with CHATTERBOX_REPO or CHATTERBOX_PYTHON)" >&2
    exit 3
  fi
}

# Run the runner with the model's warnings and progress bars kept aside unless it fails.
run_jobs() {
  local log status
  log="$(mktemp "${TMPDIR:-/tmp}/tts-voice-XXXXXX")"
  status=0
  "$VENV_PY" "$RUNNER" "$@" 2>"$log" || status=$?
  if [[ $status -eq 3 ]] && grep -q '^device-fallback: ' "$log"; then
    grep '^device-fallback: ' "$log" | tail -n 1 | cut -c1-400 >&2
  elif [[ $status -ne 0 ]]; then
    echo "Synthesis failed. Output from chatterbox-run.py:" >&2
    tail -n 40 "$log" >&2
  fi
  rm -f "$log"
  return $status
}

# Render on $DEVICE. Under auto, a GPU that could not render (runner exit 3, nothing reported
# yet) hands the same jobs to the CPU and its own venv.
render() {
  local status=0
  run_jobs --device "$DEVICE" ${FALLBACK[@]+"${FALLBACK[@]}"} "$@" || status=$?
  if [[ $status -eq 3 && ${#FALLBACK[@]} -gt 0 ]]; then
    echo "note: $DEVICE could not render (reason above); falling back to cpu" >&2
    DEVICE="cpu"; FALLBACK=(); VENV_PY="$CPU_PY"
    need_venv
    status=0
    run_jobs --device cpu "$@" || status=$?
  fi
  return $status
}
LIBRARY="${VOICE_LIBRARY:-$HOME/.config/voice-kit}"
VOICES_DIR="${CHATTERBOX_VOICES_DIR:-$HOME/wrk/tts-voice-samples/_supercuts}"
# python3 where it works; on Windows, where python3 is often only the Store
# stub, the py launcher.
if command -v python3 >/dev/null 2>&1 && python3 -c '' >/dev/null 2>&1; then PY=(python3)
elif command -v py >/dev/null 2>&1; then PY=(py -3)
else PY=(python); fi
CATALOG=("${PY[@]}" "$SCRIPT_DIR/voice_library.py")

if [[ $# -lt 1 ]]; then usage; exit 1; fi
case "${1:-}" in
  -h|--help) usage; exit 0 ;;
  --list-voices)
    echo "default"
    VOICE_LIBRARY="$LIBRARY" "${CATALOG[@]}" list "${@:2}"
    # The flat voices folder, when it sits outside the library (the library lists its own).
    if [[ -d "$VOICES_DIR" && "$(cd "$(dirname "$VOICES_DIR")" && pwd)" != "$(cd "$LIBRARY" 2>/dev/null && pwd)" ]]; then
      echo "flat folder $VOICES_DIR (neutral only):" >&2
      for f in "$VOICES_DIR"/*.wav; do
        [[ -e "$f" ]] || continue
        n="$(basename "$f" .wav)"; echo "${n%-supercut}"
      done | sort -u
    fi
    exit 0 ;;
  --batch)
    [[ $# -ge 2 ]] || { usage; exit 2; }
    JOBS="$2"; shift 2
    BDEVICE="${CHATTERBOX_DEVICE:-auto}"; FORCE=(); BSHORT="auto"
    while [[ $# -gt 0 ]]; do
      case "$1" in
        --short) BSHORT="$2"; shift 2 ;;
        --auto|--cpu|--mps|--cuda) BDEVICE="${1#--}"; shift ;;
        --force) FORCE=(--force); shift ;;
        *) echo "Unknown arg for --batch: $1" >&2; exit 2 ;;
      esac
    done
    [[ "$JOBS" == "-" || -f "$JOBS" ]] || { echo "Jobs file not found: $JOBS" >&2; exit 6; }
    pick_device "$BDEVICE"
    need_venv
    render --jobs "$JOBS" --short "$BSHORT" ${FORCE[@]+"${FORCE[@]}"} || exit 7
    exit 0 ;;
esac

TEXT="$1"; shift
VOICE="default"; EMOTION=""; REF=""; FORMAT="mp3"; DEVICE="${CHATTERBOX_DEVICE:-auto}"; OUTPUT=""
EXAG="0.5"; CFG="0.5"; TEMPERATURE="0.8"; SEED=""; SHORT="auto"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --voice) VOICE="$2"; shift 2 ;;
    --emotion) EMOTION="$2"; shift 2 ;;
    --ref) REF="$2"; shift 2 ;;
    --format) FORMAT="$2"; shift 2 ;;
    --auto|--cpu|--mps|--cuda) DEVICE="${1#--}"; shift ;;
    -o|--output) OUTPUT="$2"; shift 2 ;;
    --exaggeration) EXAG="$2"; shift 2 ;;
    --cfg) CFG="$2"; shift 2 ;;
    --temperature) TEMPERATURE="$2"; shift 2 ;;
    --seed) SEED="$2"; shift 2 ;;
    --short) SHORT="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown arg: $1" >&2; usage; exit 2 ;;
  esac
done

pick_device "$DEVICE"
need_venv

# Resolve --voice to a reference WAV unless --ref was given explicitly: a plain NAME with
# no --emotion checks the flat voices folder first, then the library catalog decides.
if [[ -z "$REF" && "$VOICE" != "default" ]]; then
  if [[ -z "$EMOTION" && "$VOICE" != */* ]]; then
    for cand in "$VOICES_DIR/$VOICE.wav" "$VOICES_DIR/$VOICE-supercut.wav"; do
      if [[ -f "$cand" ]]; then REF="$cand"; break; fi
    done
  fi
  if [[ -z "$REF" ]]; then
    REF="$(VOICE_LIBRARY="$LIBRARY" "${CATALOG[@]}" path "$VOICE" --emotion "${EMOTION:-neutral}")" || exit 4
  fi
elif [[ -n "$EMOTION" && "$VOICE" == "default" && -z "$REF" ]]; then
  echo "--emotion needs --voice NAME (the default voice has no references)" >&2
  exit 2
fi
if [[ -n "$REF" && ! -f "$REF" ]]; then
  echo "Ref wav not found: $REF" >&2
  exit 6
fi

case "$FORMAT" in wav|mp3) ;; *) echo "Unknown format: $FORMAT (mp3|wav)" >&2; exit 5 ;; esac
case "$SHORT" in auto|carrier|raw) ;; *) echo "Unknown --short: $SHORT (auto|carrier|raw)" >&2; exit 2 ;; esac
for n in "$EXAG" "$CFG" "$TEMPERATURE" ${SEED:+"$SEED"}; do
  [[ "$n" =~ ^[0-9]+(\.[0-9]+)?$ ]] || { echo "Not a number: $n" >&2; exit 2; }
done

TS=$(date +%Y%m%d-%H%M%S)
OUT="${OUTPUT:-/tmp/tts-voice-${VOICE}-${TS}.${FORMAT}}"
# The runner picks the format from the extension; render beside a path without one, then move it.
RENDER="$OUT"
[[ "$OUT" == *."$FORMAT" ]] || RENDER="$(mktemp "${TMPDIR:-/tmp}/tts-voice-out-XXXXXX").$FORMAT"
JOB="$(mktemp "${TMPDIR:-/tmp}/tts-voice-job-XXXXXX")"
TEXT="$TEXT" OUT="$RENDER" REF="$REF" EXAG="$EXAG" CFG="$CFG" TEMPERATURE="$TEMPERATURE" SEED="$SEED" SHORT="$SHORT" "$VENV_PY" -I -c '
import json, os
e = os.environ
job = {"text": e["TEXT"], "out": e["OUT"], "exaggeration": float(e["EXAG"]),
       "cfg_weight": float(e["CFG"]), "temperature": float(e["TEMPERATURE"]), "short": e["SHORT"]}
if e["REF"]: job["ref"] = e["REF"]
if e["SEED"]: job["seed"] = int(e["SEED"])
print(json.dumps(job))' >"$JOB"
status=0
render --jobs "$JOB" --force >/dev/null || status=$?
rm -f "$JOB"
[[ $status -eq 0 ]] || exit 7
[[ "$RENDER" == "$OUT" ]] || mv "$RENDER" "$OUT"
echo "$OUT"
