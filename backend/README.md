# Local speech service

The service is an optional Windows companion for local playback loopback capture and Faster-Whisper transcription.

## Start

From the repository root in PowerShell:

```powershell
.\run-backend.ps1
```

On first launch, the script creates `.venv` and installs `backend/requirements.txt`. The first system-audio session downloads the Faster-Whisper `base` model into the standard local model cache. The model runs on CPU with `int8` compute by default.

Run the frontend separately using `npm run dev`. It talks only to `127.0.0.1:8765`.

## API

- `GET /api/health`: local service status.
- `GET /api/audio/devices`: available playback devices.
- `POST /api/session/start`: start loopback capture (`language`: `auto`, `en`, or `hi`; optional `device_id`).
- `POST /api/session/stop`: stop the current capture.
- `WS /ws/session`: status, errors, and cumulative transcript events.

## Data handling

The service binds to loopback and accepts browser requests only from the local Vite origins. Audio buffers and transcript state are held in process memory during a session. This service has no recording, upload, persistence, or authentication features. Aster shows an explicit system-audio disclosure and the user must start capture.

The bundled `base` model and two-second chunks are a prototype tradeoff. Measure latency and recognition quality on target PCs and noisy meeting audio before making performance claims. The service transcribes speech; it does not translate to ISL.
