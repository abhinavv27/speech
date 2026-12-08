<div align="center">

# Aster

### Learn. Grow. Belong.

An accessibility workspace for communication and learning, shaped around text, voice, Indian Sign Language research, and accessible documents.

[![Build](https://github.com/abhinavv27/speech/actions/workflows/static.yml/badge.svg?branch=main)](https://github.com/abhinavv27/speech/actions/workflows/static.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![React 18](https://img.shields.io/badge/React-18-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![Python 3.11+](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)

[Features](#what-you-can-do) · [Quick start](#quick-start) · [Architecture](#how-it-works) · [Status and limitations](#what-is-and-is-not-implemented) · [Roadmap](docs/implementation-roadmap.md) · [Contributing](CONTRIBUTING.md)

</div>

---

## About

Aster is an early-stage accessibility project exploring ways to make everyday communication and learning more flexible. It combines a browser workspace with an optional local speech service. The project is being built in phases, with privacy, accessible interaction, and review by Deaf ISL contributors treated as core requirements.

The goal is to support communication choices—not to make people adapt to a single way of using technology.

## What you can do

| Workspace | Available now | Important limitation |
|---|---|---|
| **Speech interpreter** | Transcribe browser speech where supported, or capture selected system playback locally with Faster-Whisper. Choose a language, model size, and playback device. | Transcription is not translation. Four demo phrases map to illustrative text tokens only; they are not ISL glosses. |
| **Dost tutor** | Ask questions in Teacher or Friend mode, with English, Hindi, or Hinglish responses and child, teen, or adult answer styles. | Requires your own Gemini API key. Responses can be wrong and should be checked. |
| **Accessible library** | Read text, Markdown, PDF, and PPTX content; ask Dost to simplify selected text; listen with browser text-to-speech. | PDF/PPTX extraction runs locally. Scanned-page OCR needs a separate Tesseract installation and language data. |
| **Voice studio** | Dictate, edit, copy, and download notes using browser speech recognition. | Browser support varies; recognition may use a browser-managed service. |
| **Sign input research preview** | Preview the camera and draw MediaPipe hand landmarks. With consent, collect a short, bounded landmark sequence for research. | This does not recognize ISL. There is no sign classifier or automatic sign-to-speech. |
| **Signing avatar** | View a neutral 3D avatar stage and inspect the reviewed-clip workflow. | The avatar is a placeholder, not a signing avatar. No approved ISL clips are currently shipped. |
| **Live communication** | Compose and queue editable messages and use browser speech output. | Aster does not route audio into Meet, Zoom, or Teams as a virtual microphone. |

## Quick start

### Requirements

- Node.js 22.12 or newer and npm
- Python 3.11 or newer for the local service, document extraction, and local speech transcription
- A modern browser

Clone the repository and change into it:

```bash
git clone https://github.com/abhinavv27/speech.git
cd speech
```

### Start the full app

From the repository root, run the launcher for your operating system:

**Windows PowerShell**

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\run-aster.ps1
```

**macOS or Linux**

```bash
chmod +x run-aster.sh run-backend.sh  # first run only
./run-aster.sh
```

The launcher installs frontend and Python dependencies as needed, starts the local service and Vite development server, and opens `http://127.0.0.1:5173`. The first system-audio session downloads the selected Faster-Whisper model; this may take time and disk space.

### Enable Dost

Gemini is optional. To enable Dost chat and document simplification:

1. Copy `.env.example` to `.env` in the repository root.
2. Add your Google AI Studio key as `GEMINI_API_KEY`.
3. Restart the local service.

```env
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

The `.env` file is ignored by Git. Never commit API keys. User-submitted chat or document text is sent to Google Gemini when the user selects **Send** or **Simplify**. Avoid sending sensitive information.

### Run only the frontend

```bash
npm ci
npm run dev
```

Browser-only pages can run without the Python service, but local system-audio capture, Dost, and PDF/PPTX parsing need the backend.

To build the frontend bundle locally, run `npm run build`.

## How it works

```mermaid
flowchart LR
    Browser[React + TypeScript browser app]
    LocalAPI[FastAPI service on 127.0.0.1]
    Whisper[Faster-Whisper on this device]
    Docs[Local PDF/PPTX extraction]
    Gemini[Google Gemini API]
    MediaPipe[MediaPipe runtime and model CDN]

    Browser -->|selected system playback audio| LocalAPI
    LocalAPI --> Whisper
    Whisper -->|transcript over local WebSocket| Browser
    Browser -->|PDF/PPTX file| LocalAPI
    LocalAPI --> Docs
    Browser -->|submitted chat or simplification text| LocalAPI
    LocalAPI -->|user-triggered request| Gemini
    Browser -.->|downloads hand tracking runtime/model| MediaPipe
```

### Main technologies

- **Frontend:** React 18, TypeScript, Vite, Three.js, React Three Fiber, and Lucide icons
- **Local API:** Python, FastAPI, and WebSockets
- **Speech:** Faster-Whisper with CPU `int8` inference and SoundCard loopback capture
- **Documents:** PyMuPDF and python-pptx; optional local Tesseract OCR
- **Tutor:** Google Gemini through a local API proxy, enabled only with a user-provided key
- **Hand landmarks:** MediaPipe Tasks Vision in the browser; runtime and model are loaded from public CDNs

The local service binds to loopback (`127.0.0.1:8765`). It is a development service, not a hardened or authenticated production server. Do not expose it to a network.

## What is and is not implemented

The repository includes working browser and local-service components, but it does **not** yet provide end-to-end ISL translation. In particular:

- Speech recognition produces a transcript; it does not convert sentences into ISL.
- The phrase examples and displayed tokens are illustrative interface behavior, not verified signs.
- The 3D figure is a neutral pose. The playable, reviewed sign-clip catalog is intentionally empty.
- Hand landmark tracking identifies hand points; there is no ISL gesture classifier or sign accuracy result.
- Aster does not create a virtual microphone or claim compatibility with meeting applications.
- No latency, transcription accuracy, sign accuracy, or WCAG conformance claim is made without reproducible evaluation.

See the [phased implementation plan](docs/implementation-roadmap.md) and [current limitations](docs/user-guide.md) for details.

## Privacy and accessibility

- **System audio:** captured and transcribed locally by the optional service. The service does not intentionally upload or persist audio or transcripts.
- **Browser speech recognition:** behavior depends on the browser and may use a browser-managed remote service. Use local system-audio mode when local transcription is needed and supported.
- **Documents:** PDF/PPTX extraction happens locally. Document text is sent to Gemini only after the user requests simplification.
- **Camera:** frames are processed in the browser. Research landmark samples are collected only after consent confirmation, held in memory, bounded to 300 frames, and exported only by the user. Treat exports as sensitive data.
- **Third-party downloads:** MediaPipe's runtime and hand model load from public CDNs; network access and vendor SDK metrics may occur.
- **Accessibility:** the app includes keyboard navigation, visible focus, larger text, high contrast, and reduced-motion support. A complete WCAG 2.1 AA audit has not been performed.

More detail: [data flow and audit checklist](docs/accessibility/audit-and-data-flow.md), [ISL content review guide](docs/isl-content-review.md), and [cross-platform setup](docs/desktop/cross-platform.md).

## Roadmap

1. Improve speech-session diagnostics and local capture reliability.
2. Collect reproducible, consented speech evaluation data across the supported language cohorts.
3. Work with Deaf ISL signers and qualified interpreters to review a small licensed sign-clip set.
4. Develop sign recognition as a separate research track with signer-held-out evaluation and uncertainty handling.
5. Package and verify the desktop service and investigate meeting-app audio routing on real devices.
6. Complete accessibility and privacy audits before making conformance claims.

These steps have different dependencies: measurements need consented recordings, sign content needs community review, and platform support needs target-machine validation. The [implementation roadmap](docs/implementation-roadmap.md) defines release checks for each.

## Documentation

- [User guide](docs/user-guide.md)
- [Developer guide](docs/developer-guide.md)
- [Phased implementation plan](docs/implementation-roadmap.md)
- [Cross-platform setup](docs/desktop/cross-platform.md)
- [Windows and meeting audio notes](docs/desktop/windows-and-meeting-audio.md)
- [ISL content review and data collection](docs/isl-content-review.md)
- [Speech evaluation procedure](tools/speech_eval/README.md)
- [Accessibility and data-flow checklist](docs/accessibility/audit-and-data-flow.md)

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and follow the [Code of Conduct](CODE_OF_CONDUCT.md). For ISL content, models, or data, follow the consent, licensing, and Deaf-led review requirements in the project documentation.

## License

This project is distributed under the [MIT License](LICENSE).

---

<div align="center">

**Aster — Learn. Grow. Belong.**

</div>
