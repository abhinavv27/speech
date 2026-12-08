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
- Playback-loopback capture through SoundCard on Windows/WASAPI, macOS/CoreAudio, and Linux/PulseAudio where OS/device permissions permit.
- Faster-Whisper transcription on the local machine with selectable `base`, `small`, or `medium` model and CPU `int8` inference; stereo loopback is downmixed to mono for inference.
- The interpreter can select browser microphone or local system audio. Transcript text remains in the app session and is not uploaded by this service.

Start the full stack with `run-aster.ps1` on Windows or `./run-aster.sh` on macOS/Linux. Backend-only launch scripts are also available. The first capture downloads the selected Faster-Whisper model.

## Phase 3 — 3D avatar and sign-content review gate (complete)

- Three.js/React Three Fiber neutral 3D stage with a lightweight idle pose.
- Typed sign-clip metadata for dialect, meaning, consent, asset digest, license, keyframes, non-manual markers, and review decisions.
- Playback approval requires both a Deaf ISL signer and an ISL interpreter, plus consent, a redistributable asset license, a valid digest, and valid keyframe bounds.
- The playable catalog is intentionally empty; the four visible phrase mappings are illustrative text only. See [the ISL content review guide](docs/isl-content-review.md).

## Phase 4 — Dost and accessible documents (complete)

- Dost supports Teacher/Friend modes, English/Hindi/Hinglish, and child/teen/adult answer styles. Gemini requests go through the local backend; chat is not stored by the API request.
- PDF/PPTX text and basic structure are extracted locally (25 MB upload limit, 200 PDF pages, 500 slides). Scanned PDFs use optional local Tesseract OCR when installed with English and Hindi language data; OCR output is marked for review.
- AI document simplification is a separate user action. It sends at most 20,000 characters to Google Gemini; the original file is unchanged.
- Copy `.env.example` to `.env`, add your own Google AI Studio key, and restart `run-backend.ps1` to enable Gemini. `.env` is git-ignored. Never commit API keys.
- Browser speech synthesis can read the extracted or simplified document aloud.

Start with `Copy-Item .env.example .env`, then edit `.env` locally. The backend binds to loopback and serves the browser app from localhost only. Without a key, document parsing still works locally and Gemini actions return a setup message.

## Phase 5 — Sign input prototype (partial)

- Optional camera preview with MediaPipe hand landmarks drawn in the browser. Camera frames are not uploaded by this feature.
- Manual editable text can be read aloud with browser speech synthesis.
- No ISL gesture classifier, alphabet model, prediction stabilizer, or virtual microphone routing is included. Those require consented signer data, Deaf-led evaluation, and a supported audio-device integration. The camera page states these limits before capture.
- The MediaPipe WASM runtime and hand landmark model load from public CDNs; internet access is needed. MediaPipe processes camera frames locally, while its SDK may send usage metrics.

## Accessibility and ISL evaluation

- The sidebar includes persistent high-contrast and larger-text preferences.
- `data/isl/` contains a consent-first metadata template and a signer-separated evaluation plan. It contains no recordings or trained classifier. Keep identity data out of this repository.
- Local Faster-Whisper uses beam search; larger model choices trade speed and memory for possible transcription quality improvements. No accuracy metric is claimed until evaluated against representative audio.

## Current limits

The interpreter currently recognizes four demo phrases and displays illustrative tokens; this is not ISL translation. Browser speech recognition availability depends on browser support and may use a browser-managed speech service; choose local system audio for local Faster-Whisper transcription. The 3D figure is a neutral pose, not a signing avatar. No ISL sign clips are shipped until review and licensing are in place. Local scanned-PDF OCR requires a separate Tesseract installation with English and Hindi language data. Dost uses a user-provided Gemini API key and may produce incorrect answers. Aster is an early accessibility prototype, not a qualified interpreter service.

## Run locally

Requirements: Node.js 22.12 or newer. Python 3.11+ is needed for the local service and PDF/PPTX extraction. Cross-platform audio capture is best-effort and depends on OS permissions and loopback devices.

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. Browser microphone access works on `localhost` or HTTPS and requires permission. To create the production bundle, run `npm run build`.

## Roadmap

1. **Workspace foundation:** accessible Vite/React app and local browser capabilities. Complete.
2. **Desktop speech pipeline:** Windows system-audio capture, local FastAPI service, live transcription, clear capture state, and session controls. Complete.
3. **ISL content and avatar:** versioned, provenance-tracked signs reviewed with Deaf ISL contributors; real avatar playback only for reviewed content. Review gate and 3D stage complete; assets pending community review.
4. **Dost and accessible documents:** local Gemini proxy, structured PDF/PPTX extraction, and age/language-aware tutor behavior. Complete; requires the user's Gemini API key.
5. **Sign-to-speech:** camera preview and local landmarks implemented. ISL recognition, signer-independent evaluation, and virtual microphone integration remain future work pending consented data and accessible system audio routing.
6. **Release readiness:** accessibility review, privacy controls, performance measurement, Windows packaging, and community evaluation.

Translation quality and sign recognition must be evaluated with Deaf ISL signers. A model score or latency target alone does not establish that a translation is correct or understandable.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). All contributions are subject to the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

This project is offered under the MIT License. See [LICENSE](LICENSE).

See [the speech evaluation guide](tools/speech_eval/README.md) for the consent-gated per-language WER and latency benchmark. Its empty manifest template is not a dataset; do not claim performance until representative recordings have been evaluated.

Speech evaluation artifacts are ignored by Git by default. Reports include per-cohort recognition results and environment metadata; protect them because sample hypotheses can contain personal data.

## Platform support

The browser UI runs on modern browsers across Windows, macOS, and Linux. The optional local FastAPI/Faster-Whisper service uses SoundCard's WASAPI, CoreAudio, or PulseAudio backends. Windows loopback is supported; macOS/Linux require OS audio permissions and an available loopback/monitor source. Support is best-effort until validated on target devices. See [cross-platform setup](docs/desktop/cross-platform.md). Windows uses `run-aster.ps1`; macOS/Linux use `./run-aster.sh`.


Read the [user guide](docs/user-guide.md), [developer guide](docs/developer-guide.md), [cross-platform setup guide](docs/desktop/cross-platform.md), and [phased implementation plan](docs/implementation-roadmap.md). Sign-to-speech evaluation reports top-k accuracy, per-class precision/recall/F1, abstention coverage, and CPU inference timing when supplied sufficient consented signer data; no sign accuracy is currently available.
