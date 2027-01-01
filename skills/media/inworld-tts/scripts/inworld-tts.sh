#!/usr/bin/env bash
# Entry point kept for callers that use the old script name. All logic is in inworld_tts.py.
set -euo pipefail
# python3 where it works; on Windows, where python3 is often only the Store
# stub, the py launcher.
if command -v python3 >/dev/null 2>&1 && python3 -c '' >/dev/null 2>&1; then PY=(python3)
elif command -v py >/dev/null 2>&1; then PY=(py -3)
else PY=(python); fi
exec "${PY[@]}" "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/inworld_tts.py" "$@"
