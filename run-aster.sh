#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
command -v node >/dev/null 2>&1 || { echo 'Node.js 22.12+ is required.' >&2; exit 1; }
command -v npm >/dev/null 2>&1 || { echo 'npm is required.' >&2; exit 1; }
if [[ ! -d "$ROOT/node_modules" ]]; then (cd "$ROOT" && npm ci); fi
"$ROOT/run-backend.sh" &
BACKEND_PID=$!
cleanup() { kill "$BACKEND_PID" 2>/dev/null || true; }
trap cleanup EXIT INT TERM
sleep 2
if command -v xdg-open >/dev/null 2>&1; then xdg-open http://127.0.0.1:5173 >/dev/null 2>&1 || true
elif command -v open >/dev/null 2>&1; then open http://127.0.0.1:5173 || true
fi
cd "$ROOT"
npm run dev
