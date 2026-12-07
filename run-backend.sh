#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PYTHON_BIN="${PYTHON:-python3}"
command -v "$PYTHON_BIN" >/dev/null 2>&1 || { echo 'Python 3.11+ is required.' >&2; exit 1; }
if [[ ! -x "$ROOT/.venv/bin/python" ]]; then "$PYTHON_BIN" -m venv "$ROOT/.venv"; fi
"$ROOT/.venv/bin/python" -m pip install -r "$ROOT/backend/requirements.txt"
cd "$ROOT"
if [[ -f "$ROOT/.env" ]]; then
  exec "$ROOT/.venv/bin/uvicorn" backend.app.main:app --host 127.0.0.1 --port 8765 --env-file "$ROOT/.env"
else
  exec "$ROOT/.venv/bin/uvicorn" backend.app.main:app --host 127.0.0.1 --port 8765
fi
