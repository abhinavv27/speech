# User guide

## Quick start

- Windows: `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\run-aster.ps1`
- macOS/Linux: `./run-aster.sh` (make executable once with `chmod +x run-aster.sh run-backend.sh`)

The first run installs dependencies and the first local transcription downloads the selected Whisper model. Open the displayed `http://127.0.0.1:5173` address.

## Speech transcription

1. Choose browser microphone or local system audio.
2. For local system audio, select the playback/monitor device, language, and Whisper size. Larger models need more memory and can take longer.
3. Start listening and review the transcript. The token-score estimate is not a verified probability or WER; chunk latency is local capture-to-decode timing, not end-to-end meeting latency.
4. Edit and clear transcripts as needed. Audio is not persisted by this service.

## Dost and documents

Dost requires your own Gemini API key in ignored `.env`. Text is sent to Google only after you press Send or Simplify. Do not submit sensitive information. PDF/PPTX extraction runs locally. OCR requires a separate Tesseract installation and English/Hindi data.

## Camera and ISL research

Camera preview and landmark collection are optional. The preview does not recognize ISL. Landmark export requires consent confirmation and should be protected as sensitive data. Do not use the experimental model as an interpreter or for high-stakes communication.

## Troubleshooting

- Backend health: open `http://127.0.0.1:8765/api/health`.
- No system audio: confirm OS audio permissions and select a playback monitor/loopback device.
- Camera unavailable: use localhost/HTTPS and grant browser permission.
- Dost not configured: copy `.env.example` to `.env`, add a key, restart the backend.
- Tesseract unavailable: PDF text extraction still works; scanned pages produce an install warning.
