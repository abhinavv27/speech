# Aster

**Learn. Grow. Belong.** An accessibility workspace for communication and learning.

The product is being built in phases. Aster is a working product name.

## Phase 1 — Accessible workspace foundation (complete)

- Vite, React 18, and TypeScript application shell with responsive navigation.
- Live interpreter workspace with browser speech recognition, editable transcript, language selection, and reviewed demo phrase matching.
- Dost Teacher/Friend workspace shell.
- Text/Markdown document reader with browser text-to-speech.
- Voice dictation workspace with text export.
- Keyboard shortcuts, focus indicators, reduced-motion support, and honest prototype disclosures.

## Phase 2 — Local system-audio transcription (complete)

- Local FastAPI service bound to `127.0.0.1` with a loopback-only WebSocket feed.
- Windows playback-device discovery and WASAPI loopback capture.
- Faster-Whisper transcription on the local machine using the `base` multilingual model with CPU `int8` inference.
- The interpreter can select browser microphone or local system audio. Transcript text remains in the app session and is not uploaded by this service.

Start the service in a separate PowerShell window with `.\run-backend.ps1`. The first run creates `.venv`, installs the local requirements, and Faster-Whisper downloads its model when the first capture starts.

## Phase 3 — 3D avatar and sign-content review gate (complete)

- Three.js/React Three Fiber neutral 3D stage with a lightweight idle pose.
- Typed sign-clip metadata for dialect, meaning, consent, asset digest, license, keyframes, non-manual markers, and review decisions.
- Playback approval requires both a Deaf ISL signer and an ISL interpreter, plus consent, a redistributable asset license, a valid digest, and valid keyframe bounds.
- The playable catalog is intentionally empty; the four visible phrase mappings are illustrative text only. See [the ISL content review guide](docs/isl-content-review.md).

## Current limits

The phrase matcher covers four demo phrases. Browser speech recognition availability depends on browser support and may use a browser-managed speech service; choose local system audio for local Faster-Whisper transcription. The 3D figure is a neutral pose, not a signing avatar. No ISL sign clips are shipped until review and licensing are in place. Dost is not yet connected to an AI provider. PDF/PPTX parsing and sign-to-speech are future phases. Aster is not an interpreter and is not a substitute for one.

## Run locally

Requirements: Node.js 22.12 or newer.

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. Browser microphone access works on `localhost` or HTTPS and requires permission. To create the production bundle, run `npm run build`.

## Roadmap

1. **Workspace foundation:** accessible Vite/React app and local browser capabilities. Complete.
2. **Desktop speech pipeline:** Windows system-audio capture, local FastAPI service, live transcription, clear capture state, and session controls. Complete.
3. **ISL content and avatar:** versioned, provenance-tracked signs reviewed with Deaf ISL contributors; real avatar playback only for reviewed content. Review gate and 3D stage complete; assets pending community review.
4. **Dost and accessible documents:** secured AI service integration, structured PDF/PPTX extraction, and age/language-aware tutor behavior.
5. **Sign-to-speech:** webcam capture, consented ISL dataset process, recognition with signer-independent evaluation, editable text, local speech, and virtual microphone integration.
6. **Release readiness:** accessibility review, privacy controls, performance measurement, Windows packaging, and community evaluation.

Translation quality and sign recognition must be evaluated with Deaf ISL signers. A model score or latency target alone does not establish that a translation is correct or understandable.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). All contributions are subject to the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

This project is offered under the MIT License. See [LICENSE](LICENSE).
