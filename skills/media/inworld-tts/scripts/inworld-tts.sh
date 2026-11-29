#!/usr/bin/env bash
# Entry point kept for callers that use the old script name. All logic is in inworld_tts.py.
set -euo pipefail
exec python3 "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/inworld_tts.py" "$@"
