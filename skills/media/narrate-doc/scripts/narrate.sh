#!/usr/bin/env bash
# Run narrate.py with the Python environment that holds its document readers.
# Python: $NARRATE_DOC_PYTHON, else ~/.venvs/narrate-doc.
# Speech comes from the tts-voice skill beside this one ($NARRATE_DOC_TTS overrides its script),
# cloned from the voice library ($VOICE_LIBRARY, default ~/.config/voice-kit).
# `narrate.sh --check` reports what is missing and exits.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

py="${NARRATE_DOC_PYTHON:-$HOME/.venvs/narrate-doc/bin/python}"
if [ ! -x "$py" ]; then
  echo "narrate-doc: no Python environment at $py. Set NARRATE_DOC_PYTHON, or create one:" >&2
  echo "  uv venv --python 3.12 ~/.venvs/narrate-doc" >&2
  echo "  uv pip install --python ~/.venvs/narrate-doc/bin/python -r $here/../requirements.txt" >&2
  exit 2
fi
if ! command -v ffmpeg >/dev/null; then
  echo "narrate-doc: ffmpeg not found (macOS: brew install ffmpeg)" >&2
  exit 2
fi

if [ "${1:-}" = "--check" ]; then
  missing="$("$py" -I -c '
import importlib.util
mods = {"numpy": "numpy", "soundfile": "soundfile", "bs4": "beautifulsoup4", "markdown_it": "markdown-it-py",
        "mammoth": "mammoth", "pymupdf4llm": "pymupdf4llm"}
print(" ".join(p for m, p in mods.items() if importlib.util.find_spec(m) is None))
')"
  if [ -n "$missing" ]; then
    echo "narrate-doc: $py is missing: $missing" >&2
    echo "  uv pip install --python $py -r $here/../requirements.txt" >&2
    exit 2
  fi
  tts="${NARRATE_DOC_TTS:-$here/../../tts-voice/scripts/tts-voice.sh}"
  if [ ! -f "$tts" ]; then
    echo "narrate-doc: tts-voice not found at $tts. Install the tts-voice skill beside this one, or set NARRATE_DOC_TTS" >&2
    exit 2
  fi
  repo="${CHATTERBOX_REPO:-$HOME/wrk/opc/resemble-ai-chatterbox}"
  cpy="${CHATTERBOX_PYTHON:-$repo/.venv/bin/python}"
  if [ ! -x "$cpy" ]; then
    echo "narrate-doc: no Chatterbox environment at $cpy. Set it up as the tts-voice skill describes" >&2
    exit 2
  fi
  voice="$("$py" -I "$(dirname "$tts")/voice_library.py" path "${NARRATE_DOC_VOICE:-inworld/Rosalind}")" || {
    echo "narrate-doc: the default narrator is not in the voice library. Make it with the voice-kit skill, or pass --voice" >&2
    exit 2
  }
  echo "narrate-doc: ready ($py, $(ffmpeg -version | head -1 | cut -d' ' -f1-3), Chatterbox $cpy, narrator $voice)"
  exit 0
fi

exec "$py" "$here/narrate.py" "$@"
