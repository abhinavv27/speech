# Developer guide

## Architecture

- `src/`: React 18 + TypeScript + Vite single-page workspace.
- `src/content/isl/`: clip metadata schema and playback approval rules.
- `backend/app/main.py`: loopback-only FastAPI API and WebSocket.
- `backend/app/services/audio_session.py`: OS audio capture and local Faster-Whisper.
- `backend/app/services/documents.py`: in-memory PDF/PPTX extraction and optional local OCR.
- `backend/app/services/ai.py`: Gemini proxy; API credentials remain server-side.
- `tools/speech_eval/`: speech WER/latency benchmark and experimental signer-independent sequence model.

## Development

```sh
npm ci
npm run dev
```

In another terminal, run `./run-backend.sh` on macOS/Linux or `./run-backend.ps1` on Windows. Frontend and service communicate over loopback HTTP/WebSocket. The service accepts only the local Vite origins for its browser endpoints.

## Adding an ISL sign

Follow `docs/isl-content-review.md`. Add a licensed asset under `public/assets/isl/`, calculate SHA-256, add metadata in the approved catalog, and include a caption/transcript. Playback requires recorded consent, redistribution rights, and Deaf signer plus interpreter approval. Never use a machine-generated guess to populate the catalog.

## Evaluation and privacy

Keep participant data under ignored `private-eval/`; see `tools/speech_eval/README.md` and `data/isl/README.md`. Hold out speakers/signers as groups, preserve an untouched test set, record conditions, and publish only aggregates authorized by consent. Never commit `.env`, raw recordings, exported landmarks, or reports with transcript content.

## Build and diagnose

- Frontend: `npm run build`
- Python syntax: `.venv/bin/python -m compileall backend/app tools/speech_eval` (Windows: `.venv\Scripts\python.exe ...`)
- Service health: `GET /api/health`; interactive API schema at `/docs` on localhost.

The production avatar bundle currently exceeds Vite's 500 KB warning threshold. Keep new heavy vision/model dependencies lazy-loaded and inspect bundle output when changing the UI.
